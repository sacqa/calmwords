import { notFound } from "next/navigation"; import Link from "next/link";
import Header from "@/components/Header"; import Footer from "@/components/Footer"; import JsonLd from "@/components/JsonLd";
import { findPublicCounselor } from "@/lib/site-data";
export const dynamic = "force-dynamic"; import { isRegion, regionConfig } from "@/lib/regions"; import { pageMetadata } from "@/lib/seo";
export async function generateMetadata({params}:{params:Promise<{region:string;slug:string}>}){
  const {region,slug}=await params; if(!isRegion(region)) return {};
  const c=await findPublicCounselor(region, slug); if(!c) return {};
  return pageMetadata(region,`/counselors/${slug}`,`${c.name} — ${c.title}`,c.approach);
}
export default async function Page({params}:{params:Promise<{region:string;slug:string}>}){
  const {region,slug}=await params; if(!isRegion(region)) notFound();
  const c=await findPublicCounselor(region, slug); if(!c) notFound();
  const rc=regionConfig[region];
  return <><Header region={region}/><main id="main" className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
    <JsonLd data={{ "@context":"https://schema.org", "@type":"Person", name:c.name, jobTitle:c.title }} />
    <p className="inline-block rounded-full bg-mint px-3 py-1 text-xs font-bold text-deep">Credential-verified profile</p>
    <h1 className="mt-3 text-[2rem] leading-tight font-extrabold text-deep sm:text-4xl">{c.name}</h1>
    <p className="mt-1 text-lg text-ink/70">{c.title}</p>
    <blockquote className="mt-8 glass-mint rounded-3xl p-5 sm:p-6 text-lg leading-relaxed text-deep">“{c.approach}”</blockquote>
    {c.bio && <p className="mt-6 leading-relaxed text-ink/80">{c.bio}</p>}
    {c.photoUrl && <img src={c.photoUrl} alt={c.name} className="mt-6 h-40 w-40 rounded-[2rem] object-cover" />}
    <section className="mt-8 glass-strong rounded-3xl p-5 sm:p-6">
      <h2 className="text-2xl font-bold text-deep">Verification passport</h2>
      <dl className="mt-4 grid gap-4 sm:grid-cols-2 text-sm">
        <div><dt className="font-bold text-deep">Credentials</dt><dd>{c.credentials}</dd></div>
        {c.license && <div><dt className="font-bold text-deep">License / registration</dt><dd>{c.license}</dd></div>}
        <div><dt className="font-bold text-deep">Verified</dt><dd>{c.verifiedOn}</dd></div>
        <div><dt className="font-bold text-deep">Eligible locations</dt><dd>{c.jurisdictions.join(", ")}</dd></div>
        <div><dt className="font-bold text-deep">Languages</dt><dd>{c.languages.join(", ")}</dd></div>
        <div><dt className="font-bold text-deep">Reply window</dt><dd>{c.replyWindow}</dd></div>
        <div><dt className="font-bold text-deep">Working days</dt><dd>{c.workingDays}</dd></div>
      </dl>
      <div className="mt-5 flex flex-wrap gap-2">{c.specialties.map(s=><span key={s} className="rounded-full bg-mint px-3 py-1 text-xs font-medium text-deep">{s}</span>)}</div>
    </section>
    <Link href={`/${region}/get-started`} className="mt-8 btn-primary rounded-full px-7 py-3.5 font-semibold">Check eligibility &amp; match</Link>
    <p className="mt-3 text-sm text-ink/60">Matching checks your current location in the {rc.country} before any payment.</p>
  </main><Footer region={region}/></>;
}
