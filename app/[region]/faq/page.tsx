import { notFound } from "next/navigation"; import Link from "next/link";
import Header from "@/components/Header"; import Footer from "@/components/Footer"; import JsonLd from "@/components/JsonLd";
import { isRegion, regionConfig, type Region } from "@/lib/regions"; import { pageMetadata } from "@/lib/seo";
export function generateStaticParams(){ return [{region:"us"},{region:"uk"}]; }
async function getRegion(params: Promise<{region:string}>): Promise<Region> {
  const { region } = await params; if (!isRegion(region)) notFound(); return region;
}

import { FaqList } from "@/components/Cards";
import { listPublicFaqs } from "@/lib/site-data";
export const dynamic = "force-dynamic";
export async function generateMetadata({params}:{params:Promise<{region:string}>}){
  const region=await getRegion(params); return pageMetadata(region,"/faq","Frequently Asked Questions","How asynchronous text counseling works, eligibility, confidentiality, crisis limits and cancelling.");
}
export default async function Page({params}:{params:Promise<{region:string}>}){
  const region=await getRegion(params); const faqs=await listPublicFaqs(region);
  return <><Header region={region}/><main id="main" className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
    <JsonLd data={{ "@context":"https://schema.org", "@type":"FAQPage",
      mainEntity: faqs.map(f=>({ "@type":"Question", name:f.question, acceptedAnswer:{ "@type":"Answer", text:f.answer } })) }} />
    <h1 className="text-[2rem] leading-tight font-extrabold text-deep sm:text-4xl">Frequently asked questions</h1>
    <div className="mt-8"><FaqList faqs={faqs}/></div>
  </main><Footer region={region}/></>;
}
