"use client"; import { useState } from "react"; import DashboardShell from "@/components/DashboardShell";
import { getSupabase } from "@/lib/supabase";
export default function Page(){
  const [msg,setMsg]=useState(""); const [capacity,setCapacity]=useState(20);
  async function save(){
    const sb=getSupabase();
    if(!sb){ setMsg("Saving is unavailable until your counselor account is connected to the database. Nothing was saved."); return; }
    const { data } = await sb.auth.getSession();
    const user=data.session?.user;
    if(!user){ setMsg("Please sign in again to save availability."); return; }
    const { data: rows } = await sb.from("counselors").select("id").eq("profile_id", user.id).limit(1);
    const counselorId=rows?.[0]?.id as string | undefined;
    if(!counselorId){ setMsg("No counselor profile is linked to your account yet, so there is nothing to save against. Complete onboarding first."); return; }
    const { error } = await sb.from("counselors").update({ capacity }).eq("id", counselorId);
    setMsg(error ? "Availability could not be saved. Please retry."
      : "Capacity saved. Clients see your reply window, never your private calendar.");
  }
  return <DashboardShell role="counselor" title="Availability & capacity">
    <section className="max-w-xl rounded-3xl border border-deep/10 bg-white p-6 shadow-soft">
      <label className="block font-semibold" htmlFor="cap">Client capacity</label>
      <input id="cap" type="number" value={capacity} min={1} max={40}
        onChange={e=>setCapacity(Number(e.target.value))}
        className="mt-1 w-full rounded-2xl border border-deep/25 p-3" />
      <p className="mt-3 text-sm text-ink/65">Working days, reply windows and holidays are set during
      onboarding verification and shown on your public profile once approved.</p>
      <button onClick={()=>void save()}
        className="mt-5 rounded-full bg-primary px-6 py-3 font-semibold text-white">Save</button>
      {msg && <p role="status" className="mt-4 rounded-2xl bg-mint p-3 text-sm">{msg}</p>}
    </section>
  </DashboardShell>;
}
