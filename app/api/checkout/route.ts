import { NextResponse } from "next/server"; import Stripe from "stripe";
import { checkoutSchema } from "@/lib/validation"; import { getPlan } from "@/lib/pricing";
import { regionConfig } from "@/lib/regions"; import { config, hasStripe } from "@/lib/config";
export async function POST(req: Request){
  const parsed = checkoutSchema.safeParse(await req.json().catch(()=>null));
  if (!parsed.success) return NextResponse.json({ error:"Invalid plan selection." }, { status:400 });
  const { region, planId } = parsed.data; const plan = getPlan(planId)!; const rc = regionConfig[region];
  if (!hasStripe()) {
    return NextResponse.json({ demo:true,
      message:`Demo checkout: ${plan.name} (${rc.symbol}${plan.price[region]}) selected. No payment was taken — add Stripe test keys to enable real Checkout.` });
  }
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
  const session = await stripe.checkout.sessions.create({
    mode: plan.days === 7 ? "payment" : "subscription",
    line_items: [{ quantity:1, price_data:{ currency: rc.currency.toLowerCase(),
      unit_amount: plan.price[region]*100,
      product_data:{ name:`CalmWords ${plan.name}` },
      ...(plan.days===7 ? {} : { recurring:{ interval:"month" as const } }) } }],
    // Metadata carries plan/region only — never health, intake or message data.
    metadata: { planId, region },
    success_url: `${config.siteUrl}/dashboard/billing?checkout=success`,
    cancel_url: `${config.siteUrl}/${region}/pricing?checkout=cancelled`
  });
  return NextResponse.json({ demo:false, url: session.url });
}
