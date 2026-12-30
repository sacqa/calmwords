import { describe, it, expect, beforeAll } from "vitest";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

// Point the user store at a throwaway dir before importing the module.
process.env.AUTH_DATA_DIR = mkdtempSync(path.join(tmpdir(), "calmwords-auth-test-"));
process.env.ADMIN_EMAILS = "boss@example.com";

const auth = await import("@/lib/builtin-auth");
const { adminEmailsFromEnv, DEFAULT_ADMIN_EMAILS } = await import("@/lib/roles");
const { credentialsSchema } = await import("@/lib/validation");

describe("built-in auth passwords", () => {
  it("hashes with scrypt and verifies, rejecting wrong passwords", async () => {
    const hashed = await auth.hashPassword("correct horse battery");
    expect(hashed.passwordHash).not.toContain("correct");
    expect(await auth.verifyPassword("correct horse battery", hashed)).toBe(true);
    expect(await auth.verifyPassword("wrong password", hashed)).toBe(false);
  });
  it("uses a different salt per hash", async () => {
    const a = await auth.hashPassword("same-password-1");
    const b = await auth.hashPassword("same-password-1");
    expect(a.salt).not.toBe(b.salt);
    expect(a.passwordHash).not.toBe(b.passwordHash);
  });
});

describe("built-in register/login", () => {
  beforeAll(async () => {
    await auth.registerUser("Person@Example.com", "person-password-1");
  });
  it("registers a customer and lowercases the email", async () => {
    const user = await auth.loginUser("person@example.com", "person-password-1");
    expect(user.email).toBe("person@example.com");
    expect(user.role).toBe("customer");
  });
  it("rejects duplicate registration with 409", async () => {
    await expect(auth.registerUser("person@example.com", "other-password-1"))
      .rejects.toMatchObject({ status: 409 });
  });
  it("rejects wrong password and unknown email with generic 401", async () => {
    await expect(auth.loginUser("person@example.com", "nope-nope-nope"))
      .rejects.toMatchObject({ status: 401, message: "Email or password is incorrect." });
    await expect(auth.loginUser("ghost@example.com", "whatever-123"))
      .rejects.toMatchObject({ status: 401, message: "Email or password is incorrect." });
  });
  it("grants admin to ADMIN_EMAILS addresses only", async () => {
    const boss = await auth.registerUser("boss@example.com", "boss-password-1");
    expect(boss.role).toBe("admin");
    expect(auth.roleForEmail("boss@example.com")).toBe("admin");
    expect(auth.roleForEmail("person@example.com")).toBe("customer");
  });
  it("reports builtin mode with persistence in a writable dir", async () => {
    const status = await auth.authStatus();
    expect(status.mode).toBe("builtin");
    expect(status.persistent).toBe(true);
  });
});

describe("admin allowlist default", () => {
  it("defaults to the owner email when ADMIN_EMAILS is unset", () => {
    const saved = process.env.ADMIN_EMAILS;
    delete process.env.ADMIN_EMAILS;
    expect(adminEmailsFromEnv()).toEqual(DEFAULT_ADMIN_EMAILS);
    process.env.ADMIN_EMAILS = saved;
  });
});

describe("credentials validation + rate limit", () => {
  it("rejects bad email and short password", () => {
    expect(credentialsSchema.safeParse({ email: "not-an-email", password: "long-enough-1" }).success).toBe(false);
    expect(credentialsSchema.safeParse({ email: "a@example.com", password: "short" }).success).toBe(false);
    expect(credentialsSchema.safeParse({ email: " A@Example.com ", password: "long-enough-1" }).success).toBe(true);
  });
  it("rate limits after 10 attempts in the window", () => {
    const key = `test:${Date.now()}`;
    for (let i = 0; i < 10; i++) auth.checkRateLimit(key);
    expect(() => auth.checkRateLimit(key)).toThrowError(expect.objectContaining({ status: 429 }));
  });
});
