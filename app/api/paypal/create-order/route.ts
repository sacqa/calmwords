import { NextResponse } from "next/server";
import { checkoutSchema } from "@/lib/validation";
import { findPlan, listPublicCounselors } from "@/lib/site-data";
import { createOrder, PayPalApiError, expectedAmount } from "@/lib/paypal";
import { resolvePayPal } from "@/lib/payment-config";
import { recordSiteOrder } from "@/lib/site-data";
import { sessionFromRequest } from "@/lib/customer-session";

export async function POST(req: Request) {
  const parsed = checkoutSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid plan selection." }, { status: 400 });
  const creds = await resolvePayPal();
  if (!creds) {
    return NextResponse.json(
      { error: "PayPal is not connected yet. No payment was taken. Please choose another payment method or contact support." },
      { status: 503 }
    );
  }
  // Never charge for a counselor who does not exist: checkout requires a
  // matched, verified counselor from the live pool.
  const pool = await listPublicCounselors();
  if (!pool.some(c => c.slug === parsed.data.counselorSlug)) {
    return NextResponse.json(
      { error: "No verified counselor is available to match you yet, so checkout is closed and no payment was taken. Join the waitlist and we will email you when matching opens." },
      { status: 409 });
  }
  const { region, planId } = parsed.data;
  const plan = await findPlan(region, planId);
  if (!plan) return NextResponse.json({ error: "That plan is not available. No payment was taken." }, { status: 400 });
  const override = { name: plan.name, price: plan.price, days: plan.days, currency: plan.currency };
  try {
    const order = await createOrder(region, planId, override, creds);
    const expected = expectedAmount(region, planId, override);
    const session = await sessionFromRequest(req);
    await recordSiteOrder({
      provider: "paypal", method: "paypal", orderId: order.id, captureId: null,
      planId, planName: plan.name, region, amountCents: expected.amountCents,
      currency: expected.currency, status: "pending",
      createdAt: new Date().toISOString(),
      customerEmail: session?.email || "", counselorSlug: parsed.data.counselorSlug || ""
    }).catch(() => {});
    return NextResponse.json({
      orderId: order.id, status: order.status, approveUrl: order.approveUrl,
      amount: expected.value, currency: expected.currency, planId, region
    });
  } catch (e) {
    const status = e instanceof PayPalApiError ? 502 : 500;
    return NextResponse.json({ error: "PayPal could not start checkout. No payment was taken." }, { status });
  }
}
