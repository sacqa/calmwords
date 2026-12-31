import Link from "next/link"; import { BadgeCheck, Clock, Globe2, Languages } from "lucide-react";
import type { SitePlan, SiteFaq } from "@/lib/site-data"; import type { Counselor } from "@/lib/data";
import WaitlistForm from "./WaitlistForm";
import { formatPrice } from "@/lib/pricing"; import { regionConfig, type Region } from "@/lib/regions";
export function CounselorCard({ c }: { c: Counselor & { photoUrl?: string } }) {
  return (
    <article className="glass-strong glass-hover rounded-[2rem] p-5 sm:p-6">
      <div className="flex items-start gap-4">
        {c.photoUrl
          ? <img src={c.photoUrl} alt="" className="h-14 w-14 shrink-0 rounded-full object-cover" />
          : <div aria-hidden className="grid h-14 w-14 shrink-0 place-items-center glass-mint rounded-full font-heading text-lg font-bold text-deep">{c.name.split(" ").map(x=>x[0]).join("")}</div>}
        <div><h3 className="font-heading text-lg font-bold text-deep">{c.name}</h3>
        <p className="text-sm text-ink/70">{c.title}</p></div>
      </div>
      <ul className="mt-4 space-y-2 text-sm text-ink/80">
        <li className="flex gap-2"><BadgeCheck size={16} className="mt-0.5 text-primary" aria-hidden />{c.credentials}</li>
        <li className="flex gap-2"><Globe2 size={16} className="mt-0.5 text-primary" aria-hidden />Eligible: {c.jurisdictions.join(", ")}</li>
        <li className="flex gap-2"><Languages size={16} className="mt-0.5 text-primary" aria-hidden />{c.languages.join(", ")}</li>
        <li className="flex gap-2"><Clock size={16} className="mt-0.5 text-primary" aria-hidden />{c.replyWindow}</li>
      </ul>
      <div className="mt-4 flex flex-wrap gap-2">{c.specialties.map(s=><span key={s} className="chip-glass rounded-full px-3 py-1 text-xs font-medium text-deep !min-h-0">{s}</span>)}</div>
      <Link href={`/${c.region}/counselors/${c.slug}`} className="mt-5 inline-block btn-glass rounded-full px-4 py-2 text-sm font-semibold !text-primary">View profile</Link>
    </article>
  );
}
export function PricingTable({ region, plans }: { region: Region; plans: SitePlan[] }) {
  if (!plans.length) return <p className="glass-mint rounded-3xl p-6 text-deep">Plans are being updated — please check back shortly. Nobody is charged while pricing is unavailable.</p>;
  return (
    <div className="grid gap-6 md:grid-cols-3">
      {plans.map((p)=>(
        <article key={p.id} className={`glass-hover rounded-[2rem] p-6 ${p.featured?"glass-strong ring-2 ring-primary/40 lg:-translate-y-2 lg:hover:-translate-y-3":"glass"}`}>
          {p.featured && <p className="mb-2 inline-block glass-mint rounded-full px-3 py-1 text-xs font-bold text-deep">Most chosen</p>}
          <h3 className="font-heading text-xl font-bold text-deep">{p.name}</h3>
          <p className="mt-2 font-heading text-[2rem] leading-tight font-extrabold text-deep sm:text-4xl">{formatPrice(region,p.price)}<span className="text-base font-medium text-ink/60"> / {p.periodLabel}</span></p>
          <p className="mt-1 text-sm font-medium text-primary">{p.replyRhythm}</p>
          <ul className="mt-4 space-y-2 text-sm text-ink/80">{p.features.map(f=><li key={f}>✓ {f}</li>)}</ul>
          <Link href={`/${region}/get-started?plan=${p.slug}`} className="btn-primary mt-6 flex w-full rounded-full px-4 py-2.5 font-semibold">Start with {p.name}</Link>
        </article>
      ))}
    </div>
  );
}
export function FaqList({ faqs }: { faqs: SiteFaq[] }) {
  return <div className="space-y-3">{faqs.map(f=>(
    <details key={f.id} className="glass glass-hover rounded-3xl px-5 py-2">
      <summary className="cursor-pointer font-heading font-bold text-deep">{f.question}</summary>
      <p className="mt-2 text-ink/80">{f.answer}</p>
    </details>))}</div>;
}
export function RegionNote({ region }: { region: Region }) {
  const c = regionConfig[region];
  return <p className="glass-mint rounded-2xl p-4 text-sm text-deep">Showing {c.country} pricing in {c.currency}, {c.counselor} eligibility and crisis resources for your region.</p>;
}

export function CounselorWaitlist({ region }: { region: Region }) {
  const c = regionConfig[region];
  return <section className="glass-mint glass-stack rounded-[2rem] p-6 sm:p-8">
    <h2 className="font-heading text-2xl font-bold text-deep">Verified {c.counselors} are being onboarded</h2>
    <p className="mt-2 text-ink/80">We only list {c.counselors} whose identity, credentials and eligible
    locations have been checked. Onboarding is still in progress, so there is nobody to match you with
    yet — and nobody is charged while that is true. Join the waitlist and we will email you when
    matching opens in the {c.country}.</p>
    <WaitlistForm region={region} />
  </section>;
}
