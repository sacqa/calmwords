import Link from "next/link"; import { Feather } from "lucide-react";
import { getSettings } from "@/lib/site-data";
export const dynamic = "force-dynamic";
export default async function Home() {
  const settings = await getSettings();
  return (
    <main className="paper grid min-h-screen place-items-center px-4">
      <div className="glass-strong glass-stack rise w-full max-w-2xl rounded-[2.5rem] px-5 py-10 text-center sm:px-10 sm:py-12">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-[#2E7D66] to-[#173E35] text-white shadow-xl shadow-primary/30"><Feather aria-hidden /></span>
        <h1 className="mt-6 text-[2rem] leading-tight font-extrabold text-deep sm:text-4xl md:text-5xl">{settings.heroHeading}</h1>
        <p className="mt-4 text-lg text-ink/75">{settings.siteName} is private, asynchronous text counseling for adults. Choose your country to see local counselors, pricing and crisis resources.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/us" className="btn-primary rounded-full px-6 py-3 font-semibold">United States · USD</Link>
          <Link href="/uk" className="btn-glass rounded-full px-6 py-3 font-semibold !text-primary">United Kingdom · GBP</Link>
        </div>
        <p className="mt-6 text-sm text-ink/60">Not an emergency service. Messages are not continuously monitored.</p>
      </div>
    </main>
  );
}
