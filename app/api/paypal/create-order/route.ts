import { NextResponse } from "next/server";
import { checkoutSchema } from "@/lib/validation";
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
