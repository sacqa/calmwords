import { NextResponse } from "next/server";
import { checkoutSchema } from "@/lib/validation";
import { counselors } from "@/lib/data";
import { createOrder, isPayPalConfigured, PayPalApiError, expectedAmount } from "@/lib/paypal";

export async function POST(req: Request) {
  const parsed = checkoutSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid plan selection." }, { status: 400 });
  if (!isPayPalConfigured()) {
    return NextResponse.json(
      { error: "PayPal is not configured yet. No payment was taken. Please try again later or contact support." },
      { status: 503 }
    );
  }
  // Never charge for a counselor who does not exist: checkout requires a
  // matched, verified counselor from the live pool.
  if (!counselors.some(c => c.slug === parsed.data.counselorSlug)) {
    return NextResponse.json(
      { error: "No verified counselor is available to match you yet, so checkout is closed and no payment was taken. Join the waitlist and we will email you when matching opens." },
      { status: 409 });
  }
  const { region, planId } = parsed.data;
  try {
    const order = await createOrder(region, planId);
    const expected = expectedAmount(region, planId);
    return NextResponse.json({
      orderId: order.id, status: order.status, approveUrl: order.approveUrl,
      amount: expected.value, currency: expected.currency, planId, region
    });
  } catch (e) {
    const status = e instanceof PayPalApiError ? 502 : 500;
    return NextResponse.json({ error: "PayPal could not start checkout. No payment was taken." }, { status });
  }
}
