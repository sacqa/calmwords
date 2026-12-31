/**
 * Payment merchant configuration — SERVER ONLY.
 *
 * PayPal credentials + bank-transfer details the admin connects in
 * /dashboard/admin/payments. Stored in payments.json in the data dir
 * (same place as users.json/site.json), deliberately SEPARATE from
 * site.json so admin backup export/import can never include or overwrite
 * payment credentials. The PayPal client secret is AES-256-GCM encrypted
 * at rest with a key derived from SESSION_SECRET (or the persisted
 * data-dir session secret) and is never returned by any API — only masked
 * status. Env vars (PAYPAL_*) remain a fallback when the admin has not
 * connected PayPal; an admin connection takes precedence, and disabling
 * PayPal in admin turns it off even if env vars exist.
 */
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { dataDir } from "./data-dir";
import { resolveSessionSecret } from "./session-secret";
import { appendAudit } from "./site-data";

export type PayPalMode = "sandbox" | "live";

export interface PayPalConfig {
  enabled: boolean;
  mode: PayPalMode;
  clientId: string;
  /** AES-256-GCM ciphertext, format v1:<iv b64>:<tag b64>:<cipher b64>. */
  clientSecretEnc: string;
  webhookId: string;
  updatedAt: string;
}
export interface BankConfig {
  enabled: boolean;
  bankName: string;
  accountTitle: string;
  iban: string;
  accountNumber: string;
  swift: string;
  routingCode: string;
  currencyNote: string;
  instructions: string;
  updatedAt: string;
}
export interface PaymentConfig {
  version: 1;
  paypal: PayPalConfig;
  bank: BankConfig;
  bankOrderExpiryDays: number;
}

export const defaultPaymentConfig = (): PaymentConfig => ({
  version: 1,
  paypal: { enabled: false, mode: "sandbox", clientId: "", clientSecretEnc: "", webhookId: "", updatedAt: "" },
  bank: {
    enabled: false, bankName: "", accountTitle: "", iban: "", accountNumber: "",
    swift: "", routingCode: "", currencyNote: "", instructions: "", updatedAt: ""
  },
  bankOrderExpiryDays: 3
});

/* ---------- secret encryption ---------- */

function encryptionKey(): Buffer {
  return createHash("sha256")
    .update(`${resolveSessionSecret()}|calmwords-payment-credentials-v1`)
    .digest();
}

export function encryptSecret(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return `v1:${iv.toString("base64")}:${cipher.getAuthTag().toString("base64")}:${enc.toString("base64")}`;
}

export function decryptSecret(stored: string): string | null {
  try {
    const [version, ivB64, tagB64, dataB64] = stored.split(":");
    if (version !== "v1" || !ivB64 || !tagB64 || !dataB64) return null;
    const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(ivB64, "base64"));
    decipher.setAuthTag(Buffer.from(tagB64, "base64"));
    return Buffer.concat([
      decipher.update(Buffer.from(dataB64, "base64")), decipher.final()
    ]).toString("utf8");
  } catch {
    return null; // wrong SESSION_SECRET or corrupt value: treat as not connected
  }
}

export function maskClientId(clientId: string): string {
  if (!clientId) return "";
  return clientId.length <= 4 ? "••••" : `••••${clientId.slice(-4)}`;
}

/* ---------- IBAN validation (ISO 13616 mod-97) ---------- */

export function normalizeIban(iban: string): string {
  return iban.replace(/\s+/g, "").toUpperCase();
}

export function isValidIban(ibanRaw: string): boolean {
  const iban = normalizeIban(ibanRaw);
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban)) return false;
  const rearranged = iban.slice(4) + iban.slice(0, 4);
  let remainder = 0;
  for (const ch of rearranged) {
    const digits = ch >= "A" && ch <= "Z" ? String(ch.charCodeAt(0) - 55) : ch;
    for (const d of digits) remainder = (remainder * 10 + (d.charCodeAt(0) - 48)) % 97;
  }
  return remainder === 1;
}

/* ---------- bank order reference codes ---------- */

const REF_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O/1/I/L confusion
export function newPaymentReference(): string {
  const bytes = randomBytes(8);
  let code = "";
  for (const b of bytes) code += REF_ALPHABET[b % REF_ALPHABET.length];
  return `CW-${code}`;
}

/* ---------- store ---------- */

interface Store { data: PaymentConfig | null; persistent: boolean | null; queue: Promise<unknown>; }
const g = globalThis as unknown as { __calmwordsPaymentConfig?: Store };
const store: Store = g.__calmwordsPaymentConfig ??
  (g.__calmwordsPaymentConfig = { data: null, persistent: null, queue: Promise.resolve() });

function paymentsFile(): string { return path.join(dataDir(), "payments.json"); }

function normalize(raw: Partial<PaymentConfig> | null | undefined): PaymentConfig {
  const d = defaultPaymentConfig();
  if (!raw || typeof raw !== "object") return d;
  return {
    version: 1,
    paypal: { ...d.paypal, ...(raw.paypal || {}) },
    bank: { ...d.bank, ...(raw.bank || {}) },
    bankOrderExpiryDays: Number.isFinite(raw.bankOrderExpiryDays)
      ? Math.min(30, Math.max(1, Math.round(raw.bankOrderExpiryDays as number))) : 3
  };
}

export async function loadPaymentConfig(): Promise<PaymentConfig> {
  if (store.data) return store.data;
  let data: PaymentConfig | null = null;
  try {
    await mkdir(dataDir(), { recursive: true });
    try {
      data = normalize(JSON.parse(await readFile(paymentsFile(), "utf8")) as Partial<PaymentConfig>);
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
    }
    store.persistent = true;
  } catch {
    store.persistent = false;
  }
  store.data = data ?? defaultPaymentConfig();
  if (store.persistent && !data) await persist();
  return store.data;
}

async function persist(): Promise<void> {
  if (!store.persistent || !store.data) return;
  const file = paymentsFile();
  const tmp = `${file}.tmp-${process.pid}-${Date.now()}`;
  try {
    await writeFile(tmp, JSON.stringify(store.data, null, 2), { mode: 0o600 });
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

/** Test hook: drop the in-memory cache so a fresh data dir is re-read. */
export function __resetPaymentStoreForTests(): void {
  store.data = null; store.persistent = null; store.queue = Promise.resolve();
}

export async function paymentConfigStatus(): Promise<{ persistent: boolean }> {
  await loadPaymentConfig();
  return { persistent: store.persistent === true };
}

/* ---------- resolution: admin connection > env fallback ---------- */

export interface ResolvedPayPal {
  clientId: string;
  clientSecret: string;
  mode: PayPalMode;
  webhookId: string;
  source: "admin" | "env";
}

/** Pure resolution (unit-tested): admin creds win; admin-disabled = off. */
export function resolvePayPalFrom(
  cfg: PaymentConfig,
  env: Record<string, string | undefined>,
  decrypt: (stored: string) => string | null = decryptSecret
): ResolvedPayPal | null {
  const p = cfg.paypal;
  if (p.clientId && p.clientSecretEnc) {
    if (!p.enabled) return null; // admin explicitly turned PayPal off
    const secret = decrypt(p.clientSecretEnc);
    if (!secret) return null;
    return { clientId: p.clientId, clientSecret: secret, mode: p.mode, webhookId: p.webhookId, source: "admin" };
  }
  if (env.PAYPAL_CLIENT_ID && env.PAYPAL_CLIENT_SECRET) {
    return {
      clientId: env.PAYPAL_CLIENT_ID,
      clientSecret: env.PAYPAL_CLIENT_SECRET,
      mode: env.PAYPAL_ENV === "live" ? "live" : "sandbox",
      webhookId: env.PAYPAL_WEBHOOK_ID || "",
      source: "env"
    };
  }
  return null;
}

export async function resolvePayPal(): Promise<ResolvedPayPal | null> {
  return resolvePayPalFrom(await loadPaymentConfig(), process.env);
}

export function bankConfigured(bank: BankConfig): boolean {
  return Boolean(bank.enabled && bank.bankName.trim() && bank.accountTitle.trim() &&
    (bank.iban.trim() || bank.accountNumber.trim()));
}

export interface PaymentMethods { paypal: boolean; bankTransfer: boolean; }

export async function availablePaymentMethods(): Promise<PaymentMethods> {
  const cfg = await loadPaymentConfig();
  return {
    paypal: (await resolvePayPal()) !== null,
    bankTransfer: bankConfigured(cfg.bank)
  };
}

/* ---------- admin view (never contains the secret) ---------- */

export async function adminPaymentView() {
  const cfg = await loadPaymentConfig();
  const resolved = await resolvePayPal();
  const envConfigured = Boolean(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET);
  const p = cfg.paypal;
  return {
    paypal: {
      enabled: p.enabled,
      mode: p.mode,
      clientIdMasked: maskClientId(p.clientId),
      clientIdSet: Boolean(p.clientId),
      secretSet: Boolean(p.clientSecretEnc),
      webhookId: p.webhookId,
      connected: resolved !== null,
      source: resolved ? resolved.source : null,
      envConfigured,
      updatedAt: p.updatedAt
    },
    bank: { ...cfg.bank },
    bankConfigured: bankConfigured(cfg.bank),
    bankOrderExpiryDays: cfg.bankOrderExpiryDays,
    methods: await availablePaymentMethods(),
    sessionSecretFromEnv: Boolean(process.env.SESSION_SECRET)
  };
}

/* ---------- admin mutations (audit-logged, no secret values) ---------- */

export interface PayPalPatch {
  enabled?: boolean; mode?: PayPalMode; clientId?: string;
  /** Write-only: empty/omitted keeps the stored secret. */
  clientSecret?: string; webhookId?: string; disconnect?: boolean;
}

export async function updatePayPalConfig(patch: PayPalPatch, actor: string): Promise<void> {
  await withLock(async () => {
    const cfg = await loadPaymentConfig();
    if (patch.disconnect) {
      cfg.paypal = { ...defaultPaymentConfig().paypal, updatedAt: new Date().toISOString() };
      await persist();
      await appendAudit(actor, "payments.paypal.disconnect", "PayPal credentials removed");
      return;
    }
    if (patch.enabled !== undefined) cfg.paypal.enabled = patch.enabled;
    if (patch.mode !== undefined) cfg.paypal.mode = patch.mode;
    if (patch.clientId !== undefined) cfg.paypal.clientId = patch.clientId.trim();
    if (patch.clientSecret) cfg.paypal.clientSecretEnc = encryptSecret(patch.clientSecret.trim());
    if (patch.webhookId !== undefined) cfg.paypal.webhookId = patch.webhookId.trim();
    cfg.paypal.updatedAt = new Date().toISOString();
    await persist();
    await appendAudit(actor, "payments.paypal.update",
      `enabled=${cfg.paypal.enabled} mode=${cfg.paypal.mode} clientId=${maskClientId(cfg.paypal.clientId) || "unset"} secret=${cfg.paypal.clientSecretEnc ? "set" : "unset"}`);
  });
}

export async function updateBankConfig(patch: Partial<BankConfig>, actor: string): Promise<void> {
  await withLock(async () => {
    const cfg = await loadPaymentConfig();
    cfg.bank = { ...cfg.bank, ...patch, updatedAt: new Date().toISOString() };
    if (cfg.bank.iban) cfg.bank.iban = normalizeIban(cfg.bank.iban);
    await persist();
    await appendAudit(actor, "payments.bank.update",
      `enabled=${cfg.bank.enabled} bank=${cfg.bank.bankName || "unset"}`);
  });
}

export async function updateBankExpiryDays(days: number, actor: string): Promise<void> {
  await withLock(async () => {
    const cfg = await loadPaymentConfig();
    cfg.bankOrderExpiryDays = Math.min(30, Math.max(1, Math.round(days)));
    await persist();
    await appendAudit(actor, "payments.bank.expiry", `${cfg.bankOrderExpiryDays} days`);
  });
}
