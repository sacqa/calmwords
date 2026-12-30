"use client"; import { useState } from "react"; import DashboardShell from "@/components/DashboardShell";
export default function Page(){
  const [msg,setMsg]=useState("");
  return <DashboardShell role="counselor" title="Availability & capacity">
    <section className="max-w-xl rounded-3xl border border-deep/10 bg-white p-6 shadow-soft">
      <label className="block font-semibold" htmlFor="days">Working days</label>
      <input id="days" defaultValue="Mon–Fri" className="mt-1 w-full rounded-2xl border border-deep/25 p-3" />
      <label className="mt-4 block font-semibold" htmlFor="cap">Client capacity</label>
      <input id="cap" type="number" defaultValue={20} min={1} max={40} className="mt-1 w-full rounded-2xl border border-deep/25 p-3" />
      <label className="mt-4 block font-semibold" htmlFor="hol">Holiday dates</label>
      <input id="hol" placeholder="e.g. 24 Dec – 2 Jan" className="mt-1 w-full rounded-2xl border border-deep/25 p-3" />
      <button onClick={()=>setMsg("Availability saved (demo). Clients see your reply window, never your private calendar.")}
        className="mt-5 rounded-full bg-primary px-6 py-3 font-semibold text-white">Save</button>
      {msg && <p role="status" className="mt-4 rounded-2xl bg-mint p-3 text-sm">{msg}</p>}
    </section>
  </DashboardShell>;
}
