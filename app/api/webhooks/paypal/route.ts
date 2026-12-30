import { NextResponse } from "next/server";
import { verifyWebhookSignature, parseCustomId, expectedAmount, isPayPalConfigured } from "@/lib/paypal";
import { recordPayment } from "@/lib/payments";
import { runtimeStore } from "@/lib/store";

export async function POST(req: Request) {
  const event = await req.json().catch(() => null) as Record<string, unknown> | null;
  if (!event || typeof event.id !== "string" || typeof event.event_type !== "string")
    return NextResponse.json({ error: "Invalid webhook payload." }, { status: 400 });
  if (!isPayPalConfigured() || !process.env.PAYPAL_WEBHOOK_ID) {
    return NextResponse.json(
      { error: "PayPal webhook is not configured yet (PAYPAL_WEBHOOK_ID missing)." }, { status: 503 });
  }
  const verified = await verifyWebhookSignature(req.headers, event).catch(() => false);
  if (!verified) return NextResponse.json({ error: "Invalid signature." }, { status: 400 });

  // Idempotency: production equivalent is the webhook_events unique constraint.
  if (runtimeStore.webhookEvents.has(event.id))
    return NextResponse.json({ received: true, duplicate: true });
  runtimeStore.webhookEvents.add(event.id);

  if (event.event_type === "PAYMENT.CAPTURE.COMPLETED") {
    const resource = (event.resource || {}) as Record<string, unknown>;
    const amount = (resource.amount || {}) as Record<string, unknown>;
    const meta = parseCustomId(typeof resource.custom_id === "string" ? resource.custom_id : null);
    const orderId = typeof resource.supplementary_data === "object" && resource.supplementary_data
      ? String(((resource.supplementary_data as Record<string, unknown>).related_ids as Record<string, unknown> | undefined)?.order_id || "")
      : "";
    if (meta && orderId) {
      const expected = expectedAmount(meta.region, meta.planId);
      if (String(amount.value) === expected.value && String(amount.currency_code) === expected.currency) {
        await recordPayment({
          provider: "paypal", orderId,
          captureId: resource.id ? String(resource.id) : null,
          planId: meta.planId, region: meta.region,
          amountCents: expected.amountCents, currency: expected.currency, status: "COMPLETED"
        });
      }
    }
  }
  return NextResponse.json({ received: true });
}
