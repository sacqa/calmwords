import { NextResponse } from "next/server";
import { z } from "zod";
import { findPlan, listPublicCounselors, recordSiteOrder } from "@/lib/site-data";
import { loadPaymentConfig, bankConfigured, newPaymentReference } from "@/lib/payment-config";
import { sessionFromRequest } from "@/lib/customer-session";
import { checkRateLimit, clientIp, AuthError } from "@/lib/builtin-auth";

export const dynamic = "force-dynamic";

const schema = z.object({
  region: z.enum(["us", "uk"]),
  planId: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100),
  counselorSlug: z.string().max(100).optional()
});

/** Create a pending bank-transfer order. Amount is server-side from the
 *  admin plan; bank details are returned only to this signed-in customer
 *  after they chose bank transfer. Plan activates when admin marks paid. */
export async function POST(req: Request) {
  const session = await sessionFromRequest(req);
  if (!session) {
    return NextResponse.json(
      { error: "Please sign in first so we can attach this order to your account and show it in your dashboard." },
      { status: 401 });
  }
  try { checkRateLimit(`bank-order:${clientIp(req)}:${session.email}`); }
  catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  }
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid plan selection." }, { status: 400 });

  const cfg = await loadPaymentConfig();
  if (!bankConfigured(cfg.bank)) {
    return NextResponse.json(
      { error: "Bank transfer is not available yet. No order was created and no payment was taken." },
      { status: 503 });
  }
  const pool = await listPublicCounselors();
  if (!pool.some(c => c.slug === parsed.data.counselorSlug)) {
    return NextResponse.json(
      { error: "No verified counselor is available to match you yet, so checkout is closed and no order was created. Join the waitlist and we will email you when matching opens." },
      { status: 409 });
  }
  const plan = await findPlan(parsed.data.region, parsed.data.planId);
  if (!plan) return NextResponse.json({ error: "That plan is not available. No order was created." }, { status: 400 });

  const reference = newPaymentReference();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + cfg.bankOrderExpiryDays * 24 * 60 * 60 * 1000).toISOString();
  const order = await recordSiteOrder({
    provider: "bank_transfer", method: "bank_transfer",
    orderId: reference, reference, captureId: null,
    planId: plan.slug, planName: plan.name, region: parsed.data.region,
    amountCents: Math.round(plan.price * 100), currency: plan.currency,
    status: "pending_payment", createdAt: now.toISOString(),
    customerEmail: session.email, counselorSlug: parsed.data.counselorSlug || "",
    expiresAt
  });
  const b = cfg.bank;
  return NextResponse.json({
    ok: true,
    order: {
      id: order.id, reference: order.reference, status: order.status,
      planName: order.planName, amount: (order.amountCents / 100).toFixed(2),
      currency: order.currency, expiresAt: order.expiresAt
    },
    bank: {
      bankName: b.bankName, accountTitle: b.accountTitle, iban: b.iban,
      accountNumber: b.accountNumber, swift: b.swift, routingCode: b.routingCode,
      currencyNote: b.currencyNote, instructions: b.instructions
    }
  }, { status: 201 });
}
