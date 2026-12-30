import { notFound } from "next/navigation"; import Link from "next/link";
import Header from "@/components/Header"; import Footer from "@/components/Footer"; import JsonLd from "@/components/JsonLd";
import { isRegion, regionConfig, type Region } from "@/lib/regions"; import { pageMetadata } from "@/lib/seo";
export function generateStaticParams(){ return [{region:"us"},{region:"uk"}]; }
async function getRegion(params: Promise<{region:string}>): Promise<Region> {
  const { region } = await params; if (!isRegion(region)) notFound(); return region;
}

import { articles } from "@/lib/data";
export async function generateMetadata({params}:{params:Promise<{region:string}>}){
  const region=await getRegion(params); return pageMetadata(region,"/blog","Resources & Journal","Draft educational articles about text counseling, pending clinical review.");
}
export default async function Page({params}:{params:Promise<{region:string}>}){
  const region=await getRegion(params);
  const list=articles.filter(a=>a.region==="both"||a.region===region);
  return <><Header region={region}/><main id="main" className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
    <h1 className="text-[2rem] leading-tight font-extrabold text-deep sm:text-4xl">Resources &amp; journal</h1>
    <p className="mt-3 text-ink/75">Every article below is a draft outline pending qualified clinical review. Nothing here is medical advice.</p>
    <div className="mt-8 grid gap-6 md:grid-cols-3">{list.map(a=>(
      <article key={a.slug} className="glass-strong rounded-3xl p-5 sm:p-6">
        <p className="text-xs font-bold uppercase tracking-widest text-primary">Draft</p>
        <h2 className="mt-2 font-bold text-deep">{a.title}</h2>
        <p className="mt-2 text-sm text-ink/70">{a.summary}</p>
        <Link href={`/${region}/blog/${a.slug}`} className="mt-3 inline-block font-semibold text-primary">Read outline</Link>
      </article>))}</div>
  </main><Footer region={region}/></>;
}
