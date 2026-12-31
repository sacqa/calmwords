/**
 * PayPal Orders API v2 — SERVER ONLY.
 * Never import this module from a client component: it reads
 * PAYPAL_CLIENT_SECRET. Amounts are always computed server-side from
 * lib/pricing + region currency; the browser never supplies an amount.
 * custom_id carries planId + region only — never health, intake,
 * counselor-choice or message data.
 */
import { getPlan } from "./pricing";
import { regionConfig, type Region } from "./regions";
import { config } from "./config";

export type PayPalEnv = "sandbox" | "live";

export function paypalEnv(env: Record<string, string | undefined> = process.env): PayPalEnv {
  return env.PAYPAL_ENV === "live" ? "live" : "sandbox";
}
export function paypalBaseUrl(env: Record<string, string | undefined> = process.env): string {
  return paypalEnv(env) === "live"
    ? "https://api-m.paypal.com"
    : "https://api-m.sandbox.paypal.com";
}
export function isPayPalConfigured(env: Record<string, string | undefined> = process.env): boolean {
  return Boolean(env.PAYPAL_CLIENT_ID && env.PAYPAL_CLIENT_SECRET);
}
export class PayPalNotConfiguredError extends Error {
  constructor() { super("PayPal is not configured yet."); this.name = "PayPalNotConfiguredError"; }
}
export class PayPalApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message); this.name = "PayPalApiError"; this.status = status;
  }
}

export interface PlanOverride { name: string; price: number; days: number; currency?: "USD" | "GBP"; }

/** Expected charge for a plan, computed server-side from the admin-managed
 *  plan when provided, else the code defaults. Throws on unknown plan. */
export function expectedAmount(region: Region, planId: string, override?: PlanOverride): { value: string; currency: "USD" | "GBP"; amountCents: number } {
  if (override) {
    return { value: override.price.toFixed(2), currency: override.currency || regionConfig[region].currency,
      amountCents: Math.round(override.price * 100) };
  }
  const plan = getPlan(planId);
  if (!plan) throw new Error(`Unknown plan: ${planId}`);
  const amount = plan.price[region];
  return { value: amount.toFixed(2), currency: regionConfig[region].currency, amountCents: amount * 100 };
}

export function buildCustomId(region: Region, planId: string): string {
  return `calmwords:${planId}:${region}`;
}
export function parseCustomId(customId: string | undefined | null): { planId: string; region: Region } | null {
  if (!customId) return null;
  const m = /^calmwords:([a-z0-9]+(?:-[a-z0-9]+)*):(us|uk)$/.exec(customId);
  return m ? { planId: m[1], region: m[2] as Region } : null;
}

/** Pure order-payload builder (unit-tested, no network). */
export function buildOrderPayload(region: Region, planId: string, siteUrl: string = config.siteUrl, override?: PlanOverride) {
  const plan = override || getPlan(planId);
  if (!plan) throw new Error(`Unknown plan: ${planId}`);
  const { value, currency } = expectedAmount(region, planId, override);
  const base = siteUrl.replace(/\/$/, "");
  return {
    intent: "CAPTURE" as const,
    purchase_units: [{
      reference_id: `calmwords-${planId}-${region}`,
      description: `CalmWords ${plan.name} plan (${plan.days === 7 ? "7 days" : "1 month"})`,
      custom_id: buildCustomId(region, planId),
      amount: { currency_code: currency, value }
    }],
    payment_source: {
      paypal: {
        experience_context: {
          brand_name: "CalmWords",
          landing_page: "LOGIN",
          user_action: "PAY_NOW",
          return_url: `${base}/checkout/success`,
          cancel_url: `${base}/checkout/cancelled`
        }
      }
    }
  };
}

interface TokenCache { accessToken: string; expiresAt: number; env: PayPalEnv }
const g = globalThis as unknown as { __calmwordsPayPalToken?: TokenCache };

async function getAccessToken(): Promise<string> {
  if (!isPayPalConfigured()) throw new PayPalNotConfiguredError();
  const env = paypalEnv();
  const cached = g.__calmwordsPayPalToken;
  if (cached && cached.env === env && cached.expiresAt > Date.now() + 60_000) return cached.accessToken;
  const basic = Buffer.from(`${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`).toString("base64");
  const res = await fetch(`${paypalBaseUrl()}/v1/oauth2/token`, {
    method: "POST",
    headers: { Authorization: `Basic ${basic}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials",
    cache: "no-store"
  });
  if (!res.ok) throw new PayPalApiError(res.status, "PayPal authentication failed. Check PAYPAL_CLIENT_ID / PAYPAL_CLIENT_SECRET and PAYPAL_ENV.");
  const data = (await res.json()) as { access_token: string; expires_in: number };
  g.__calmwordsPayPalToken = { accessToken: data.access_token, expiresAt: Date.now() + data.expires_in * 1000, env };
  return data.access_token;
}

async function paypalFetch(path: string, init: RequestInit = {}): Promise<Record<string, unknown>> {
  const token = await getAccessToken();
  const res = await fetch(`${paypalBaseUrl()}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...(init.headers || {}) },
    cache: "no-store"
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    // Sanitized: PayPal error name/message only, never credentials or request bodies.
    const name = typeof data.name === "string" ? data.name : "PAYPAL_ERROR";
    throw new PayPalApiError(res.status, `PayPal request failed (${name}).`);
  }
  return data;
}

export interface CreatedOrder { id: string; status: string; approveUrl: string }
export async function createOrder(region: Region, planId: string, override?: PlanOverride): Promise<CreatedOrder> {
  const payload = buildOrderPayload(region, planId, config.siteUrl, override);
  const data = await paypalFetch("/v2/checkout/orders", {
    method: "POST",
    headers: { "PayPal-Request-Id": `calmwords-${planId}-${region}-${Date.now()}` },
    body: JSON.stringify(payload)
  });
  const links = (data.links as { rel: string; href: string }[] | undefined) || [];
  const approve = links.find(l => l.rel === "payer-action") || links.find(l => l.rel === "approve");
  if (!data.id || !approve) throw new PayPalApiError(502, "PayPal did not return an approval link.");
  return { id: String(data.id), status: String(data.status || "CREATED"), approveUrl: approve.href };
}

export interface CaptureResult {
  orderId: string; status: string; captureId: string | null;
  amountValue: string | null; currency: string | null; customId: string | null;
}
function extractCapture(order: Record<string, unknown>): CaptureResult {
  const units = (order.purchase_units as Record<string, unknown>[] | undefined) || [];
  const unit = units[0] || {};
  const payments = (unit.payments as Record<string, unknown> | undefined) || {};
  const captures = (payments.captures as Record<string, unknown>[] | undefined) || [];
  const capture = captures[0] || {};
  const amount = (capture.amount as Record<string, unknown> | undefined) || {};
  return {
    orderId: String(order.id || ""),
    status: String(capture.status || order.status || ""),
    captureId: capture.id ? String(capture.id) : null,
    amountValue: amount.value ? String(amount.value) : null,
    currency: amount.currency_code ? String(amount.currency_code) : null,
    customId: unit.custom_id ? String(unit.custom_id) : null
  };
}
export async function captureOrder(orderId: string): Promise<CaptureResult> {
  const data = await paypalFetch(`/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`, { method: "POST", body: "{}" });
  return extractCapture(data);
}
export async function getOrder(orderId: string): Promise<CaptureResult & { orderStatus: string }> {
  const data = await paypalFetch(`/v2/checkout/orders/${encodeURIComponent(orderId)}`);
  return { ...extractCapture(data), orderStatus: String(data.status || "") };
}

/** Verify a webhook delivery with PayPal. Returns false when PAYPAL_WEBHOOK_ID is unset. */
export async function verifyWebhookSignature(headers: Headers, event: unknown): Promise<boolean> {
  const webhookId = process.env.PAYPAL_WEBHOOK_ID;
  if (!webhookId || !isPayPalConfigured()) return false;
  const data = await paypalFetch("/v1/notifications/verify-webhook-signature", {
    method: "POST",
    body: JSON.stringify({
      auth_algo: headers.get("paypal-auth-algo"),
      cert_url: headers.get("paypal-cert-url"),
      transmission_id: headers.get("paypal-transmission-id"),
      transmission_sig: headers.get("paypal-transmission-sig"),
      transmission_time: headers.get("paypal-transmission-time"),
      webhook_id: webhookId,
      webhook_event: event
    })
  });
  return data.verification_status === "SUCCESS";
}
