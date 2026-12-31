"use client";
import { useEffect, useMemo, useState } from "react"; import Link from "next/link";
import { concerns } from "@/lib/data"; import type { SitePlan, SiteCounselor } from "@/lib/site-data"; import { regionConfig, type Region } from "@/lib/regions";
import type { MatchResult } from "@/lib/matching"; import { formatPrice } from "@/lib/pricing";
import { CounselorCard } from "./Cards";
const steps = ["Age","Location","Language","Concerns","Preferences","Budget","Consent"];
export default function MatchingForm({ region, plans }: { region: Region; plans: SitePlan[] }) {
  const c = regionConfig[region];
  const [step, setStep] = useState(0); const [result, setResult] = useState<MatchResult | null>(null);
  const [age, setAge] = useState<boolean | null>(null); const [jurisdiction, setJurisdiction] = useState(c.jurisdictions[0]);
  const [language, setLanguage] = useState("English"); const [picked, setPicked] = useState<string[]>([]);
  const [gender, setGender] = useState<"female"|"male"|"nonbinary"|"no-preference">("no-preference");
  const [comm, setComm] = useState("Longer, thoughtful replies"); const [schedule, setSchedule] = useState("Weekdays");
  const [budget, setBudget] = useState(plans.find(p=>p.featured)?.slug || plans[0]?.slug || "standard"); const [consent, setConsent] = useState(false);
  const [plan, setPlan] = useState(plans.find(p=>p.featured)?.slug || plans[0]?.slug || "standard"); const [chosen, setChosen] = useState<string>("");
  const [checkoutMsg, setCheckoutMsg] = useState(""); const [paying, setPaying] = useState(false);
  const [methods, setMethods] = useState<{ paypal: boolean; bankTransfer: boolean } | null>(null);
  const [method, setMethod] = useState<"paypal" | "bank_transfer">("paypal");
  const [bankOrder, setBankOrder] = useState<null | { order: Record<string, string>; bank: Record<string, string> }>(null);
  useEffect(() => {
    fetch("/api/checkout/methods").then(r => r.json()).then(d => {
      const m = { paypal: d.paypal === true, bankTransfer: d.bankTransfer === true };
      setMethods(m);
      setMethod(m.paypal ? "paypal" : "bank_transfer");
    }).catch(() => setMethods({ paypal: false, bankTransfer: false }));
  }, []);
  const progress = useMemo(()=>Math.round(((step+1)/steps.length)*100),[step]);
  const toggle = (x:string)=>setPicked(p=>p.includes(x)?p.filter(y=>y!==x):[...p,x].slice(0,5));
  async function submit() {
    const payload = { ageConfirmed: age === true, region, jurisdiction, language, concerns: picked, genderPreference: gender,
      communicationPreference: comm, responseSchedule: schedule, budget, consent };
    try {
      const res = await fetch("/api/matching", { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify(payload) });
      const data = await res.json();
      setResult({ status: data.status, matches: (data.matches || []).map((m: { counselor: SiteCounselor; reasons: string[] }) =>
        ({ counselor: m.counselor, score: 0, reasons: m.reasons })) } as MatchResult);
    } catch { setResult({ status: "waitlist", matches: [] }); }
  }
  async function checkout() {
    setPaying(true); setCheckoutMsg("");
    try {
      if (method === "bank_transfer") {
        const res = await fetch("/api/checkout/bank-transfer", { method:"POST", headers:{"Content-Type":"application/json"},
          body: JSON.stringify({ region, planId: plan, counselorSlug: chosen }) });
        const data = await res.json().catch(()=>({}));
        if (res.ok && data.order) { setBankOrder(data); return; }
        setCheckoutMsg(data.error || "Bank-transfer checkout could not start. No order was created.");
        return;
      }
      const res = await fetch("/api/paypal/create-order", { method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({ region, planId: plan, counselorSlug: chosen }) });
      const data = await res.json().catch(()=>({}));
      if (res.ok && data.approveUrl) { window.location.href = data.approveUrl; return; }
      setCheckoutMsg(data.error || "PayPal checkout could not start. No payment was taken.");
    } catch { setCheckoutMsg("Checkout could not start. No payment was taken."); }
    finally { setPaying(false); }
  }
  if (result) return (
    <div className="space-y-6">
      {result.status === "under-18" && <div className="glass-peach rounded-3xl p-5 sm:p-6"><h2 className="font-heading text-2xl font-bold text-deep">CalmWords is for adults 18+</h2>
        <p className="mt-2">We cannot match you today. If you need support now, please use the crisis resources in the footer or talk to a trusted adult.</p></div>}
      {result.status === "waitlist" && <div className="glass-mint rounded-3xl p-5 sm:p-6"><h2 className="font-heading text-2xl font-bold text-deep">No eligible {c.counselor} available yet</h2>
        <p className="mt-2">We would rather wait than match you with someone who cannot legally or safely work with you in {jurisdiction}. Join the waitlist and you will not be charged.</p>
        <Link href={`/${region}/counselors`} className="mt-4 inline-block btn-primary rounded-full px-5 py-2.5 font-semibold">Join the waitlist</Link></div>}
      {result.status === "matched" && <>
        <h2 className="font-heading text-3xl font-bold text-deep">Your matches</h2>
        <p className="text-ink/70">Eligibility was checked first, then expertise and availability. Every counselor shown here is credential-verified.</p>
        <div className="grid gap-6 lg:grid-cols-3">{result.matches.map(m=>(
          <div key={m.counselor.slug} className={chosen===m.counselor.slug?"ring-2 ring-primary rounded-3xl":""}>
            <CounselorCard c={m.counselor} />
            <div className="glass-mint rounded-b-[2rem] p-4 text-sm"><p className="font-bold text-deep">Why this match</p>
              <ul className="mt-1 list-disc pl-5">{m.reasons.map(r=><li key={r}>{r}</li>)}</ul>
              <button onClick={()=>setChosen(m.counselor.slug)} className="mt-3 btn-deep rounded-full px-4 py-2 font-semibold">Choose {m.counselor.name}</button>
            </div>
          </div>))}</div>
        <div className="glass-strong rounded-3xl p-5 sm:p-6">
          <h3 className="font-heading text-xl font-bold text-deep">Choose a plan</h3>
          <div className="mt-4 grid gap-3 md:grid-cols-3">{plans.map(p=>(
            <label key={p.id} className={`glass cursor-pointer rounded-3xl p-4 transition ${plan===p.slug?"ring-2 ring-primary/60":""}`}>
              <input type="radio" name="plan" className="mr-2" checked={plan===p.slug} onChange={()=>setPlan(p.slug)} />
              <strong>{p.name}</strong> — {formatPrice(region,p.price)} / {p.periodLabel}
              <span className="block text-sm text-ink/70">{p.replyRhythm}</span>
            </label>))}</div>
          <h4 className="mt-6 font-heading text-lg font-bold text-deep">How would you like to pay?</h4>
          {methods === null ? <p className="mt-2 text-sm text-ink/70">Loading payment methods…</p>
            : !methods.paypal && !methods.bankTransfer ? (
              <p role="alert" className="mt-3 glass-peach rounded-2xl p-3 text-sm text-deep">
                Payments are not available yet — no payment method is connected, so nobody can be charged.
                Please check back shortly or join the waitlist.</p>
            ) : (
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {methods.paypal && (
                  <label className={`glass cursor-pointer rounded-3xl p-4 transition ${method==="paypal"?"ring-2 ring-primary/60":""}`}>
                    <input type="radio" name="paymethod" className="mr-2" checked={method==="paypal"} onChange={()=>setMethod("paypal")} />
                    <strong>PayPal</strong>
                    <span className="block text-sm text-ink/70">Pay now and start as soon as payment confirms.</span>
                  </label>)}
                {methods.bankTransfer && (
                  <label className={`glass cursor-pointer rounded-3xl p-4 transition ${method==="bank_transfer"?"ring-2 ring-primary/60":""}`}>
                    <input type="radio" name="paymethod" className="mr-2" checked={method==="bank_transfer"} onChange={()=>setMethod("bank_transfer")} />
                    <strong>Bank transfer</strong>
                    <span className="block text-sm text-ink/70">We show you the bank details and a payment reference. Your plan starts once we confirm the transfer arrived.</span>
                  </label>)}
              </div>)}
          {bankOrder ? (
            <div className="mt-5 glass-mint rounded-3xl p-5 text-deep">
              <h4 className="font-heading text-lg font-bold">Bank transfer details</h4>
              <p className="mt-1 text-sm">Order created — status <strong>pending payment</strong>. Please transfer
                exactly <strong>{bankOrder.order.currency} {bankOrder.order.amount}</strong> and quote reference{" "}
                <strong className="font-mono">{bankOrder.order.reference}</strong>
                {bankOrder.order.expiresAt ? <> by {new Date(bankOrder.order.expiresAt).toLocaleDateString("en-GB")}</> : null}.
                Your plan starts once we confirm the money arrived.</p>
              <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                {[["Bank", bankOrder.bank.bankName], ["Account title", bankOrder.bank.accountTitle],
                  ["IBAN", bankOrder.bank.iban], ["Account number", bankOrder.bank.accountNumber],
                  ["SWIFT / BIC", bankOrder.bank.swift], ["Routing / sort code", bankOrder.bank.routingCode],
                  ["Currency note", bankOrder.bank.currencyNote]].filter(([, v]) => v).map(([k, v]) => (
                  <div key={k}><dt className="font-semibold">{k}</dt><dd className="break-all">{v}</dd></div>))}
              </dl>
              {bankOrder.bank.instructions && <p className="mt-3 text-sm">{bankOrder.bank.instructions}</p>}
              <p className="mt-3 text-sm">This order also appears in your{" "}
                <Link href="/dashboard/billing" className="font-semibold underline">billing dashboard</Link>,
                where you can add your transfer receipt reference.</p>
            </div>
          ) : (
            <button disabled={!chosen || paying || !methods || (!methods.paypal && !methods.bankTransfer)}
              onClick={checkout} className="mt-5 btn-primary rounded-full px-6 py-3 font-semibold disabled:opacity-40">
              {!chosen ? `Choose a ${c.counselor} first`
                : paying ? "Please wait…"
                : method === "bank_transfer" ? "Continue with bank transfer" : "Pay with PayPal"}</button>
          )}
          {checkoutMsg && <p role="alert" className="mt-3 glass-peach rounded-2xl p-3 text-sm">{checkoutMsg}
            {checkoutMsg.includes("sign in") && <> <Link href="/auth/login" className="font-semibold underline">Sign in</Link></>}</p>}
          <p className="mt-3 text-xs text-ink/60">PayPal: you are redirected to PayPal to approve, then returned here.
            Bank transfer: your plan activates after we confirm receipt. No health, intake or message
            information is sent to any payment provider — only the plan and region.</p>
        </div>
      </>}
      <button onClick={()=>{setResult(null);setStep(0);}} className="font-semibold text-primary underline">Start again</button>
    </div>
  );
  const canNext = [age!==null, Boolean(jurisdiction), Boolean(language), picked.length>0, true, true, consent][step];
  return (
    <div className="glass-strong glass-stack rise rounded-[2rem] p-5 sm:p-8">
      <div aria-label={`Step ${step+1} of ${steps.length}: ${steps[step]}`}>
        <div className="flex justify-between text-sm font-semibold text-deep"><span>Step {step+1} of {steps.length} · {steps[step]}</span><span>{progress}%</span></div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-deep/10"><div className="h-2 rounded-full bg-gradient-to-r from-primary to-[#3E9B7E] transition-all duration-500" style={{width:`${progress}%`}} /></div>
      </div>
      <div className="mt-6 min-h-56">
      {step===0 && <fieldset><legend className="font-heading text-2xl font-bold text-deep">Are you 18 or older?</legend>
        <div className="mt-4 flex gap-3">{[["Yes, I am 18+",true],["No, I am under 18",false]].map(([label,v])=>(
          <button key={label as string} onClick={()=>setAge(v as boolean)} aria-pressed={age===v} className={`rounded-full px-5 py-2.5 font-semibold transition ${age===v?"btn-primary":"btn-glass"}`}>{label as string}</button>))}</div></fieldset>}
      {step===1 && <div><label htmlFor="jur" className="font-heading text-2xl font-bold text-deep">Where are you currently located?</label>
        <p className="mt-1 text-sm text-ink/70">Counselor eligibility depends on your current location, including when you travel.</p>
        <select id="jur" value={jurisdiction} onChange={e=>setJurisdiction(e.target.value)} className="mt-4 w-full glass-input rounded-2xl px-4 py-3">
          {c.jurisdictions.map(j=><option key={j}>{j}</option>)}</select></div>}
      {step===2 && <div><label htmlFor="lang" className="font-heading text-2xl font-bold text-deep">Preferred language</label>
        <select id="lang" value={language} onChange={e=>setLanguage(e.target.value)} className="mt-4 w-full glass-input rounded-2xl px-4 py-3">
          {["English","Spanish","French","Hindi","Punjabi"].map(l=><option key={l}>{l}</option>)}</select></div>}
      {step===3 && <fieldset><legend className="font-heading text-2xl font-bold text-deep">What is on your mind?</legend>
        <p className="mt-1 text-sm text-ink/70">Choose up to five. This is not a diagnosis, and answers are never sent to advertising platforms.</p>
        <div className="mt-4 flex flex-wrap gap-2">{concerns.map(x=>(
          <button key={x} onClick={()=>toggle(x)} aria-pressed={picked.includes(x)} className={`rounded-full px-4 py-2 text-sm font-medium transition ${picked.includes(x)?"btn-primary":"chip-glass"}`}>{x}</button>))}</div></fieldset>}
      {step===4 && <div className="space-y-5">
        <div><label htmlFor="gender" className="font-heading text-xl font-bold text-deep">Counselor preference (optional)</label>
          <select id="gender" value={gender} onChange={e=>setGender(e.target.value as typeof gender)} className="mt-2 w-full glass-input rounded-2xl px-4 py-3">
            <option value="no-preference">No preference</option><option value="female">Female</option><option value="male">Male</option><option value="nonbinary">Nonbinary</option></select></div>
        <div><label htmlFor="comm" className="font-heading text-xl font-bold text-deep">How do you like to communicate?</label>
          <select id="comm" value={comm} onChange={e=>setComm(e.target.value)} className="mt-2 w-full glass-input rounded-2xl px-4 py-3">
            {["Longer, thoughtful replies","Shorter, more frequent check-ins","Practical steps and exercises","Mostly space to write"].map(x=><option key={x}>{x}</option>)}</select></div>
        <div><label htmlFor="sched" className="font-heading text-xl font-bold text-deep">Preferred response schedule</label>
          <select id="sched" value={schedule} onChange={e=>setSchedule(e.target.value)} className="mt-2 w-full glass-input rounded-2xl px-4 py-3">
            {["Weekdays","Evenings","Weekends","No preference"].map(x=><option key={x}>{x}</option>)}</select></div></div>}
      {step===5 && <fieldset><legend className="font-heading text-2xl font-bold text-deep">What budget feels sustainable?</legend>
        <div className="mt-4 space-y-3">{plans.map(p=>(
          <label key={p.id} className={`glass block cursor-pointer rounded-3xl p-4 transition ${budget===p.slug?"ring-2 ring-primary/60":""}`}>
            <input type="radio" name="budget" className="mr-2" checked={budget===p.slug} onChange={()=>setBudget(p.slug)} />
            <strong>{p.name}</strong> — {formatPrice(region,p.price)} / {p.periodLabel}</label>))}</div></fieldset>}
      {step===6 && <div><h2 className="font-heading text-2xl font-bold text-deep">Before we match you</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-ink/80">
          <li>You can write any time; replies arrive in your {c.counselor}&rsquo;s published working hours.</li>
          <li>CalmWords is not an emergency service and messages are not continuously monitored.</li>
          <li>Confidentiality has legal and safety limits, explained before you start.</li>
        </ul>
        <label className="mt-5 flex cursor-pointer gap-3 glass-mint rounded-3xl p-4"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)} className="mt-1" />
          <span>I understand and consent to being matched based on these answers.</span></label></div>}
      </div>
      <div className="mt-6 flex justify-between">
        <button disabled={step===0} onClick={()=>setStep(s=>s-1)} className="btn-glass rounded-full px-5 py-2.5 font-semibold disabled:opacity-40">Back</button>
        {step < steps.length-1
          ? <button disabled={!canNext} onClick={()=>setStep(s=>s+1)} className="btn-primary rounded-full px-6 py-2.5 font-semibold disabled:opacity-40">Continue</button>
          : <button disabled={!canNext} onClick={submit} className="btn-primary rounded-full px-6 py-2.5 font-semibold disabled:opacity-40">See my matches</button>}
      </div>
    </div>
  );
}
