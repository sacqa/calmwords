/**
 * In-memory store. Used for demo data behind auth and as the idempotency /
 * payment-record fallback until Supabase tables are live
 * (see supabase/migrations). Never store message content here in live mode.
 */
export interface DemoMessage { id: string; conversationId: string; author: "customer" | "counselor"; body: string; createdAt: string; read: boolean; }
export interface PaymentRecord {
  provider: "paypal"; orderId: string; captureId: string | null;
  planId: string; region: "us" | "uk"; amountCents: number; currency: string;
  status: string; createdAt: string;
}
interface StoreShape {
  messages: DemoMessage[]; tickets: unknown[]; webhookEvents: Set<string>;
  payments: PaymentRecord[]; processedOrders: Set<string>;
}
const g = globalThis as unknown as { __calmwords?: StoreShape };
if (!g.__calmwords) g.__calmwords = { messages: [
  { id:"m1", conversationId:"demo", author:"counselor", body:"Hello, and welcome. There is no rush here — write as much or as little as feels right, whenever it suits you. (Demo message)", createdAt:new Date(Date.now()-86400000).toISOString(), read:true }
], tickets: [], webhookEvents: new Set(), payments: [], processedOrders: new Set() };
if (!g.__calmwords.payments) g.__calmwords.payments = [];
if (!g.__calmwords.processedOrders) g.__calmwords.processedOrders = new Set();
export const demoStore = g.__calmwords;
export function demoReply(): string {
  return "Thank you for trusting me with that. I have read it carefully, and I will reply in full within my working hours. For now, notice one small thing that felt even slightly steadier today. (Demo reply — no real counselor has seen this.)";
}
