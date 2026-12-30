import { notFound } from "next/navigation"; import Link from "next/link";
import Header from "@/components/Header"; import Footer from "@/components/Footer"; import JsonLd from "@/components/JsonLd";
import { counselors } from "@/lib/data"; import { isRegion, regionConfig } from "@/lib/regions"; import { pageMetadata } from "@/lib/seo";
export function generateStaticParams(){
  return counselors.map(c=>({ region:c.region, slug:c.slug }));
}
export async function generateMetadata({params}:{params:Promise<{region:string;slug:string}>}){
  const {region,slug}=await params; if(!isRegion(region)) return {};
  const c=counselors.find(x=>x.slug===slug && x.region===region); if(!c) return {};
  return pageMetadata(region,`/counselors/${slug}`,`${c.name} — ${c.title} (demo profile)`,c.approach);
}
export default async function Page({params}:{params:Promise<{region:string;slug:string}>}){
  const {region,slug}=await params; if(!isRegion(region)) notFound();
  const c=counselors.find(x=>x.slug===slug && x.region===region); if(!c) notFound();
  const rc=regionConfig[region];
  return <><Header region={region}/><main id="main" className="mx-auto max-w-4xl px-4 py-14">
    <JsonLd data={{ "@context":"https://schema.org", "@type":"Person", name:c.name, jobTitle:c.title }} />
    <p className="inline-block rounded-full bg-peach px-3 py-1 text-xs font-bold text-deep">Demo profile — not a real clinician</p>
    <h1 className="mt-3 text-4xl font-extrabold text-deep">{c.name}</h1>
    <p className="mt-1 text-lg text-ink/70">{c.title}</p>
    <blockquote className="mt-8 rounded-3xl bg-mint p-6 text-lg leading-relaxed text-deep">“{c.approach}”</blockquote>
    <section className="mt-8 rounded-3xl border border-deep/10 bg-white p-6 shadow-soft">
      <h2 className="text-2xl font-bold text-deep">Verification passport</h2>
      <dl className="mt-4 grid gap-4 sm:grid-cols-2 text-sm">
        <div><dt className="font-bold text-deep">Credentials</dt><dd>{c.credentials}</dd></div>
        <div><dt className="font-bold text-deep">Verified</dt><dd>{c.verifiedOn}</dd></div>
        <div><dt className="font-bold text-deep">Eligible locations</dt><dd>{c.jurisdictions.join(", ")}</dd></div>
        <div><dt className="font-bold text-deep">Languages</dt><dd>{c.languages.join(", ")}</dd></div>
        <div><dt className="font-bold text-deep">Reply window</dt><dd>{c.replyWindow}</dd></div>
        <div><dt className="font-bold text-deep">Working days</dt><dd>{c.workingDays}</dd></div>
      </dl>
      <div className="mt-5 flex flex-wrap gap-2">{c.specialties.map(s=><span key={s} className="rounded-full bg-mint px-3 py-1 text-xs font-medium text-deep">{s}</span>)}</div>
    </section>
    <Link href={`/${region}/get-started`} className="mt-8 inline-block rounded-full bg-primary px-7 py-3.5 font-semibold text-white">Check eligibility &amp; match</Link>
    <p className="mt-3 text-sm text-ink/60">Matching checks your current location in the {rc.country} before any payment.</p>
  </main><Footer region={region}/></>;
}
