/**
 * Built-in email/password auth — the fallback when Supabase is not
 * configured, so account creation works immediately with zero setup.
 * Supabase Auth stays primary when its env vars are present (messaging,
 * counselor data and payment records still need Supabase).
 *
 * Passwords: Node scrypt with a per-user random salt, timingSafeEqual
 * verify. Never plaintext, never logged.
 * Storage: JSON file in the data dir (AUTH_DATA_DIR / DATA_DIR env, else
 * <cwd>/data/users.json), atomic tmp+rename writes behind an in-process
 * queue. If the filesystem is not writable we fall back to an in-memory
 * store and say so honestly via authStatus() / /api/health.
 */
import { randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { dataDir } from "./data-dir";
import { adminEmailsFromEnv, type Role } from "./roles";
import { hasSupabase } from "./config";

export class AuthError extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}

export interface BuiltinUser {
  id: string; email: string; role: Role; createdAt: string;
  disabled?: boolean;
  passwordHash: string; salt: string;
  scrypt: { N: number; r: number; p: number; keylen: number };
}
export type PublicUser = Pick<BuiltinUser, "id" | "email" | "role" | "createdAt"> & { disabled: boolean };

const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 };

function scryptAsync(password: string, salt: string, params: typeof SCRYPT): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, params.keylen, { N: params.N, r: params.r, p: params.p },
      (err, derived) => err ? reject(err) : resolve(derived));
  });
}

export async function hashPassword(password: string): Promise<{ passwordHash: string; salt: string; scrypt: typeof SCRYPT }> {
  const salt = randomBytes(16).toString("hex");
  const derived = await scryptAsync(password, salt, SCRYPT);
  return { passwordHash: derived.toString("hex"), salt, scrypt: { ...SCRYPT } };
}

export async function verifyPassword(password: string, user: Pick<BuiltinUser, "passwordHash" | "salt" | "scrypt">): Promise<boolean> {
  const derived = await scryptAsync(password, user.salt, user.scrypt);
  const expected = Buffer.from(user.passwordHash, "hex");
  return derived.length === expected.length && timingSafeEqual(derived, expected);
}

/* ---------- user store ---------- */

interface Store { users: Map<string, BuiltinUser> | null; persistent: boolean | null; queue: Promise<unknown>; }
const g = globalThis as unknown as { __calmwordsBuiltinAuth?: Store };
const store: Store = g.__calmwordsBuiltinAuth ?? (g.__calmwordsBuiltinAuth = { users: null, persistent: null, queue: Promise.resolve() });

function usersFile(): string { return path.join(dataDir(), "users.json"); }

async function loadUsers(): Promise<Map<string, BuiltinUser>> {
  if (store.users) return store.users;
  const users = new Map<string, BuiltinUser>();
  try {
    await mkdir(dataDir(), { recursive: true });
    try {
      const raw = await readFile(usersFile(), "utf8");
      const parsed = JSON.parse(raw) as BuiltinUser[];
      for (const u of parsed) if (u?.email) users.set(u.email.toLowerCase(), u);
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
    }
    store.persistent = true;
  } catch {
    store.persistent = false; // read-only filesystem: in-memory only
  }
  store.users = users;
  return users;
}

async function persist(users: Map<string, BuiltinUser>): Promise<void> {
  if (!store.persistent) return;
  const file = usersFile();
  const tmp = `${file}.tmp-${process.pid}-${Date.now()}`;
  try {
    await writeFile(tmp, JSON.stringify([...users.values()], null, 2), { mode: 0o600 });
    await rename(tmp, file);
  } catch {
    store.persistent = false;
  }
}

function withLock<T>(fn: () => Promise<T>): Promise<T> {
  const run = store.queue.then(fn, fn);
  store.queue = run.then(() => {}, () => {});
  return run;
}

export async function authStatus(): Promise<{ mode: "supabase" | "builtin"; persistent: boolean }> {
  if (hasSupabase()) return { mode: "supabase", persistent: true };
  await loadUsers();
  return { mode: "builtin", persistent: store.persistent === true };
}

/* ---------- rate limiting ---------- */

const attempts = new Map<string, number[]>();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 10;

export function checkRateLimit(key: string, now: number = Date.now()): void {
  const recent = (attempts.get(key) || []).filter(t => now - t < WINDOW_MS);
  if (recent.length >= MAX_ATTEMPTS) {
    attempts.set(key, recent);
    throw new AuthError(429, "Too many attempts. Please wait a few minutes and try again.");
  }
  recent.push(now);
  attempts.set(key, recent);
}

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  return (fwd ? fwd.split(",")[0].trim() : "") || req.headers.get("x-real-ip") || "unknown";
}

/* ---------- register / login ---------- */

function publicUser(u: BuiltinUser): PublicUser {
  return { id: u.id, email: u.email, role: u.role, createdAt: u.createdAt, disabled: u.disabled === true };
}

/** Test hook: drop the in-memory cache so a fresh data dir is re-read. */
export function __resetAuthStoreForTests(): void {
  store.users = null; store.persistent = null; store.queue = Promise.resolve();
}

export function roleForEmail(email: string): Role {
  return adminEmailsFromEnv().includes(email.trim().toLowerCase()) ? "admin" : "customer";
}

export async function registerUser(emailRaw: string, password: string): Promise<PublicUser> {
  const email = emailRaw.trim().toLowerCase();
  return withLock(async () => {
    const users = await loadUsers();
    if (users.has(email)) {
      throw new AuthError(409, "An account with this email already exists. Please sign in instead.");
    }
    const hashed = await hashPassword(password);
    const user: BuiltinUser = {
      id: randomUUID(), email, role: roleForEmail(email),
      createdAt: new Date().toISOString(), ...hashed
    };
    users.set(email, user);
    await persist(users);
    return publicUser(user);
  });
}

let dummyHash: Awaited<ReturnType<typeof hashPassword>> | null = null;

export async function loginUser(emailRaw: string, password: string): Promise<PublicUser> {
  const email = emailRaw.trim().toLowerCase();
  const users = await loadUsers();
  const user = users.get(email);
  if (!user) {
    // Spend comparable time hashing so unknown emails are not obvious.
    dummyHash ??= await hashPassword(randomBytes(16).toString("hex"));
    await verifyPassword(password, dummyHash);
    throw new AuthError(401, "Email or password is incorrect.");
  }
  if (!(await verifyPassword(password, user))) {
    throw new AuthError(401, "Email or password is incorrect.");
  }
  if (user.disabled) {
    throw new AuthError(403, "This account has been disabled. Please contact support.");
  }
  // The ADMIN_EMAILS allowlist always grants admin; otherwise the stored
  // role stands, so roles changed in the admin panel persist across logins.
  if (roleForEmail(email) === "admin" && user.role !== "admin") {
    user.role = "admin";
    await withLock(() => persist(users));
  }
  return publicUser(user);
}


/* ---------- admin user management (never exposes password hashes) ---------- */

export async function listUsers(): Promise<PublicUser[]> {
  const users = await loadUsers();
  return [...users.values()]
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map(publicUser);
}

export async function findUserByEmail(emailRaw: string): Promise<PublicUser | null> {
  const users = await loadUsers();
  const user = users.get(emailRaw.trim().toLowerCase());
  return user ? publicUser(user) : null;
}

function adminCount(users: Map<string, BuiltinUser>): number {
  return [...users.values()].filter(u => u.role === "admin" && !u.disabled).length;
}

function guardNotSelfOrLastAdmin(
  users: Map<string, BuiltinUser>, target: BuiltinUser, actorEmail: string, verb: string
): void {
  if (target.email === actorEmail.trim().toLowerCase()) {
    throw new AuthError(400, `You cannot ${verb} your own account.`);
  }
  if (target.role === "admin" && !target.disabled && adminCount(users) <= 1) {
    throw new AuthError(400, `You cannot ${verb} the last remaining admin.`);
  }
}

export async function adminUpdateUser(
  id: string, patch: { role?: Role; disabled?: boolean }, actorEmail: string
): Promise<PublicUser> {
  return withLock(async () => {
    const users = await loadUsers();
    const target = [...users.values()].find(u => u.id === id);
    if (!target) throw new AuthError(404, "User not found.");
    const demoting = patch.role !== undefined && patch.role !== "admin" && target.role === "admin";
    const disabling = patch.disabled === true && !target.disabled;
    if (demoting) guardNotSelfOrLastAdmin(users, target, actorEmail, "demote");
    if (disabling) guardNotSelfOrLastAdmin(users, target, actorEmail, "disable");
    if (patch.role !== undefined) target.role = patch.role;
    if (patch.disabled !== undefined) target.disabled = patch.disabled;
    await persist(users);
    return publicUser(target);
  });
}

export async function adminDeleteUser(id: string, actorEmail: string): Promise<PublicUser> {
  return withLock(async () => {
    const users = await loadUsers();
    const target = [...users.values()].find(u => u.id === id);
    if (!target) throw new AuthError(404, "User not found.");
    guardNotSelfOrLastAdmin(users, target, actorEmail, "delete");
    users.delete(target.email);
    await persist(users);
    return publicUser(target);
  });
}
