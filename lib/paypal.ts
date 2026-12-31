/**
 * PayPal Orders API v2 — SERVER ONLY.
 * Never import this module from a client component: it handles the
 * client secret (admin-connected in /dashboard/admin/payments, encrypted
 * at rest, or PAYPAL_* env fallback — see lib/payment-config.ts).
 * Amounts are always computed server-side from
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

export interface PayPalCredentials {
  clientId: string; clientSecret: string; mode: PayPalEnv; webhookId?: string;
}
export function paypalBaseUrlForMode(mode: PayPalEnv): string {
  return mode === "live" ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com";
}
function envCredentials(): PayPalCredentials | null {
  if (!isPayPalConfigured()) return null;
  return {
    clientId: process.env.PAYPAL_CLIENT_ID as string,
    clientSecret: process.env.PAYPAL_CLIENT_SECRET as string,
    mode: paypalEnv(), webhookId: process.env.PAYPAL_WEBHOOK_ID || ""
  };
}

interface TokenCache { accessToken: string; expiresAt: number; key: string }
const g = globalThis as unknown as { __calmwordsPayPalToken?: TokenCache };

async function getAccessToken(creds?: PayPalCredentials | null): Promise<string> {
  const c = creds ?? envCredentials();
  if (!c) throw new PayPalNotConfiguredError();
  const key = `${c.mode}:${c.clientId}`;
  const cached = g.__calmwordsPayPalToken;
  if (cached && cached.key === key && cached.expiresAt > Date.now() + 60_000) return cached.accessToken;
  const basic = Buffer.from(`${c.clientId}:${c.clientSecret}`).toString("base64");
  let res: Response;
  try {
    res = await fetch(`${paypalBaseUrlForMode(c.mode)}/v1/oauth2/token`, {
    method: "POST",
    headers: { Authorization: `Basic ${basic}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials",
    cache: "no-store",
      signal: AbortSignal.timeout(15_000)
    });
  } catch {
    throw new PayPalApiError(502, "Could not reach PayPal. No payment was taken.");
  }
  if (!res.ok) throw new PayPalApiError(res.status, "PayPal authentication failed. Check the Client ID, Client Secret and sandbox/live mode.");
  const data = (await res.json()) as { access_token: string; expires_in: number };
  g.__calmwordsPayPalToken = { accessToken: data.access_token, expiresAt: Date.now() + data.expires_in * 1000, key };
  return data.access_token;
}

async function paypalFetch(path: string, init: RequestInit = {}, creds?: PayPalCredentials | null): Promise<Record<string, unknown>> {
  const c = creds ?? envCredentials();
  if (!c) throw new PayPalNotConfiguredError();
  const token = await getAccessToken(c);
  let res: Response;
  try {
    res = await fetch(`${paypalBaseUrlForMode(c.mode)}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...(init.headers || {}) },
    cache: "no-store",
      signal: init.signal ?? AbortSignal.timeout(20_000)
    });
  } catch {
    throw new PayPalApiError(502, "Could not reach PayPal. No payment was taken.");
  }
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    // Sanitized: PayPal error name/message only, never credentials or request bodies.
    const name = typeof data.name === "string" ? data.name : "PAYPAL_ERROR";
    throw new PayPalApiError(res.status, `PayPal request failed (${name}).`);
  }
  return data;
}

export interface CreatedOrder { id: string; status: string; approveUrl: string }
export async function createOrder(region: Region, planId: string, override?: PlanOverride, creds?: PayPalCredentials | null): Promise<CreatedOrder> {
  const payload = buildOrderPayload(region, planId, config.siteUrl, override);
  const data = await paypalFetch("/v2/checkout/orders", {
    method: "POST",
    headers: { "PayPal-Request-Id": `calmwords-${planId}-${region}-${Date.now()}` },
    body: JSON.stringify(payload)
  }, creds);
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
export async function captureOrder(orderId: string, creds?: PayPalCredentials | null): Promise<CaptureResult> {
  const data = await paypalFetch(`/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`, { method: "POST", body: "{}" }, creds);
  return extractCapture(data);
}
export async function getOrder(orderId: string, creds?: PayPalCredentials | null): Promise<CaptureResult & { orderStatus: string }> {
  const data = await paypalFetch(`/v2/checkout/orders/${encodeURIComponent(orderId)}`, {}, creds);
  return { ...extractCapture(data), orderStatus: String(data.status || "") };
}

/** Verify a webhook delivery with PayPal. Returns false when no webhook id is configured. */
export async function verifyWebhookSignature(headers: Headers, event: unknown, creds?: PayPalCredentials | null): Promise<boolean> {
  const c = creds ?? envCredentials();
  const webhookId = c?.webhookId || "";
  if (!webhookId || !c) return false;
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
  }, c);
  return data.verification_status === "SUCCESS";
}

/** Admin "Test connection": OAuth token request only, no order created. */
export async function testPayPalConnection(
  creds: PayPalCredentials,
  fetchFn: typeof fetch = fetch
): Promise<{ ok: boolean; message: string }> {
  try {
    const basic = Buffer.from(`${creds.clientId}:${creds.clientSecret}`).toString("base64");
    const res = await fetchFn(`${paypalBaseUrlForMode(creds.mode)}/v1/oauth2/token`, {
      method: "POST",
      headers: { Authorization: `Basic ${basic}`, "Content-Type": "application/x-www-form-urlencoded" },
      body: "grant_type=client_credentials",
      cache: "no-store",
      signal: AbortSignal.timeout(15_000)
    });
    if (res.ok) return { ok: true, message: `Connected to PayPal (${creds.mode}). Credentials are valid.` };
    return { ok: false, message: `PayPal rejected these credentials for ${creds.mode} mode (HTTP ${res.status}). Check the Client ID, secret and mode — sandbox credentials only work in sandbox mode.` };
  } catch {
    return { ok: false, message: "Could not reach PayPal to test the connection. Please try again." };
  }
}

/** Refund a captured payment in full via PayPal. Admin-triggered only. */
export async function refundCapture(captureId: string, creds?: PayPalCredentials | null): Promise<{ id: string; status: string }> {
  const data = await paypalFetch(`/v2/payments/captures/${encodeURIComponent(captureId)}/refund`,
    { method: "POST", body: "{}" }, creds);
  return { id: String(data.id || ""), status: String(data.status || "") };
}
