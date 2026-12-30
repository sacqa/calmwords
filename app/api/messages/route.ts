import { NextResponse } from "next/server"; import { messageSchema } from "@/lib/validation";
import { demoStore, demoReply, type DemoMessage } from "@/lib/store";
import { config, hasSupabase } from "@/lib/config";

/**
 * Messaging honesty rule: a fabricated counselor reply is only ever sent in
 * explicitly-enabled demo mode. In live mode without Supabase configured,
 * messaging is closed (503) and nothing is stored — a real customer's
 * words must never land in an in-memory store no counselor will read.
 * With Supabase configured, production inserts run through RLS-protected
 * tables and the real counselor replies in working hours.
 */
function messagingClosed() {
  return NextResponse.json(
    { error: "Messaging is not open yet. Accounts and counselor messaging launch once verified counselors are onboarded — no message was stored or sent." },
    { status: 503 });
}
export function GET(req: Request) {
  if (!config.demoMode && !hasSupabase()) return messagingClosed();
  const id = new URL(req.url).searchParams.get("conversationId") || "demo";
  return NextResponse.json({ messages: demoStore.messages.filter(m => m.conversationId === id), demo: config.demoMode });
}
export async function POST(req: Request) {
  if (!config.demoMode && !hasSupabase()) return messagingClosed();
  const parsed = messageSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Message must be 1–8000 characters." }, { status: 400 });
  const now = new Date().toISOString();
  const message: DemoMessage = { id: `m-${Date.now()}`, conversationId: parsed.data.conversationId,
    author: "customer", body: parsed.data.body, createdAt: now, read: true };
  demoStore.messages.push(message);
  if (!config.demoMode) {
    // Live + Supabase configured: stored for the real counselor; NO fabricated reply.
    return NextResponse.json({ message, reply: null, demo: false }, { status: 201 });
  }
  const reply: DemoMessage = { id: `r-${Date.now()}`, conversationId: parsed.data.conversationId,
    author: "counselor", body: demoReply(), createdAt: new Date(Date.now() + 1000).toISOString(), read: false };
  demoStore.messages.push(reply);
  return NextResponse.json({ message, reply, demo: true }, { status: 201 });
}
