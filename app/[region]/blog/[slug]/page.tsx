import { notFound } from "next/navigation"; import Link from "next/link";
import Header from "@/components/Header"; import Footer from "@/components/Footer"; import JsonLd from "@/components/JsonLd";
import { findPublishedPost, listPublishedPosts } from "@/lib/site-data";
import { isRegion } from "@/lib/regions"; import { pageMetadata } from "@/lib/seo";
export const dynamic = "force-dynamic";
export async function generateMetadata({params}:{params:Promise<{region:string;slug:string}>}){
  const {region,slug}=await params; if(!isRegion(region)) return {};
  const a=await findPublishedPost(slug); if(!a) return {};
  return pageMetadata(region,`/blog/${slug}`,a.seoTitle||a.title,a.seoDescription||a.excerpt);
}
export default async function Page({params}:{params:Promise<{region:string;slug:string}>}){
  const {region,slug}=await params; if(!isRegion(region)) notFound();
  const a=await findPublishedPost(slug); if(!a) notFound();
  const related=(await listPublishedPosts(region)).filter(x=>x.slug!==slug).slice(0,3);
  const paragraphs=a.body.split(/\n\s*\n/).filter(Boolean);
  return <><Header region={region}/><main id="main" className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
    <JsonLd data={{ "@context":"https://schema.org", "@type":"Article", headline:a.title,
      author:{ "@type":"Organization", name:a.author || "CalmWords editorial team" } }} />
    <h1 className="text-[2rem] leading-tight font-extrabold text-deep sm:text-4xl">{a.title}</h1>
    <p className="mt-3 text-sm text-ink/65">By {a.author}{a.clinicalReviewer ? ` · Clinical reviewer: ${a.clinicalReviewer}` : ""}</p>
    <p className="mt-5 text-lg text-ink/80">{a.excerpt}</p>
    <div className="mt-8 space-y-5">
      {paragraphs.map((p,i)=> p.startsWith("## ")
        ? <h2 key={i} className="pt-4 text-2xl font-bold text-deep">{p.slice(3)}</h2>
        : <p key={i} className="leading-relaxed text-ink/85">{p}</p>)}
    </div>
    <p className="mt-10 glass-mint rounded-2xl p-4 text-sm">This article is educational and is not medical advice. If you need urgent help, use the crisis resources in the footer.</p>
    {related.length > 0 && <>
      <h2 className="mt-10 text-2xl font-bold text-deep">Related reading</h2>
      <ul className="mt-3 space-y-2">{related.map(r=><li key={r.slug}><Link className="font-semibold text-primary" href={`/${region}/blog/${r.slug}`}>{r.title}</Link></li>)}</ul>
    </>}
  </main><Footer region={region}/></>;
}
