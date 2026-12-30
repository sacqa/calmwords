import { describe, it, expect, vi, afterEach } from "vitest";
import {
  buildOrderPayload, buildCustomId, parseCustomId, expectedAmount,
  paypalBaseUrl, paypalEnv, isPayPalConfigured
} from "@/lib/paypal";

describe("PayPal order payload (server-side amounts)", () => {
  it("US standard is 129.00 USD with plan/region custom_id only", () => {
    const p = buildOrderPayload("us", "standard", "https://example.com");
    expect(p.intent).toBe("CAPTURE");
    expect(p.purchase_units[0].amount).toEqual({ currency_code: "USD", value: "129.00" });
    expect(p.purchase_units[0].custom_id).toBe("calmwords:standard:us");
    expect(p.payment_source.paypal.experience_context.return_url).toBe("https://example.com/checkout/success");
    expect(p.payment_source.paypal.experience_context.cancel_url).toBe("https://example.com/checkout/cancelled");
  });
  it("UK prices are GBP from the pricing table", () => {
    expect(expectedAmount("uk", "starter")).toEqual({ value: "29.00", currency: "GBP", amountCents: 2900 });
    expect(expectedAmount("uk", "standard")).toEqual({ value: "99.00", currency: "GBP", amountCents: 9900 });
    expect(expectedAmount("uk", "premium")).toEqual({ value: "159.00", currency: "GBP", amountCents: 15900 });
    expect(expectedAmount("us", "starter").value).toBe("39.00");
    expect(expectedAmount("us", "premium").value).toBe("199.00");
  });
  it("unknown plan throws instead of inventing an amount", () => {
    expect(() => expectedAmount("us", "gold")).toThrow();
    expect(() => buildOrderPayload("us", "gold")).toThrow();
  });
  it("custom_id round-trips and rejects foreign values", () => {
    expect(parseCustomId(buildCustomId("uk", "premium"))).toEqual({ planId: "premium", region: "uk" });
    expect(parseCustomId("something-else")).toBeNull();
    expect(parseCustomId(null)).toBeNull();
    expect(parseCustomId("calmwords:gold:us")).toBeNull();
  });
  it("payload carries no health/intake/message fields", () => {
    const json = JSON.stringify(buildOrderPayload("us", "standard", "https://example.com")).toLowerCase();
    for (const banned of ["concern", "intake", "message", "diagnosis", "counselor"]) {
      expect(json).not.toContain(banned);
    }
  });
});

describe("PayPal environment + configuration", () => {
  it("defaults to sandbox, live only when PAYPAL_ENV=live", () => {
    expect(paypalEnv({} as Record<string, string | undefined>)).toBe("sandbox");
    expect(paypalBaseUrl({} as Record<string, string | undefined>)).toBe("https://api-m.sandbox.paypal.com");
    expect(paypalBaseUrl({ PAYPAL_ENV: "live" } as Record<string, string | undefined>)).toBe("https://api-m.paypal.com");
    expect(paypalBaseUrl({ PAYPAL_ENV: "production" } as Record<string, string | undefined>)).toBe("https://api-m.sandbox.paypal.com");
  });
  it("configured only with both client id and secret", () => {
    expect(isPayPalConfigured({} as Record<string, string | undefined>)).toBe(false);
    expect(isPayPalConfigured({ PAYPAL_CLIENT_ID: "x" } as Record<string, string | undefined>)).toBe(false);
    expect(isPayPalConfigured({ PAYPAL_CLIENT_ID: "x", PAYPAL_CLIENT_SECRET: "y" } as Record<string, string | undefined>)).toBe(true);
  });
});

describe("demo mode default", () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });
  it("is OFF when NEXT_PUBLIC_DEMO_MODE is unset or false", async () => {
    vi.resetModules(); vi.stubEnv("NEXT_PUBLIC_DEMO_MODE", "");
    expect((await import("@/lib/config")).config.demoMode).toBe(false);
    vi.resetModules(); vi.stubEnv("NEXT_PUBLIC_DEMO_MODE", "false");
    expect((await import("@/lib/config")).config.demoMode).toBe(false);
  });
  it("is ON only when explicitly true", async () => {
    vi.resetModules(); vi.stubEnv("NEXT_PUBLIC_DEMO_MODE", "true");
    expect((await import("@/lib/config")).config.demoMode).toBe(true);
  });
});
