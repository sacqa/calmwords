/**
 * Runtime-only in-memory store: webhook idempotency keys and the payment
 * record fallback until Supabase tables are live (see supabase/migrations).
 * It holds no people, no messages and no tickets — message content is never
 * stored here.
 */
export interface PaymentRecord {
  provider: string; orderId: string; captureId: string | null;
  planId: string; region: string; amountCents: number; currency: string;
  status: string; createdAt: string;
  method?: string; customerEmail?: string; planName?: string;
  counselorSlug?: string; reference?: string;
}
interface StoreShape {
  webhookEvents: Set<string>;
  payments: PaymentRecord[]; processedOrders: Set<string>;
}
const g = globalThis as unknown as { __calmwords?: StoreShape };
if (!g.__calmwords) g.__calmwords = { webhookEvents: new Set(), payments: [], processedOrders: new Set() };
export const runtimeStore = g.__calmwords;
