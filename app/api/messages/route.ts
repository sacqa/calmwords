import { NextResponse } from "next/server";
import { messageSchema } from "@/lib/validation";
import { anonClient, supabaseConfigured, userClient } from "@/lib/supabase-server";

/**
 * Private messaging, backed by the Supabase `messages` table.
 * Row-level security restricts reads/writes to conversation participants.
 * Without Supabase configured, messaging is closed (503) and nothing is
 * stored — a customer's words must never land somewhere no counselor reads.
 * No reply is ever fabricated: the counselor replies in working hours.
 */
function messagingClosed() {
  return NextResponse.json(
    { error: "Messaging is not open yet. Accounts and counselor messaging launch once verified counselors are onboarded — no message was stored or sent." },
    { status: 503 });
}
async function requireUser(req: Request) {
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const anon = anonClient(); if (!anon) return null;
  const { data, error } = await anon.auth.getUser(token);
  if (error || !data.user) return null;
  return { user: data.user, token };
}
export async function GET(req: Request) {
  if (!supabaseConfigured()) return messagingClosed();
  const auth = await requireUser(req);
  if (!auth) return NextResponse.json({ error: "Please sign in to read messages." }, { status: 401 });
  const conversationId = new URL(req.url).searchParams.get("conversationId") || "";
  if (!conversationId) return NextResponse.json({ error: "Missing conversationId." }, { status: 400 });
  const sb = userClient(auth.token)!;
  const { data, error } = await sb.from("messages")
    .select("id, conversation_id, author_id, body, created_at")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true });
  if (error) return NextResponse.json({ error: "Messages could not be loaded." }, { status: 502 });
  return NextResponse.json({
    messages: (data || []).map(m => ({
      id: m.id, conversationId: m.conversation_id,
      author: m.author_id === auth.user.id ? "customer" : "counselor",
      body: m.body, createdAt: m.created_at
    }))
  });
}
export async function POST(req: Request) {
  if (!supabaseConfigured()) return messagingClosed();
  const auth = await requireUser(req);
  if (!auth) return NextResponse.json({ error: "Please sign in to send a message." }, { status: 401 });
  const parsed = messageSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Message must be 1–8000 characters." }, { status: 400 });
  const sb = userClient(auth.token)!;
  const { data, error } = await sb.from("messages")
    .insert({ conversation_id: parsed.data.conversationId, author_id: auth.user.id, body: parsed.data.body })
    .select("id, conversation_id, author_id, body, created_at")
    .single();
  if (error) {
    return NextResponse.json(
      { error: "Your message could not be sent. It was not stored — please retry." }, { status: 502 });
  }
  return NextResponse.json({
    message: {
      id: data.id, conversationId: data.conversation_id, author: "customer",
      body: data.body, createdAt: data.created_at
    }
  }, { status: 201 });
}
