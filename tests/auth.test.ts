import { describe, it, expect } from "vitest";
import { parseAdminEmails, resolveRole, dashboardPath } from "@/lib/roles";
import { signSession, verifySession } from "@/lib/session";

describe("role resolution", () => {
  it("ADMIN_EMAILS allowlist grants admin, case-insensitively", () => {
    const admins = parseAdminEmails(" Owner@Example.com , second@example.com ");
    expect(resolveRole("owner@example.com", [], admins)).toBe("admin");
    expect(resolveRole("someone@example.com", [], admins)).toBe("customer");
  });
  it("database roles map to dashboard roles", () => {
    expect(resolveRole("a@example.com", ["super_admin"], [])).toBe("admin");
    expect(resolveRole("a@example.com", ["operations_admin"], [])).toBe("admin");
    expect(resolveRole("a@example.com", ["counselor"], [])).toBe("counselor");
    expect(resolveRole("a@example.com", ["customer"], [])).toBe("customer");
    expect(resolveRole("a@example.com", [], [])).toBe("customer");
  });
  it("routes each role to its dashboard", () => {
    expect(dashboardPath("admin")).toBe("/dashboard/admin");
    expect(dashboardPath("counselor")).toBe("/dashboard/counselor");
    expect(dashboardPath("customer")).toBe("/dashboard");
  });
});

describe("signed session cookie", () => {
  const payload = { sub: "user-1", email: "owner@example.com", role: "admin" as const,
    exp: Math.floor(Date.now() / 1000) + 3600 };
  it("round-trips a valid token", async () => {
    const token = await signSession(payload, "test-secret");
    expect(await verifySession(token, "test-secret")).toEqual(payload);
  });
  it("rejects a forged role edit", async () => {
    const token = await signSession({ ...payload, role: "customer" }, "test-secret");
    const [body, sig] = token.split(".");
    const forgedBody = Buffer.from(JSON.stringify(payload)).toString("base64url");
    expect(await verifySession(`${forgedBody}.${sig}`, "test-secret")).toBeNull();
    expect(body).not.toBe(forgedBody);
  });
  it("rejects wrong secret, expired and garbage tokens", async () => {
    const token = await signSession(payload, "test-secret");
    expect(await verifySession(token, "other-secret")).toBeNull();
    const expired = await signSession({ ...payload, exp: 1 }, "test-secret");
    expect(await verifySession(expired, "test-secret")).toBeNull();
    expect(await verifySession("admin:owner@example.com", "test-secret")).toBeNull();
    expect(await verifySession(undefined, "test-secret")).toBeNull();
    expect(await verifySession(token, "")).toBeNull();
  });
});
