import Link from "next/link"; import Header from "./Header"; import Footer from "./Footer"; import JsonLd from "./JsonLd";
import { infoPage } from "@/lib/pages"; import { regionConfig, type Region } from "@/lib/regions";
export default function InfoPage({ region, slug }: { region: Region; slug: string }) {
  const page = infoPage(region, slug); const c = regionConfig[region];
  return (<>
    <Header region={region} />
    <main id="main" className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 sm:py-14"><div className="glass-strong rise rounded-[2rem] p-6 sm:p-10">
      <JsonLd data={{ "@context":"https://schema.org", "@type":"BreadcrumbList", itemListElement:[
        { "@type":"ListItem", position:1, name:"CalmWords", item:`/${region}` },
        { "@type":"ListItem", position:2, name:page.title }] }} />
      <p className="text-sm font-bold uppercase tracking-widest text-primary">{c.country}</p>
      <h1 className="mt-2 text-[2rem] leading-tight font-extrabold text-deep sm:text-4xl">{page.title}</h1>
      {page.draft && <p className="mt-4 glass-peach rounded-2xl p-4 text-sm font-medium">Draft content — pending qualified legal/clinical review. Not yet in force.</p>}
      <p className="mt-4 text-lg text-ink/80">{page.intro}</p>
      <div className="mt-10 space-y-8">{page.sections.map(([h,body])=>(
        <section key={h}><h2 className="text-2xl font-bold text-deep">{h}</h2><p className="mt-2 leading-relaxed text-ink/80">{body}</p></section>))}
      </div>
      <div className="mt-12 glass-mint rounded-[2rem] p-6">
        <p className="font-heading text-xl font-bold text-deep">Ready when you are.</p>
        <Link href={`/${region}/get-started`} className="mt-3 inline-block btn-primary rounded-full px-6 py-3 font-semibold">Find your {c.counselor}</Link>
      </div>
    </div></main>
    <Footer region={region} />
  </>);
}
