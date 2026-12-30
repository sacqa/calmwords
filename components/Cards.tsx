import Link from "next/link"; import { BadgeCheck, Clock, Globe2, Languages } from "lucide-react";
import type { Counselor } from "@/lib/data"; import { plans, faqs } from "@/lib/data";
import { formatPrice } from "@/lib/pricing"; import { regionConfig, type Region } from "@/lib/regions";
export function CounselorCard({ c }: { c: Counselor }) {
  return (
    <article className="rounded-3xl border border-deep/10 bg-white p-6 shadow-soft">
      <div className="flex items-start gap-4">
        <div aria-hidden className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-mint font-heading text-lg font-bold text-deep">{c.name.split(" ").map(x=>x[0]).join("")}</div>
        <div><h3 className="font-heading text-lg font-bold text-deep">{c.name}</h3>
        <p className="text-sm text-ink/70">{c.title}</p></div>
      </div>
      <ul className="mt-4 space-y-2 text-sm text-ink/80">
        <li className="flex gap-2"><BadgeCheck size={16} className="mt-0.5 text-primary" aria-hidden />{c.credentials}</li>
        <li className="flex gap-2"><Globe2 size={16} className="mt-0.5 text-primary" aria-hidden />Eligible: {c.jurisdictions.join(", ")}</li>
        <li className="flex gap-2"><Languages size={16} className="mt-0.5 text-primary" aria-hidden />{c.languages.join(", ")}</li>
        <li className="flex gap-2"><Clock size={16} className="mt-0.5 text-primary" aria-hidden />{c.replyWindow}</li>
      </ul>
      <div className="mt-4 flex flex-wrap gap-2">{c.specialties.map(s=><span key={s} className="rounded-full bg-mint px-3 py-1 text-xs font-medium text-deep">{s}</span>)}</div>
      <Link href={`/${c.region}/counselors/${c.slug}`} className="mt-5 inline-block rounded-full border border-primary px-4 py-2 text-sm font-semibold text-primary">View profile</Link>
    </article>
  );
}
export function PricingTable({ region }: { region: Region }) {
  return (
    <div className="grid gap-6 md:grid-cols-3">
      {plans.map((p,i)=>(
        <article key={p.id} className={`rounded-3xl border p-6 shadow-soft ${i===1?"border-primary bg-white ring-2 ring-primary/30":"border-deep/10 bg-white"}`}>
          {i===1 && <p className="mb-2 inline-block rounded-full bg-mint px-3 py-1 text-xs font-bold text-deep">Most chosen</p>}
          <h3 className="font-heading text-xl font-bold text-deep">{p.name}</h3>
          <p className="mt-2 font-heading text-4xl font-extrabold text-deep">{formatPrice(region,p.price[region])}<span className="text-base font-medium text-ink/60">{p.days===7?" / 7 days":" / month"}</span></p>
          <p className="mt-1 text-sm font-medium text-primary">{p.replyRhythm}</p>
          <ul className="mt-4 space-y-2 text-sm text-ink/80">{p.features.map(f=><li key={f}>✓ {f}</li>)}</ul>
          <Link href={`/${region}/get-started?plan=${p.id}`} className="mt-6 block rounded-full bg-primary px-4 py-2.5 text-center font-semibold text-white">Start with {p.name}</Link>
        </article>
      ))}
    </div>
  );
}
export function FaqList() {
  return <div className="space-y-3">{faqs.map(f=>(
    <details key={f.q} className="rounded-2xl border border-deep/10 bg-white p-5">
      <summary className="cursor-pointer font-heading font-bold text-deep">{f.q}</summary>
      <p className="mt-2 text-ink/80">{f.a}</p>
    </details>))}</div>;
}
export function RegionNote({ region }: { region: Region }) {
  const c = regionConfig[region];
  return <p className="rounded-2xl bg-mint p-4 text-sm text-deep">Showing {c.country} pricing in {c.currency}, {c.counselor} eligibility and crisis resources for your region.</p>;
}

export function CounselorWaitlist({ region }: { region: Region }) {
  const c = regionConfig[region];
  return <section className="rounded-3xl bg-mint p-6">
    <h2 className="font-heading text-2xl font-bold text-deep">Verified {c.counselors} are being onboarded</h2>
    <p className="mt-2 text-ink/80">We only list {c.counselors} whose identity, credentials and eligible
    locations have been checked. Onboarding is still in progress, so there is nobody to match you with
    yet — and nobody is charged while that is true. Join the waitlist and we will email you when
    matching opens in the {c.country}.</p>
    <Link href={`/${region}/contact`} className="mt-4 inline-block rounded-full bg-primary px-6 py-3 font-semibold text-white">Join the waitlist</Link>
  </section>;
}
