/** Demo in-memory store. Replaced by Supabase tables (see supabase/migrations) in production. */
export interface DemoMessage { id: string; conversationId: string; author: "customer" | "counselor"; body: string; createdAt: string; read: boolean; }
const g = globalThis as unknown as { __calmwords?: { messages: DemoMessage[]; tickets: unknown[]; webhookEvents: Set<string> } };
if (!g.__calmwords) g.__calmwords = { messages: [
  { id:"m1", conversationId:"demo", author:"counselor", body:"Hello, and welcome. There is no rush here — write as much or as little as feels right, whenever it suits you. (Demo message)", createdAt:new Date(Date.now()-86400000).toISOString(), read:true }
], tickets: [], webhookEvents: new Set() };
export const demoStore = g.__calmwords;
export function demoReply(): string {
  return "Thank you for trusting me with that. I have read it carefully, and I will reply in full within my working hours. For now, notice one small thing that felt even slightly steadier today. (Demo reply — no real counselor has seen this.)";
}
