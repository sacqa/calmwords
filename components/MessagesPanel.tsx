"use client";
import { useEffect, useRef, useState } from "react"; import { Send } from "lucide-react";
import { getSupabase } from "@/lib/supabase";
interface Msg { id:string; author:"customer"|"counselor"; body:string; createdAt:string; }

/**
 * Real private messaging. Loads the signed-in user's conversation from
 * Supabase (row-level security: participants only) through /api/messages.
 * Until a counselor is assigned and a conversation exists, it says so
 * plainly — it never invents a thread or a reply.
 */
export default function MessagesPanel() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [state, setState] = useState<"loading"|"ready"|"none"|"error">("loading");
  const [body, setBody] = useState(""); const [busy, setBusy] = useState(false);
  const [error, setError] = useState(""); const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { void (async () => {
    try {
      const sb = getSupabase();
      if (!sb) { setState("none"); return; }
      const { data: sessionData } = await sb.auth.getSession();
      const session = sessionData.session;
      if (!session) { setState("error"); setError("Please sign in again to read your messages."); return; }
      const { data: parts } = await sb.from("conversation_participants")
        .select("conversation_id").eq("user_id", session.user.id).limit(1);
      const cid = parts?.[0]?.conversation_id as string | undefined;
      if (!cid) { setState("none"); return; }
      setConversationId(cid);
      const res = await fetch(`/api/messages?conversationId=${encodeURIComponent(cid)}`, {
        headers: { Authorization: `Bearer ${session.access_token}` } });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Could not load messages.");
      setMessages(d.messages || []); setState("ready");
    } catch (e) {
      setState("error");
      setError(e instanceof Error ? e.message : "Could not load messages.");
    }
  })(); }, []);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim() || busy || !conversationId) return;
    setBusy(true); setError("");
    const text = body; setBody("");
    try {
      const sb = getSupabase(); if (!sb) throw new Error("Messaging is not open yet.");
      const { data: sessionData } = await sb.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) throw new Error("Please sign in again to send a message.");
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ conversationId, body: text }) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Message could not be sent.");
      setMessages(m => [...m, d.message]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Message could not be sent. Your text is restored below — please retry.");
      setBody(text);
    } finally { setBusy(false); }
  }

  if (state === "loading") return <p className="glass-mint rounded-3xl p-5 sm:p-6 text-deep" role="status">Loading your messages…</p>;
  if (state === "none") return (
    <section className="glass-strong rounded-3xl p-5 sm:p-6">
      <h2 className="text-xl font-bold text-deep">Messaging opens after your plan starts</h2>
      <p className="mt-2 text-ink/75">You do not have an assigned counselor or an open conversation yet.
      Verified counselors are being onboarded — once you are matched and your plan is active, your private
      thread will appear here. You can write any time during an active plan; replies arrive in your
      counselor&rsquo;s published working hours.</p>
    </section>);
  return (
    <section aria-label="Private messages" className="glass-strong overflow-hidden rounded-[2rem]">
      <div className="glass-deep px-5 py-4 text-white">
        <p className="font-heading font-bold">Your counselor</p>
        <p className="text-xs text-mint/80">Write any time · replies in published working hours</p>
      </div>
      <div className="max-h-[28rem] space-y-3 overflow-y-auto p-4 sm:p-5" aria-live="polite">
        {messages.length === 0 && <p className="text-sm text-ink/65">No messages yet. Your first message can be one honest sentence.</p>}
        {messages.map(m => (
          <div key={m.id} className={`max-w-[85%] rounded-3xl px-4 py-3 ${m.author === "customer" ? "ml-auto bg-gradient-to-br from-[#2E7D66] to-[#1C5747] text-white shadow-lg shadow-primary/25" : "glass text-ink"}`}>
            <p className="whitespace-pre-wrap">{m.body}</p>
            <p className={`mt-1 text-[11px] ${m.author === "customer" ? "text-mint/80" : "text-ink/50"}`}>
              {new Date(m.createdAt).toLocaleString()} · {m.author === "customer" ? "Delivered" : "Your counselor"}</p>
          </div>))}
        <div ref={endRef} />
      </div>
      {error && <p role="alert" className="glass-peach px-5 py-2 text-sm">{error}</p>}
      <form onSubmit={send} className="flex gap-2 border-t border-white/50 p-3 sm:p-4">
        <label className="sr-only" htmlFor="chat-body">Write a message</label>
        <textarea id="chat-body" value={body} onChange={e => setBody(e.target.value)} rows={2} maxLength={8000}
          placeholder="Write it here, at your own pace…" className="glass-input min-w-0 flex-1 resize-none rounded-3xl px-4 py-3" />
        <button disabled={busy || !body.trim()} className="btn-primary self-end h-12 w-12 shrink-0 rounded-full p-3 disabled:opacity-40" aria-label="Send message"><Send size={18} aria-hidden /></button>
      </form>
      <p className="px-5 pb-4 text-xs text-ink/60">Only you and your counselor can access this thread; notifications never include message content.</p>
    </section>
  );
}
