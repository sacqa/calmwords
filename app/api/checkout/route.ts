import { NextResponse } from "next/server"; import Stripe from "stripe";
import { checkoutSchema } from "@/lib/validation";
import { findPlan, listPublicCounselors } from "@/lib/site-data";
import { regionConfig } from "@/lib/regions"; import { config, hasStripe } from "@/lib/config";
export async function POST(req: Request){
  const parsed = checkoutSchema.safeParse(await req.json().catch(()=>null));
  if (!parsed.success) return NextResponse.json({ error:"Invalid plan selection." }, { status:400 });
  const { region, planId } = parsed.data; const rc = regionConfig[region];
  const plan = await findPlan(region, planId);
  if (!plan) return NextResponse.json({ error: "That plan is not available. No payment was taken." }, { status: 400 });
  if (!hasStripe()) {
    return NextResponse.json(
      { error:"Stripe is not configured. PayPal is the primary payment method — use /api/paypal/create-order. No payment was taken." },
      { status:503 });
  }
  // Never charge for a counselor who does not exist: checkout requires a
  // matched, verified counselor from the live pool.
  const pool = await listPublicCounselors();
  if (!pool.some(c => c.slug === parsed.data.counselorSlug)) {
    return NextResponse.json(
      { error: "No verified counselor is available to match you yet, so checkout is closed and no payment was taken. Join the waitlist and we will email you when matching opens." },
      { status: 409 });
  }
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
  const session = await stripe.checkout.sessions.create({
    mode: plan.days === 7 ? "payment" : "subscription",
    line_items: [{ quantity:1, price_data:{ currency: plan.currency.toLowerCase(),
      unit_amount: Math.round(plan.price*100),
      product_data:{ name:`CalmWords ${plan.name}` },
      ...(plan.days===7 ? {} : { recurring:{ interval:"month" as const } }) } }],
    // Metadata carries plan/region only — never health, intake or message data.
    metadata: { planId, region },
    success_url: `${config.siteUrl}/dashboard/billing?checkout=success`,
    cancel_url: `${config.siteUrl}/${region}/pricing?checkout=cancelled`
  });
  return NextResponse.json({ url: session.url });
}
