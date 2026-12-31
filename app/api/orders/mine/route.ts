import { NextResponse } from "next/server";
import { listOrdersForEmail } from "@/lib/site-data";
import { loadPaymentConfig, bankConfigured } from "@/lib/payment-config";
import { sessionFromRequest } from "@/lib/customer-session";

export const dynamic = "force-dynamic";

/** The signed-in customer's own orders. Bank instructions are included
 *  only for their own pending bank-transfer orders. */
export async function GET(req: Request) {
  const session = await sessionFromRequest(req);
  if (!session) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const orders = await listOrdersForEmail(session.email);
  const cfg = await loadPaymentConfig();
  const bank = bankConfigured(cfg.bank) ? {
    bankName: cfg.bank.bankName, accountTitle: cfg.bank.accountTitle,
    iban: cfg.bank.iban, accountNumber: cfg.bank.accountNumber,
    swift: cfg.bank.swift, routingCode: cfg.bank.routingCode,
    currencyNote: cfg.bank.currencyNote, instructions: cfg.bank.instructions
  } : null;
  return NextResponse.json({
    orders: orders.map(o => ({
      id: o.id, method: o.method || o.provider, reference: o.reference || o.orderId,
      planName: o.planName || o.planId, planId: o.planId, region: o.region,
      amount: (o.amountCents / 100).toFixed(2), currency: o.currency,
      status: o.status, createdAt: o.createdAt, expiresAt: o.expiresAt || null,
      paidAt: o.paidAt || null, proofNote: o.proofNote || "",
      bank: (o.method || o.provider) === "bank_transfer" && o.status === "pending_payment" ? bank : null
    }))
  });
}
