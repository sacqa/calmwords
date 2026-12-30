import { NextResponse } from "next/server"; import Stripe from "stripe";
import { demoStore } from "@/lib/store"; import { hasStripe } from "@/lib/config";
export async function POST(req: Request){
  const payload = await req.text();
  if (!hasStripe() || !process.env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json({ received:true, demo:true,
      note:"Stripe webhook secret not configured; event acknowledged in demo mode only." });
  }
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(payload, req.headers.get("stripe-signature") || "",
      process.env.STRIPE_WEBHOOK_SECRET);
  } catch { return NextResponse.json({ error:"Invalid signature." }, { status:400 }); }
  // Idempotency: in production this check is the webhook_events table unique constraint.
  if (demoStore.webhookEvents.has(event.id))
    return NextResponse.json({ received:true, duplicate:true });
  demoStore.webhookEvents.add(event.id);
  switch (event.type) {
    case "checkout.session.completed":
      // Activate entitlement only after this verified event (see entitlements table).
      break;
    case "invoice.payment_failed":
      // Start grace period + generic payment-failed email (no clinical content).
      break;
    case "customer.subscription.deleted":
      // End entitlement at period end; keep data per retention policy.
      break;
    default: break;
  }
  return NextResponse.json({ received:true });
}
