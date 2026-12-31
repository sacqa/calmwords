"use client";
import { useState } from "react";
import type { Region } from "@/lib/regions";
export default function WaitlistForm({ region }: { region: Region }) {
  const [email, setEmail] = useState(""); const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg("");
    try {
      const res = await fetch("/api/waitlist", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, region }) });
      const d = await res.json().catch(() => ({}));
      if (res.ok) { setMsg("You are on the waitlist. We will email you when matching opens — no charge, ever, for waiting."); setEmail(""); }
      else setMsg(d.error || "Could not join the waitlist. Please try again.");
    } catch { setMsg("Could not join the waitlist. Please try again."); }
    finally { setBusy(false); }
  }
  return (
    <form onSubmit={submit} className="mt-5 flex flex-col gap-3 sm:flex-row">
      <label className="sr-only" htmlFor={`waitlist-email-${region}`}>Email for waitlist</label>
      <input id={`waitlist-email-${region}`} type="email" required value={email} onChange={e => setEmail(e.target.value)}
        placeholder="you@example.com" className="glass-input w-full rounded-full px-5 py-3 sm:max-w-sm" />
      <button disabled={busy} className="btn-primary rounded-full px-6 py-3 font-semibold disabled:opacity-50">
        {busy ? "Joining…" : "Join the waitlist"}</button>
      {msg && <p role="status" className="w-full text-sm font-medium text-deep sm:basis-full">{msg}</p>}
    </form>
  );
}
