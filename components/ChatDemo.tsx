"use client";
import { useEffect, useRef, useState } from "react"; import { Send } from "lucide-react";
interface Msg { id:string; author:"customer"|"counselor"; body:string; createdAt:string; read:boolean; }
export default function ChatDemo({ counselorName = "your counselor" }: { counselorName?: string }) {
  const [messages, setMessages] = useState<Msg[]>([]); const [body, setBody] = useState(""); const [busy, setBusy] = useState(false);
  const [error, setError] = useState(""); const endRef = useRef<HTMLDivElement>(null);
  useEffect(()=>{ fetch("/api/messages?conversationId=demo").then(async r=>{ const d=await r.json().catch(()=>({})); if(!r.ok) throw new Error(d.error||"Could not load messages."); setMessages(d.messages||[]); }).catch(e=>setError(e instanceof Error?e.message:"Could not load messages.")); },[]);
  useEffect(()=>{ endRef.current?.scrollIntoView({ behavior:"smooth" }); },[messages]);
  const unread = messages.filter(m=>m.author==="counselor" && !m.read).length;
  async function send(e: React.FormEvent) {
    e.preventDefault(); if (!body.trim() || busy) return; setBusy(true); setError("");
    const optimistic: Msg = { id:`tmp-${Date.now()}`, author:"customer", body, createdAt:new Date().toISOString(), read:true };
    setMessages(m=>[...m,optimistic]); setBody("");
    try {
      const res = await fetch("/api/messages", { method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({ conversationId:"demo", body: optimistic.body }) });
      const data = await res.json().catch(()=>({}));
      if (!res.ok) throw new Error(data.error || "send failed");
      setMessages(m=>[...m.filter(x=>x.id!==optimistic.id), data.message, ...(data.reply?[data.reply]:[])]);
    } catch (e) { setError(e instanceof Error && e.message!=="send failed" ? e.message : "Message could not be sent. Your text is kept above — please retry."); setBody(optimistic.body); }
    finally { setBusy(false); }
  }
  return (
    <section aria-label={`Private messages with ${counselorName}`} className="overflow-hidden rounded-3xl border border-deep/10 bg-white shadow-soft">
      <div className="flex items-center justify-between bg-deep px-5 py-4 text-white">
        <div><p className="font-heading font-bold">{counselorName}</p><p className="text-xs text-mint/80">Write any time · replies in published working hours</p></div>
        {unread>0 && <span className="rounded-full bg-peach px-2.5 py-1 text-xs font-bold text-deep">{unread} unread</span>}
      </div>
      <div className="max-h-[28rem] space-y-3 overflow-y-auto bg-warm p-5" aria-live="polite">
        {messages.map(m=>(
          <div key={m.id} className={`max-w-[85%] rounded-3xl px-4 py-3 ${m.author==="customer"?"ml-auto bg-primary text-white":"bg-white text-ink shadow"}`}>
            <p className="whitespace-pre-wrap">{m.body}</p>
            <p className={`mt-1 text-[11px] ${m.author==="customer"?"text-mint/80":"text-ink/50"}`}>
              {new Date(m.createdAt).toLocaleString()} · {m.author==="customer"?"Delivered":"Demo counselor"}</p>
          </div>))}
        <div ref={endRef} />
      </div>
      {error && <p role="alert" className="bg-peach/50 px-5 py-2 text-sm">{error}</p>}
      <form onSubmit={send} className="flex gap-2 border-t border-deep/10 p-4">
        <label className="sr-only" htmlFor="chat-body">Write a message</label>
        <textarea id="chat-body" value={body} onChange={e=>setBody(e.target.value)} rows={2} maxLength={8000}
          placeholder="Write it here, at your own pace…" className="flex-1 resize-none rounded-2xl border border-deep/20 p-3" />
        <button disabled={busy || !body.trim()} className="self-end rounded-full bg-primary p-3 text-white disabled:opacity-40" aria-label="Send message"><Send size={18} aria-hidden /></button>
      </form>
      <p className="px-5 pb-4 text-xs text-ink/60">Demo conversation. In production only you and your counselor can access this thread; notifications never include message content.</p>
    </section>
  );
}
