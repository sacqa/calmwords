import { notFound } from "next/navigation"; import Link from "next/link";
import Header from "@/components/Header"; import Footer from "@/components/Footer"; import JsonLd from "@/components/JsonLd";
import { isRegion, regionConfig, type Region } from "@/lib/regions"; import { pageMetadata } from "@/lib/seo";
export function generateStaticParams(){ return [{region:"us"},{region:"uk"}]; }
async function getRegion(params: Promise<{region:string}>): Promise<Region> {
  const { region } = await params; if (!isRegion(region)) notFound(); return region;
}

import { PricingTable, RegionNote } from "@/components/Cards";
import { listPlans } from "@/lib/site-data";
export const dynamic = "force-dynamic";
export async function generateMetadata({params}:{params:Promise<{region:string}>}){
  const region=await getRegion(params); const c=regionConfig[region];
  return pageMetadata(region,"/pricing",`Pricing — Text ${c.counseling} in ${c.currency}`,
    `Transparent ${c.currency} plans for private text ${c.counseling}. Pause or cancel any time.`);
}
export default async function Page({params}:{params:Promise<{region:string}>}){
  const region=await getRegion(params); const c=regionConfig[region]; const plans=await listPlans(region, true);
  return <><Header region={region}/><main id="main" className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
    <h1 className="text-[2rem] leading-tight font-extrabold text-deep sm:text-4xl">Pricing, without the maze</h1>
    <p className="mt-3 max-w-2xl text-lg text-ink/75">Plans are priced by reply rhythm, not by counting your words. Eligibility is checked before payment; no eligible {c.counselor} means no charge.</p>
    <div className="mt-6"><RegionNote region={region}/></div>
    <div className="mt-8"><PricingTable region={region} plans={plans}/></div>
    <p className="mt-6 text-sm text-ink/65">Prices in {c.currency}. Pay by PayPal or bank transfer, whichever you prefer; eligibility is checked before you pay, and you will not be charged if no eligible {c.counselor} is available. *Live text sessions behind a feature flag, only where staffed.</p>
  </main><Footer region={region}/></>;
}
