"use client";
import { useState } from "react"; import { useForm } from "react-hook-form";
export default function ContactForm() {
  const [msg,setMsg]=useState(""); const {register,handleSubmit,reset,formState:{isSubmitting}} =
    useForm<{name:string;email:string;topic:string;message:string}>();
  async function onSubmit(v:object){
    const res=await fetch("/api/contact",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(v)});
    const d=await res.json(); setMsg(res.ok?`Thank you — your message was received (reference ${d.ticketId}). We reply by email.`:(d.error||"Could not send. Please retry."));
    if(res.ok) reset();
  }
  const input="mt-1 w-full rounded-2xl border border-deep/25 p-3";
  return <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 rounded-3xl border border-deep/10 bg-white p-6 shadow-soft">
    <div><label className="font-semibold" htmlFor="cf-name">Name</label><input id="cf-name" className={input} {...register("name",{required:true})} /></div>
    <div><label className="font-semibold" htmlFor="cf-email">Email</label><input id="cf-email" type="email" className={input} {...register("email",{required:true})} /></div>
    <div><label className="font-semibold" htmlFor="cf-topic">Topic</label>
      <select id="cf-topic" className={input} {...register("topic")}>{["General question","Billing","Waitlist","Counselor application","Accessibility","Privacy request"].map(t=><option key={t}>{t}</option>)}</select></div>
    <div><label className="font-semibold" htmlFor="cf-msg">Message</label>
      <textarea id="cf-msg" rows={5} className={input} {...register("message",{required:true})} />
      <p className="mt-1 text-xs text-ink/60">Please do not include crisis details here — this form is not monitored continuously. Use Crisis Support instead.</p></div>
    <button disabled={isSubmitting} className="rounded-full bg-primary px-6 py-3 font-semibold text-white disabled:opacity-50">Send message</button>
    {msg && <p role="status" className="rounded-2xl bg-mint p-3 text-sm">{msg}</p>}
  </form>;
}
