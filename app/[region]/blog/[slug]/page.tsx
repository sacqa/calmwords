import { notFound } from "next/navigation"; import Link from "next/link";
import Header from "@/components/Header"; import Footer from "@/components/Footer"; import JsonLd from "@/components/JsonLd";
import { articles } from "@/lib/data"; import { isRegion } from "@/lib/regions"; import { pageMetadata } from "@/lib/seo";
export function generateStaticParams(){
  return articles.flatMap(a=>["us","uk"].map(region=>({region,slug:a.slug})));
}
export async function generateMetadata({params}:{params:Promise<{region:string;slug:string}>}){
  const {region,slug}=await params; if(!isRegion(region)) return {};
  const a=articles.find(x=>x.slug===slug); if(!a) return {};
  return pageMetadata(region,`/blog/${slug}`,a.title,a.summary);
}
export default async function Page({params}:{params:Promise<{region:string;slug:string}>}){
  const {region,slug}=await params; if(!isRegion(region)) notFound();
  const a=articles.find(x=>x.slug===slug); if(!a) notFound();
  const related=articles.filter(x=>x.slug!==slug).slice(0,3);
  return <><Header region={region}/><main id="main" className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
    <JsonLd data={{ "@context":"https://schema.org", "@type":"Article", headline:a.title,
      author:{ "@type":"Organization", name:"CalmWords editorial team" } }} />
    <p className="inline-block rounded-full bg-peach px-3 py-1 text-xs font-bold text-deep">Draft — pending clinical review</p>
    <h1 className="mt-3 text-[2rem] leading-tight font-extrabold text-deep sm:text-4xl">{a.title}</h1>
    <p className="mt-3 text-sm text-ink/65">By {a.author} · Clinical reviewer: {a.clinicalReviewer}</p>
    <p className="mt-5 text-lg text-ink/80">{a.summary}</p>
    <h2 className="mt-10 text-2xl font-bold text-deep">Outline</h2>
    <ol className="mt-3 list-decimal space-y-2 pl-6 text-ink/80">{a.outline.map(o=><li key={o}>{o}</li>)}</ol>
    <p className="mt-8 glass-mint rounded-2xl p-4 text-sm">This draft makes no medical claims and cites no statistics. References and reviewer sign-off are required before publication.</p>
    <h2 className="mt-10 text-2xl font-bold text-deep">Related reading</h2>
    <ul className="mt-3 space-y-2">{related.map(r=><li key={r.slug}><Link className="font-semibold text-primary" href={`/${region}/blog/${r.slug}`}>{r.title}</Link></li>)}</ul>
  </main><Footer region={region}/></>;
}
