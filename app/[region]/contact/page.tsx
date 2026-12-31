import { notFound } from "next/navigation"; import Link from "next/link";
import Header from "@/components/Header"; import Footer from "@/components/Footer"; import JsonLd from "@/components/JsonLd";
import { isRegion, regionConfig, type Region } from "@/lib/regions"; import { pageMetadata } from "@/lib/seo";
export function generateStaticParams(){ return [{region:"us"},{region:"uk"}]; }
async function getRegion(params: Promise<{region:string}>): Promise<Region> {
  const { region } = await params; if (!isRegion(region)) notFound(); return region;
}

import ContactForm from "@/components/ContactForm";
export const dynamic = "force-dynamic";
export async function generateMetadata({params}:{params:Promise<{region:string}>}){
  const region=await getRegion(params); return pageMetadata(region,"/contact","Contact Us","Contact the CalmWords support team. Not for emergencies.");
}
export default async function Page({params}:{params:Promise<{region:string}>}){
  const region=await getRegion(params); const c=regionConfig[region];
  return <><Header region={region}/><main id="main" className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
    <h1 className="text-[2rem] leading-tight font-extrabold text-deep sm:text-4xl">Contact us</h1>
    <p className="mt-3 text-ink/75">Support replies by email. Support staff cannot read your counseling messages. For urgent help: {c.crisis[0].name} — {c.crisis[0].detail}</p>
    <div className="mt-8"><ContactForm/></div>
  </main><Footer region={region}/></>;
}
