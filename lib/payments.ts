/**
 * Payment recording layer. Idempotent by PayPal order id.
 * In-memory record is the fallback; when Supabase service-role credentials
 * are configured the payment is also inserted into the `payments` table
 * (see supabase/migrations/0002_paypal.sql — run it before relying on this).
 * Records plan/region/amount only — never health, intake or message data.
 */
import { createClient } from "@supabase/supabase-js";
import { runtimeStore, type PaymentRecord } from "./store";

export type { PaymentRecord };

export async function recordPayment(rec: Omit<PaymentRecord, "createdAt">): Promise<{ record: PaymentRecord; duplicate: boolean; persistedTo: "supabase" | "memory" }> {
  const existing = runtimeStore.payments.find(p => p.orderId === rec.orderId);
  if (existing) return { record: existing, duplicate: true, persistedTo: "memory" };
  const record: PaymentRecord = { ...rec, createdAt: new Date().toISOString() };
  runtimeStore.payments.push(record);
  runtimeStore.processedOrders.add(rec.orderId);

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && serviceKey) {
    try {
      const sb = createClient(url, serviceKey, { auth: { persistSession: false } });
      const { error } = await sb.from("payments").insert({
        provider: "paypal",
        provider_payment_id: rec.captureId || rec.orderId,
        amount_cents: rec.amountCents,
        currency: rec.currency,
        status: rec.status.toLowerCase(),
        plan_id: rec.planId,
        region: rec.region
      });
      // Unique-violation = already recorded by webhook/capture race: still idempotent success.
      if (!error || error.code === "23505") return { record, duplicate: false, persistedTo: "supabase" };
    } catch { /* fall through to memory record; payment itself already captured */ }
  }
  return { record, duplicate: false, persistedTo: "memory" };
}
export function findPayment(orderId: string): PaymentRecord | undefined {
  return runtimeStore.payments.find(p => p.orderId === orderId);
}
