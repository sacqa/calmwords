"use client";
import Link from "next/link";
import { useState } from "react"; import DashboardShell from "@/components/DashboardShell";
import { getSupabase } from "@/lib/supabase";
export default function Page(){
  const [msg,setMsg]=useState("");
  const card="glass-strong rounded-3xl p-5 sm:p-6";
  const unavailable="Saving is unavailable until your account is connected to the database. Nothing was saved.";
  async function dataRequest(kind:"access"|"deletion"){
    const sb=getSupabase();
    if(!sb){ setMsg(unavailable); return; }
    const { data } = await sb.auth.getSession();
    const user=data.session?.user;
    if(!user){ setMsg("Please sign in again to make this request."); return; }
    const { error } = await sb.from("data_requests").insert({ user_id:user.id, kind });
    setMsg(error ? "Your request could not be recorded. Please contact support instead."
      : kind==="access" ? "Data access request recorded. We will email you when it is ready."
      : "Deletion request recorded. Nothing has been deleted yet — we will confirm with you first.");
  }
  return <DashboardShell role="customer" title="Account settings">
    <div className="grid gap-5 md:grid-cols-2">
      <section className={card}><h2 className="text-xl font-bold text-deep">Notifications</h2>
        <label className="mt-3 flex gap-3"><input type="checkbox" defaultChecked className="mt-1" />
          <span>Email me when I have a new message <span className="block text-sm text-ink/60">Generic subject only — message content is never included.</span></span></label>
        <label className="mt-3 flex gap-3"><input type="checkbox" className="mt-1" /><span>Read receipts</span></label>
        <button onClick={()=>setMsg(unavailable)} className="mt-4 btn-primary rounded-full px-5 py-2.5 font-semibold">Save preferences</button></section>
      <section className={card}><h2 className="text-xl font-bold text-deep">Password & security</h2>
        <p className="mt-2 text-ink/75">Password changes and optional MFA are handled by Supabase Auth.</p>
        <Link href="/auth/forgot-password" className="mt-4 inline-block btn-glass rounded-full px-5 py-2.5 font-semibold !text-primary">Reset password</Link></section>
      <section className={card}><h2 className="text-xl font-bold text-deep">Your data</h2>
        <p className="mt-2 text-ink/75">Request a copy of your data, or ask for deletion. Requests are logged and handled under the privacy policy.</p>
        <div className="mt-4 flex gap-3">
          <button onClick={()=>void dataRequest("access")} className="btn-deep rounded-full px-5 py-2.5 font-semibold">Request my data</button>
          <button onClick={()=>void dataRequest("deletion")} className="btn-glass rounded-full px-5 py-2.5 font-semibold !text-red-700">Request deletion</button>
        </div></section>
      <section className={card}><h2 className="text-xl font-bold text-deep">Location</h2>
        <p className="mt-2 text-ink/75">Travelling? Reconfirm your current location so eligibility stays correct. Location is confirmed during matching and before each plan period.</p>
        <button onClick={()=>setMsg(unavailable)} className="mt-4 btn-primary rounded-full px-5 py-2.5 font-semibold">Reconfirm location</button></section>
    </div>
    {msg && <p role="status" className="mt-5 glass-mint rounded-2xl p-4">{msg}</p>}
  </DashboardShell>;
}
