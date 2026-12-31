import { NextResponse } from "next/server";
import { paypalCaptureSchema } from "@/lib/validation";
import {
  captureOrder, getOrder, parseCustomId,
  expectedAmount, PayPalApiError, type CaptureResult, type PayPalCredentials
} from "@/lib/paypal";
import { resolvePayPal } from "@/lib/payment-config";
import { sessionFromRequest } from "@/lib/customer-session";
import { recordPayment, findPayment } from "@/lib/payments";
import { findPlan } from "@/lib/site-data";

async function verifyAndRecord(result: CaptureResult, customerEmail = "") {
  const meta = parseCustomId(result.customId);
  if (!meta) return { ok: false as const, status: 422, error: "This PayPal order is not a CalmWords plan order." };
  const plan = await findPlan(meta.region, meta.planId);
  const expected = expectedAmount(meta.region, meta.planId,
    plan ? { name: plan.name, price: plan.price, days: plan.days, currency: plan.currency } : undefined);
  if (result.status !== "COMPLETED")
    return { ok: false as const, status: 422, error: `Payment is not completed (status: ${result.status || "unknown"}).` };
  if (result.amountValue !== expected.value || result.currency !== expected.currency)
    return { ok: false as const, status: 422, error: "Paid amount does not match the selected plan. Please contact support — do not pay again." };
  const { record, duplicate } = await recordPayment({
    provider: "paypal", method: "paypal", orderId: result.orderId, captureId: result.captureId,
    planId: meta.planId, planName: plan?.name || meta.planId, region: meta.region,
    amountCents: expected.amountCents, currency: expected.currency, status: "paid",
    customerEmail
  });
  return { ok: true as const, record, duplicate };
}

export async function POST(req: Request) {
  const parsed = paypalCaptureSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Missing PayPal order id." }, { status: 400 });
  const creds: PayPalCredentials | null = await resolvePayPal();
  if (!creds) {
    return NextResponse.json(
      { error: "PayPal is not connected yet. No payment was taken." }, { status: 503 });
  }
  const { orderId } = parsed.data;
  // Idempotent: a refresh on the success page must not capture twice.
  const existing = findPayment(orderId);
  if (existing) return NextResponse.json({ ok: true, duplicate: true, payment: existing });
  try {
    let result: CaptureResult;
    try {
      result = await captureOrder(orderId, creds);
    } catch (e) {
      // Already captured (e.g. webhook or a previous attempt): read the order back.
      if (e instanceof PayPalApiError && e.status === 422) result = await getOrder(orderId, creds);
      else throw e;
    }
    const session = await sessionFromRequest(req);
    const verified = await verifyAndRecord(result, session?.email || "");
    if (!verified.ok) return NextResponse.json({ error: verified.error }, { status: verified.status });
    return NextResponse.json({ ok: true, duplicate: verified.duplicate, payment: verified.record });
  } catch {
    return NextResponse.json(
      { error: "We could not confirm your PayPal payment. If PayPal shows a completed payment, contact support with your order id — do not pay again." },
      { status: 502 });
  }
}
