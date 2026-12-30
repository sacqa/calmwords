"use client";
import { useMemo, useState } from "react"; import Link from "next/link";
import { concerns, plans } from "@/lib/data"; import { regionConfig, type Region } from "@/lib/regions";
import { matchCounselors, type MatchResult } from "@/lib/matching"; import { formatPrice } from "@/lib/pricing";
import { CounselorCard } from "./Cards";
const steps = ["Age","Location","Language","Concerns","Preferences","Budget","Consent"];
export default function MatchingForm({ region }: { region: Region }) {
  const c = regionConfig[region];
  const [step, setStep] = useState(0); const [result, setResult] = useState<MatchResult | null>(null);
  const [age, setAge] = useState<boolean | null>(null); const [jurisdiction, setJurisdiction] = useState(c.jurisdictions[0]);
  const [language, setLanguage] = useState("English"); const [picked, setPicked] = useState<string[]>([]);
  const [gender, setGender] = useState<"female"|"male"|"nonbinary"|"no-preference">("no-preference");
  const [comm, setComm] = useState("Longer, thoughtful replies"); const [schedule, setSchedule] = useState("Weekdays");
  const [budget, setBudget] = useState("standard"); const [consent, setConsent] = useState(false);
  const [plan, setPlan] = useState("standard"); const [chosen, setChosen] = useState<string>("");
  const [checkoutMsg, setCheckoutMsg] = useState(""); const [paying, setPaying] = useState(false);
  const progress = useMemo(()=>Math.round(((step+1)/steps.length)*100),[step]);
  const toggle = (x:string)=>setPicked(p=>p.includes(x)?p.filter(y=>y!==x):[...p,x].slice(0,5));
  async function submit() {
    const payload = { ageConfirmed: age === true, region, jurisdiction, language, concerns: picked, genderPreference: gender,
      communicationPreference: comm, responseSchedule: schedule, budget, consent };
    try {
      const res = await fetch("/api/matching", { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify(payload) });
      const data = await res.json();
      // Re-run locally to get full counselor objects (API returns slugs/reasons only).
      setResult(matchCounselors(payload)); void data;
    } catch { setResult(matchCounselors(payload)); }
  }
  async function checkout() {
    setPaying(true); setCheckoutMsg("");
    try {
      const res = await fetch("/api/paypal/create-order", { method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({ region, planId: plan, counselorSlug: chosen }) });
      const data = await res.json().catch(()=>({}));
      if (res.ok && data.approveUrl) { window.location.href = data.approveUrl; return; }
      setCheckoutMsg(data.error || "PayPal checkout could not start. No payment was taken.");
    } catch { setCheckoutMsg("PayPal checkout could not start. No payment was taken."); }
    finally { setPaying(false); }
  }
  if (result) return (
    <div className="space-y-6">
      {result.status === "under-18" && <div className="rounded-3xl bg-peach/60 p-6"><h2 className="font-heading text-2xl font-bold text-deep">CalmWords is for adults 18+</h2>
        <p className="mt-2">We cannot match you today. If you need support now, please use the crisis resources in the footer or talk to a trusted adult.</p></div>}
      {result.status === "waitlist" && <div className="rounded-3xl bg-mint p-6"><h2 className="font-heading text-2xl font-bold text-deep">No eligible {c.counselor} available yet</h2>
        <p className="mt-2">We would rather wait than match you with someone who cannot legally or safely work with you in {jurisdiction}. Join the waitlist and you will not be charged.</p>
        <Link href={`/${region}/contact`} className="mt-4 inline-block rounded-full bg-primary px-5 py-2.5 font-semibold text-white">Join the waitlist</Link></div>}
      {result.status === "matched" && <>
        <h2 className="font-heading text-3xl font-bold text-deep">Your matches</h2>
        <p className="text-ink/70">Eligibility was checked first, then expertise and availability. Demo profiles — real credentials are verified before launch.</p>
        <div className="grid gap-6 lg:grid-cols-3">{result.matches.map(m=>(
          <div key={m.counselor.slug} className={chosen===m.counselor.slug?"ring-2 ring-primary rounded-3xl":""}>
            <CounselorCard c={m.counselor} />
            <div className="rounded-b-3xl bg-mint p-4 text-sm"><p className="font-bold text-deep">Why this match</p>
              <ul className="mt-1 list-disc pl-5">{m.reasons.map(r=><li key={r}>{r}</li>)}</ul>
              <button onClick={()=>setChosen(m.counselor.slug)} className="mt-3 rounded-full bg-deep px-4 py-2 font-semibold text-white">Choose {m.counselor.name}</button>
            </div>
          </div>))}</div>
        <div className="rounded-3xl border border-deep/10 bg-white p-6 shadow-soft">
          <h3 className="font-heading text-xl font-bold text-deep">Choose a plan</h3>
          <div className="mt-4 grid gap-3 md:grid-cols-3">{plans.map(p=>(
            <label key={p.id} className={`cursor-pointer rounded-2xl border p-4 ${plan===p.id?"border-primary bg-mint":"border-deep/15"}`}>
              <input type="radio" name="plan" className="mr-2" checked={plan===p.id} onChange={()=>setPlan(p.id)} />
              <strong>{p.name}</strong> — {formatPrice(region,p.price[region])}{p.days===7?" / 7 days":" / month"}
              <span className="block text-sm text-ink/70">{p.replyRhythm}</span>
            </label>))}</div>
          <button disabled={!chosen || paying} onClick={checkout} className="mt-5 rounded-full bg-primary px-6 py-3 font-semibold text-white disabled:opacity-40">
            {!chosen ? `Choose a ${c.counselor} first` : paying ? "Opening PayPal…" : "Pay with PayPal"}</button>
          {checkoutMsg && <p role="alert" className="mt-3 rounded-2xl bg-peach/60 p-3 text-sm">{checkoutMsg}</p>}
          <p className="mt-3 text-xs text-ink/60">Secure payment through PayPal. You will be redirected to PayPal to approve the payment, then returned here. No health, intake or message information is sent to PayPal — only the plan and region.</p>
        </div>
      </>}
      <button onClick={()=>{setResult(null);setStep(0);}} className="font-semibold text-primary underline">Start again</button>
    </div>
  );
  const canNext = [age!==null, Boolean(jurisdiction), Boolean(language), picked.length>0, true, true, consent][step];
  return (
    <div className="rounded-3xl border border-deep/10 bg-white p-6 shadow-soft md:p-8">
      <div aria-label={`Step ${step+1} of ${steps.length}: ${steps[step]}`}>
        <div className="flex justify-between text-sm font-semibold text-deep"><span>Step {step+1} of {steps.length} · {steps[step]}</span><span>{progress}%</span></div>
        <div className="mt-2 h-2 rounded-full bg-mint"><div className="h-2 rounded-full bg-primary transition-all" style={{width:`${progress}%`}} /></div>
      </div>
      <div className="mt-6 min-h-56">
      {step===0 && <fieldset><legend className="font-heading text-2xl font-bold text-deep">Are you 18 or older?</legend>
        <div className="mt-4 flex gap-3">{[["Yes, I am 18+",true],["No, I am under 18",false]].map(([label,v])=>(
          <button key={label as string} onClick={()=>setAge(v as boolean)} aria-pressed={age===v} className={`rounded-full border px-5 py-2.5 font-semibold ${age===v?"bg-primary text-white":"border-deep/25"}`}>{label as string}</button>))}</div></fieldset>}
      {step===1 && <div><label htmlFor="jur" className="font-heading text-2xl font-bold text-deep">Where are you currently located?</label>
        <p className="mt-1 text-sm text-ink/70">Counselor eligibility depends on your current location, including when you travel.</p>
        <select id="jur" value={jurisdiction} onChange={e=>setJurisdiction(e.target.value)} className="mt-4 w-full rounded-2xl border border-deep/25 p-3">
          {c.jurisdictions.map(j=><option key={j}>{j}</option>)}</select></div>}
      {step===2 && <div><label htmlFor="lang" className="font-heading text-2xl font-bold text-deep">Preferred language</label>
        <select id="lang" value={language} onChange={e=>setLanguage(e.target.value)} className="mt-4 w-full rounded-2xl border border-deep/25 p-3">
          {["English","Spanish","French","Hindi","Punjabi"].map(l=><option key={l}>{l}</option>)}</select></div>}
      {step===3 && <fieldset><legend className="font-heading text-2xl font-bold text-deep">What is on your mind?</legend>
        <p className="mt-1 text-sm text-ink/70">Choose up to five. This is not a diagnosis, and answers are never sent to advertising platforms.</p>
        <div className="mt-4 flex flex-wrap gap-2">{concerns.map(x=>(
          <button key={x} onClick={()=>toggle(x)} aria-pressed={picked.includes(x)} className={`rounded-full border px-4 py-2 text-sm font-medium ${picked.includes(x)?"bg-primary text-white":"border-deep/25"}`}>{x}</button>))}</div></fieldset>}
      {step===4 && <div className="space-y-5">
        <div><label htmlFor="gender" className="font-heading text-xl font-bold text-deep">Counselor preference (optional)</label>
          <select id="gender" value={gender} onChange={e=>setGender(e.target.value as typeof gender)} className="mt-2 w-full rounded-2xl border border-deep/25 p-3">
            <option value="no-preference">No preference</option><option value="female">Female</option><option value="male">Male</option><option value="nonbinary">Nonbinary</option></select></div>
        <div><label htmlFor="comm" className="font-heading text-xl font-bold text-deep">How do you like to communicate?</label>
          <select id="comm" value={comm} onChange={e=>setComm(e.target.value)} className="mt-2 w-full rounded-2xl border border-deep/25 p-3">
            {["Longer, thoughtful replies","Shorter, more frequent check-ins","Practical steps and exercises","Mostly space to write"].map(x=><option key={x}>{x}</option>)}</select></div>
        <div><label htmlFor="sched" className="font-heading text-xl font-bold text-deep">Preferred response schedule</label>
          <select id="sched" value={schedule} onChange={e=>setSchedule(e.target.value)} className="mt-2 w-full rounded-2xl border border-deep/25 p-3">
            {["Weekdays","Evenings","Weekends","No preference"].map(x=><option key={x}>{x}</option>)}</select></div></div>}
      {step===5 && <fieldset><legend className="font-heading text-2xl font-bold text-deep">What budget feels sustainable?</legend>
        <div className="mt-4 space-y-3">{plans.map(p=>(
          <label key={p.id} className={`block cursor-pointer rounded-2xl border p-4 ${budget===p.id?"border-primary bg-mint":"border-deep/15"}`}>
            <input type="radio" name="budget" className="mr-2" checked={budget===p.id} onChange={()=>setBudget(p.id)} />
            <strong>{p.name}</strong> — {formatPrice(region,p.price[region])}{p.days===7?" for 7 days":" per month"}</label>))}</div></fieldset>}
      {step===6 && <div><h2 className="font-heading text-2xl font-bold text-deep">Before we match you</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-ink/80">
          <li>You can write any time; replies arrive in your {c.counselor}&rsquo;s published working hours.</li>
          <li>CalmWords is not an emergency service and messages are not continuously monitored.</li>
          <li>Confidentiality has legal and safety limits, explained before you start.</li>
        </ul>
        <label className="mt-5 flex gap-3 rounded-2xl bg-mint p-4"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)} className="mt-1" />
          <span>I understand and consent to being matched based on these answers.</span></label></div>}
      </div>
      <div className="mt-6 flex justify-between">
        <button disabled={step===0} onClick={()=>setStep(s=>s-1)} className="rounded-full border border-deep/25 px-5 py-2.5 font-semibold disabled:opacity-40">Back</button>
        {step < steps.length-1
          ? <button disabled={!canNext} onClick={()=>setStep(s=>s+1)} className="rounded-full bg-primary px-6 py-2.5 font-semibold text-white disabled:opacity-40">Continue</button>
          : <button disabled={!canNext} onClick={submit} className="rounded-full bg-primary px-6 py-2.5 font-semibold text-white disabled:opacity-40">See my matches</button>}
      </div>
    </div>
  );
}
