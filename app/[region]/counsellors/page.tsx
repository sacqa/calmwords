import { notFound } from "next/navigation"; import Link from "next/link";
import Header from "@/components/Header"; import Footer from "@/components/Footer"; import JsonLd from "@/components/JsonLd";
import { isRegion, regionConfig, type Region } from "@/lib/regions"; import { pageMetadata } from "@/lib/seo";
export function generateStaticParams(){ return [{region:"us"},{region:"uk"}]; }
async function getRegion(params: Promise<{region:string}>): Promise<Region> {
  const { region } = await params; if (!isRegion(region)) notFound(); return region;
}

import { CounselorCard, CounselorWaitlist } from "@/components/Cards";
import { listPublicCounselors } from "@/lib/site-data";
export const dynamic = "force-dynamic";
export async function generateMetadata({params}:{params:Promise<{region:string}>}){
  const region=await getRegion(params); const c=regionConfig[region];
  return pageMetadata(region,"/counselors",`Find a ${c.counselor} in the ${c.country}`,
    `Browse ${c.counselors} by specialty, language, eligible location and reply window.`);
}
export default async function Page({params}:{params:Promise<{region:string}>}){
  const region=await getRegion(params); const c=regionConfig[region];
  const local=await listPublicCounselors(region);
  return <><Header region={region}/><main id="main" className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
    <h1 className="text-[2rem] leading-tight font-extrabold text-deep sm:text-4xl">Find your {c.counselor}</h1>
    <p className="mt-3 max-w-2xl text-ink/75">Every profile carries a verification passport: credentials checked, eligible locations, languages, approach in plain language, and reply window.</p>
    {local.length
      ? <div className="mt-8 grid gap-6 md:grid-cols-3">{local.map(x=><CounselorCard key={x.slug} c={x}/>)}</div>
      : <div className="mt-8"><CounselorWaitlist region={region} /></div>}
    <Link href={`/${region}/get-started`} className="mt-10 btn-primary rounded-full px-7 py-3.5 font-semibold">Answer a few questions instead</Link>
  </main><Footer region={region}/></>;
}
