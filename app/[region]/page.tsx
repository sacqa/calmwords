import Link from "next/link"; import { notFound } from "next/navigation";
import { Clock, Feather, Lock, MessageSquareText, Scale, VideoOff } from "lucide-react";
import Header from "@/components/Header"; import Footer from "@/components/Footer"; import JsonLd from "@/components/JsonLd";
import { CounselorCard, CounselorWaitlist, PricingTable, FaqList } from "@/components/Cards";
import { concerns } from "@/lib/data";
import { getSettings, listPlans, listPublicCounselors, listPublishedPosts, listPublicFaqs, getBlock } from "@/lib/site-data";
export const dynamic = "force-dynamic";
import { isRegion, regionConfig } from "@/lib/regions"; import { pageMetadata } from "@/lib/seo"; import { config } from "@/lib/config";
export function generateStaticParams(){ return [{region:"us"},{region:"uk"}]; }
export async function generateMetadata({ params }: { params: Promise<{region:string}> }) {
  const { region } = await params; if (!isRegion(region)) return {};
  const c = regionConfig[region];
  return pageMetadata(region, "", `Online Text ${c.counseling} in the ${c.country}`,
    `Private asynchronous text ${c.counseling} with a professional ${c.counselor}. Write any time; replies in published working hours.`);
}
export default async function RegionHome({ params }: { params: Promise<{region:string}> }) {
  const { region } = await params; if (!isRegion(region)) notFound();
  const c = regionConfig[region];
  const [settings, local, plans, faqs, posts, howBlock, ctaBlock] = await Promise.all([
    getSettings(), listPublicCounselors(region), listPlans(region, true),
    listPublicFaqs(region), listPublishedPosts(region),
    getBlock("home.how-it-works"), getBlock("home.cta")]);
  const trust = [[MessageSquareText,"Human "+c.counselors,"Verified professionals, never AI replies"],
    [Lock,"Private messaging","Only you and your "+c.counselor+" can read your thread"],
    [Clock,"Flexible communication","Write any time; replies in working hours"],
    [Scale,"Transparent pricing",`Clear ${c.currency} plans, cancel any time`],
    [VideoOff,"No video required","No calls, no camera, no performing wellness"]];
  return (<>
    <Header region={region} />
    <main id="main">
      <JsonLd data={{ "@context":"https://schema.org", "@type":"Organization", name:settings.siteName, url:config.siteUrl }} />
      <JsonLd data={{ "@context":"https://schema.org", "@type":"WebSite", name:settings.siteName, url:`${config.siteUrl}/${region}` }} />
      <JsonLd data={{ "@context":"https://schema.org", "@type":"Service", name:`Online text ${c.counseling}`,
        areaServed:c.country, provider:{ "@type":"Organization", name:settings.siteName } }} />
      <section className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute -top-24 right-[-6rem] h-80 w-80 rounded-full bg-peach/50 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute left-[-8rem] top-64 h-96 w-96 rounded-full bg-[#A0D6C1]/40 blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pb-14 pt-10 sm:px-6 md:grid-cols-2 md:gap-12 md:py-20">
          <div className="rise">
            <p className="inline-flex items-center gap-2 chip-glass rounded-full px-4 py-1.5 text-sm font-bold text-deep"><Feather size={15} aria-hidden /> {settings.tagline}</p>
            <h1 className="mt-5 text-[2.55rem] font-extrabold leading-[1.05] text-deep sm:text-5xl lg:text-[3.4rem]">{settings.heroHeading}</h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink/75">{settings.heroSubheading}</p>
            <div className="mt-8 flex flex-col gap-3 min-[480px]:flex-row min-[480px]:flex-wrap">
              <Link href={`/${region}/get-started`} className="btn-primary rounded-full px-7 py-3.5 font-semibold">Find Your {c.counselor[0].toUpperCase()+c.counselor.slice(1)}</Link>
              <Link href={`/${region}/pricing`} className="btn-glass rounded-full px-7 py-3.5 font-semibold !text-primary">View Pricing</Link>
            </div>
            <p className="mt-5 text-sm text-ink/60">Adults 18+ · Eligibility checked before you pay · Not an emergency service</p>
            <div className="mt-8">
              <p className="text-sm font-bold text-deep">What&rsquo;s on your mind today?</p>
              <div className="mt-2 flex flex-wrap gap-2">{concerns.slice(0,6).map(x=>(
                <Link key={x} href={`/${region}/get-started`} className="chip-glass rounded-full px-4 py-1.5 text-sm">{x}</Link>))}</div>
              <p className="mt-2 text-xs text-ink/55">Tapping a topic only opens the questionnaire — nothing sensitive is stored or sent to analytics.</p>
            </div>
          </div>
          <div aria-label="Illustration of a sample conversation" className="glass-strong glass-stack rise rise-1 relative rounded-[2rem] p-5 sm:p-6">
            <p className="text-xs font-bold uppercase tracking-widest text-ink/50">Illustration — not a real conversation</p>
            <div className="mt-4 space-y-3">
              <p className="ml-auto max-w-[88%] rounded-3xl rounded-br-lg bg-gradient-to-br from-[#2E7D66] to-[#1C5747] px-4 py-3 text-white shadow-lg shadow-primary/25 sm:max-w-[85%]">I keep rehearsing conversations at 2am instead of sleeping.</p>
              <p className="glass-mint max-w-[88%] rounded-3xl rounded-bl-lg px-4 py-3 text-ink sm:max-w-[85%]">Thank you for writing that down so honestly. Let&rsquo;s look at what those rehearsals are trying to protect you from — one thread at a time.</p>
              <p className="ml-auto max-w-[88%] rounded-3xl rounded-br-lg bg-gradient-to-br from-[#2E7D66] to-[#1C5747] px-4 py-3 text-white shadow-lg shadow-primary/25 sm:max-w-[85%]">That already feels lighter, seeing it on the page.</p>
            </div>
            <div className="mt-5 grid grid-cols-1 gap-3 text-sm min-[420px]:grid-cols-2">
              <div className="glass rounded-3xl p-4"><strong className="text-deep">You can write</strong><br/>Any time, day or night</div>
              <div className="glass rounded-3xl p-4"><strong className="text-deep">Your {c.counselor} replies</strong><br/>In published working hours</div>
            </div>
          </div>
        </div>
      </section>
      <section className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">{trust.map(([Icon,t,d]:any)=>(
          <div key={t} className="glass glass-hover rounded-[2rem] p-5">
            <Icon className="text-primary" aria-hidden /><h2 className="mt-3 font-bold text-deep">{t}</h2><p className="mt-1 text-sm text-ink/70">{d}</p></div>))}
        </div>
      </section>
      <section className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
        <h2 className="text-3xl font-extrabold text-deep">{howBlock?.title || "How it works"}</h2>
        {howBlock?.body && <p className="mt-2 max-w-3xl text-ink/70">{howBlock.body}</p>}
        <ol className="mt-6 grid gap-4 md:grid-cols-4">
          {["Tell us what you need","Choose an eligible "+c.counselor+" and plan","Start messaging","Receive thoughtful replies"].map((s,i)=>(
            <li key={s} className="glass-mint glass-hover rounded-[2rem] p-6"><span className="font-heading text-3xl font-extrabold text-primary">{i+1}</span>
            <p className="mt-2 font-semibold text-deep">{s}</p></li>))}
        </ol>
      </section>
      <section className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
        <h2 className="text-3xl font-extrabold text-deep">Issues we support</h2>
        <div className="mt-5 flex flex-wrap gap-2">{concerns.map(x=><span key={x} className="chip-glass rounded-full px-4 py-2 text-sm font-medium">{x}</span>)}</div>
      </section>
      <section className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
        <h2 className="text-3xl font-extrabold text-deep">Meet the {c.counselors}</h2>
        <p className="mt-2 text-ink/70">Every profile carries a verification passport: credentials checked, eligible locations, languages, approach and reply window.</p>
        {local.length
          ? <div className="mt-6 grid gap-6 md:grid-cols-3">{local.map(x=><CounselorCard key={x.slug} c={x} />)}</div>
          : <div className="mt-6"><CounselorWaitlist region={region} /></div>}
      </section>
      <section className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
        <h2 className="text-3xl font-extrabold text-deep">Text vs video {c.counseling}</h2>
        <div className="glass-strong mt-6 overflow-x-auto rounded-[2rem]">
          <table className="w-full min-w-[36rem] text-left text-sm"><thead><tr className="bg-mint/70 text-deep">
            <th className="p-4"></th><th className="p-4">Text (CalmWords)</th><th className="p-4">Video sessions</th></tr></thead>
          <tbody>{[["When","Write any time; replies in working hours","Fixed appointment slots"],
            ["Privacy","No camera, no being overheard","Needs a private room and camera"],
            ["Record","Your words stay yours to re-read","Notes only, if you take them"],
            ["Pace","Time to think before you send","Think on the spot"]].map(r=>(
            <tr key={r[0]} className="border-t border-deep/10"><th className="p-4 text-deep">{r[0]}</th><td className="p-4">{r[1]}</td><td className="p-4">{r[2]}</td></tr>))}
          </tbody></table>
        </div>
      </section>
      <section className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
        <h2 className="text-3xl font-extrabold text-deep">Pricing in {c.currency}</h2>
        <p className="mt-2 text-ink/70">Priced by reply rhythm, not by counting your words. Pause or cancel any time.</p>
        <div className="mt-6"><PricingTable region={region} plans={plans} /></div>
        <p className="mt-3 text-xs text-ink/55">* Live text sessions are behind a feature flag and only where staffed. Prices are shown before checkout and only charged once a verified match exists.</p>
      </section>
      <section className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 sm:py-12">
        <h2 className="text-3xl font-extrabold text-deep">Frequently asked questions</h2>
        <div className="mt-6"><FaqList faqs={faqs} /></div>
      </section>
      <section className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
        <h2 className="text-3xl font-extrabold text-deep">From the journal</h2>
        {posts.length ? <div className="mt-6 grid gap-6 md:grid-cols-3">{posts.slice(0,3).map(a=>(
          <article key={a.slug} className="glass glass-hover rounded-[2rem] p-6">
            <h3 className="font-bold text-deep">{a.title}</h3><p className="mt-2 text-sm text-ink/70">{a.excerpt}</p>
            <Link href={`/${region}/blog/${a.slug}`} className="mt-3 inline-block font-semibold text-primary">Read article</Link></article>))}
        </div> : <p className="glass-mint mt-6 rounded-3xl p-6 text-deep">Articles are in clinical review and will appear here once approved. Nothing is published without review.</p>}
      </section>
      <section className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 sm:py-12"><div className="glass-mint glass-stack rounded-[2.5rem] px-5 py-12 text-center sm:px-10">
        <h2 className="text-[2rem] leading-tight font-extrabold text-deep sm:text-4xl">{ctaBlock?.title || "Your first message can be one honest sentence."}</h2>
        <Link href={`/${region}/get-started`} className="mt-6 inline-block btn-primary rounded-full px-8 py-4 font-semibold">Find your {c.counselor}</Link>
      </div></section>
    </main>
    <Footer region={region} />
  </>);
}
