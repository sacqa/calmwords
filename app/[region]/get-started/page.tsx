import { notFound } from "next/navigation"; import Link from "next/link";
import Header from "@/components/Header"; import Footer from "@/components/Footer"; import JsonLd from "@/components/JsonLd";
import { isRegion, regionConfig, type Region } from "@/lib/regions"; import { pageMetadata } from "@/lib/seo";
export function generateStaticParams(){ return [{region:"us"},{region:"uk"}]; }
async function getRegion(params: Promise<{region:string}>): Promise<Region> {
  const { region } = await params; if (!isRegion(region)) notFound(); return region;
}

import MatchingForm from "@/components/MatchingForm";
import { listPlans } from "@/lib/site-data";
export const dynamic = "force-dynamic";
export async function generateMetadata({params}:{params:Promise<{region:string}>}){
  const region=await getRegion(params); const c=regionConfig[region];
  return { ...pageMetadata(region,"/get-started",`Find your ${c.counselor}`,`Answer a few questions to be matched with an eligible ${c.counselor} in the ${c.country}.`),
    robots:{ index:false, follow:false } };
}
export default async function Page({params}:{params:Promise<{region:string}>}){
  const region=await getRegion(params); const c=regionConfig[region]; const plans=await listPlans(region, true);
  return <><Header region={region}/><main id="main" className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
    <h1 className="text-[2rem] leading-tight font-extrabold text-deep sm:text-4xl">Find your {c.counselor}</h1>
    <p className="mt-3 text-ink/75">A few honest questions. Eligibility first, then expertise and availability. No charge if nobody eligible is available.</p>
    <div className="mt-8"><MatchingForm region={region} plans={plans}/></div>
  </main><Footer region={region}/></>;
}
