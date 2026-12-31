import { describe, it, expect, beforeEach } from "vitest";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

process.env.AUTH_DATA_DIR = mkdtempSync(path.join(tmpdir(), "calmwords-pay-test-"));
process.env.SESSION_SECRET = "test-session-secret-for-payments-0123456789";

import {
  encryptSecret, decryptSecret, isValidIban, newPaymentReference,
  defaultPaymentConfig, resolvePayPalFrom, bankConfigured,
  updatePayPalConfig, updateBankConfig, adminPaymentView,
  availablePaymentMethods, __resetPaymentStoreForTests, loadPaymentConfig
} from "@/lib/payment-config";
import {
  __resetSiteStoreForTests, exportSiteData, importSiteData,
  recordSiteOrder, listOrdersForEmail, loadSiteData
} from "@/lib/site-data";
import { __resetAuthStoreForTests, registerUser } from "@/lib/builtin-auth";
import { adminList, adminUpdate } from "@/lib/admin-service";
import { requireAdmin } from "@/lib/admin-guard";
import { signSession, SESSION_COOKIE } from "@/lib/session";
import { resolveSessionSecret } from "@/lib/session-secret";
import { testPayPalConnection } from "@/lib/paypal";

const ADMIN = "admin@example.com";
const FAKE_SECRET = "fake-sandbox-secret-value-123";

beforeEach(() => {
  process.env.AUTH_DATA_DIR = mkdtempSync(path.join(tmpdir(), "calmwords-pay-test-"));
  delete process.env.PAYPAL_CLIENT_ID;
  delete process.env.PAYPAL_CLIENT_SECRET;
  delete process.env.PAYPAL_WEBHOOK_ID;
  __resetSiteStoreForTests();
  __resetAuthStoreForTests();
  __resetPaymentStoreForTests();
});

describe("credential encryption", () => {
  it("round-trips and ciphertext never contains the secret", () => {
    const enc = encryptSecret(FAKE_SECRET);
    expect(enc).not.toContain(FAKE_SECRET);
    expect(decryptSecret(enc)).toBe(FAKE_SECRET);
    expect(decryptSecret("v1:bad:bad:bad")).toBeNull();
    expect(encryptSecret(FAKE_SECRET)).not.toBe(enc); // random IV
  });
});

describe("IBAN + reference", () => {
  it("validates IBAN checksum", () => {
    expect(isValidIban("GB29 NWBK 6016 1331 9268 19")).toBe(true);
    expect(isValidIban("DE89370400440532013000")).toBe(true);
    expect(isValidIban("GB29NWBK60161331926818")).toBe(false);
    expect(isValidIban("not-an-iban")).toBe(false);
    expect(isValidIban("")).toBe(false);
  });
  it("reference codes are CW- prefixed and unique", () => {
    const refs = new Set(Array.from({ length: 200 }, () => newPaymentReference()));
    expect(refs.size).toBe(200);
    for (const r of refs) expect(r).toMatch(/^CW-[A-Z2-9]{8}$/);
  });
});

describe("PayPal config resolution admin > env", () => {
  it("env fallback, admin wins, admin-disabled turns off", () => {
    const env = { PAYPAL_CLIENT_ID: "env-id", PAYPAL_CLIENT_SECRET: "env-secret", PAYPAL_ENV: "live" };
    const cfg = defaultPaymentConfig();
    expect(resolvePayPalFrom(cfg, env)?.source).toBe("env");
    expect(resolvePayPalFrom(cfg, env)?.mode).toBe("live");
    expect(resolvePayPalFrom(cfg, {})).toBeNull();

    cfg.paypal = { enabled: true, mode: "sandbox", clientId: "admin-id",
      clientSecretEnc: encryptSecret(FAKE_SECRET), webhookId: "wh-1", updatedAt: "" };
    const resolved = resolvePayPalFrom(cfg, env);
    expect(resolved?.source).toBe("admin");
    expect(resolved?.clientId).toBe("admin-id");
    expect(resolved?.clientSecret).toBe(FAKE_SECRET);
    expect(resolved?.webhookId).toBe("wh-1");

    cfg.paypal.enabled = false;
    expect(resolvePayPalFrom(cfg, env)).toBeNull();
  });
});

describe("admin payments view never leaks the secret", () => {
  it("masked client id, secretSet only, export excludes credentials", async () => {
    await updatePayPalConfig(
      { enabled: true, mode: "sandbox", clientId: "AbCdEfGh1234", clientSecret: FAKE_SECRET, webhookId: "wh-9" },
      ADMIN);
    const view = await adminPaymentView();
    expect(view.paypal.connected).toBe(true);
    expect(view.paypal.source).toBe("admin");
    expect(view.paypal.clientIdMasked).toBe("••••1234");
    expect(view.paypal.secretSet).toBe(true);
    expect(JSON.stringify(view)).not.toContain(FAKE_SECRET);
    expect(JSON.stringify(view)).not.toContain("AbCdEfGh");

    const backup = await exportSiteData();
    expect(JSON.stringify(backup)).not.toContain(FAKE_SECRET);
    expect(JSON.stringify(backup)).not.toContain("clientSecret");

    // Import (even a hostile one carrying credentials) never overwrites them.
    await importSiteData({ ...backup, payments: { paypal: { clientSecretEnc: "x" } } }, ADMIN);
    const cfg = await loadPaymentConfig();
    expect(decryptSecret(cfg.paypal.clientSecretEnc)).toBe(FAKE_SECRET);

    // Stored file holds ciphertext only.
    expect(cfg.paypal.clientSecretEnc).not.toContain(FAKE_SECRET);

    // Disconnect clears credentials.
    await updatePayPalConfig({ disconnect: true }, ADMIN);
    const after = await adminPaymentView();
    expect(after.paypal.connected).toBe(false);
    expect(after.paypal.secretSet).toBe(false);
  });

  it("bank config + method availability + IBAN guard in admin service", async () => {
    expect(await availablePaymentMethods()).toEqual({ paypal: false, bankTransfer: false });
    await expect(adminUpdate("payments", "bank",
      { enabled: true, bankName: "Test Bank", accountTitle: "CalmWords Ltd", iban: "GB29NWBK60161331926818" },
      ADMIN)).rejects.toMatchObject({ status: 400 });
    await adminUpdate("payments", "bank",
      { enabled: true, bankName: "Test Bank", accountTitle: "CalmWords Ltd",
        iban: "GB29 NWBK 6016 1331 9268 19", bankOrderExpiryDays: 5 }, ADMIN);
    expect(await availablePaymentMethods()).toEqual({ paypal: false, bankTransfer: true });
    const view = (await adminList("payments") as { payments: { bank: { iban: string }; bankOrderExpiryDays: number } }).payments;
    expect(view.bank.iban).toBe("GB29NWBK60161331926819");
    expect(view.bankOrderExpiryDays).toBe(5);
    expect(bankConfigured((await loadPaymentConfig()).bank)).toBe(true);
    await updateBankConfig({ enabled: false }, ADMIN);
    expect((await availablePaymentMethods()).bankTransfer).toBe(false);
  });
});

describe("bank-transfer order lifecycle", () => {
  it("pending -> admin marks paid; customer sees own orders only", async () => {
    const order = await recordSiteOrder({
      provider: "bank_transfer", method: "bank_transfer",
      orderId: "CW-TESTREF1", reference: "CW-TESTREF1", captureId: null,
      planId: "standard", planName: "Standard", region: "us",
      amountCents: 12900, currency: "USD", status: "pending_payment",
      createdAt: new Date().toISOString(), customerEmail: "buyer@example.com",
      counselorSlug: "jane-doe", expiresAt: new Date(Date.now() + 86400000).toISOString()
    });
    expect(order.status).toBe("pending_payment");
    expect(await listOrdersForEmail("buyer@example.com")).toHaveLength(1);
    expect(await listOrdersForEmail("someone-else@example.com")).toHaveLength(0);

    const updated = await adminUpdate("orders", order.id,
      { status: "paid", adminNote: "Seen in bank" }, ADMIN) as { order: { status: string; paidAt?: string } };
    expect(updated.order.status).toBe("paid");
    expect(updated.order.paidAt).toBeTruthy();

    const orders = (await adminList("orders") as { orders: { id: string; method?: string }[] }).orders;
    expect(orders.find(o => o.id === order.id)?.method).toBe("bank_transfer");

    const audit = (await loadSiteData()).audit;
    expect(audit.some(a => a.action === "orders.update")).toBe(true);
    expect(JSON.stringify(audit)).not.toContain(FAKE_SECRET);
  });
});

describe("admin guard on payments", () => {
  it("unauthenticated 401, customer 403", async () => {
    await expect(requireAdmin(new Request("http://localhost/api/admin/payments")))
      .rejects.toMatchObject({ status: 401 });
    await registerUser("customer@example.com", "password-123");
    const token = await signSession(
      { sub: "x", email: "customer@example.com", role: "customer", exp: Math.floor(Date.now() / 1000) + 3600 },
      resolveSessionSecret());
    await expect(requireAdmin(new Request("http://localhost/api/admin/payments",
      { headers: { cookie: `${SESSION_COOKIE}=${token}` } })))
      .rejects.toMatchObject({ status: 403 });
  });
});

describe("PayPal test connection (mocked fetch)", () => {
  it("reports success and failure plainly, sends basic auth to right host", async () => {
    const calls: string[] = [];
    const okFetch = (async (url: string) => {
      calls.push(String(url));
      return { ok: true, status: 200 } as Response;
    }) as typeof fetch;
    const ok = await testPayPalConnection(
      { clientId: "id", clientSecret: FAKE_SECRET, mode: "sandbox" }, okFetch);
    expect(ok.ok).toBe(true);
    expect(calls[0]).toContain("api-m.sandbox.paypal.com");

    const badFetch = (async () => ({ ok: false, status: 401 } as Response)) as typeof fetch;
    const bad = await testPayPalConnection(
      { clientId: "id", clientSecret: "wrong", mode: "live" }, badFetch);
    expect(bad.ok).toBe(false);
    expect(bad.message).toContain("live");
    expect(bad.message).not.toContain("wrong");
  });
});
