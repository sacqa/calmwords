import Link from "next/link"; import { Feather } from "lucide-react";
export default function Home() {
  return (
    <main className="paper grid min-h-screen place-items-center px-4">
      <div className="max-w-2xl text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-primary text-white"><Feather aria-hidden /></span>
        <h1 className="mt-6 text-4xl font-extrabold text-deep md:text-5xl">Sometimes it&rsquo;s easier to write than to talk.</h1>
        <p className="mt-4 text-lg text-ink/75">CalmWords is private, asynchronous text counseling for adults. Choose your country to see local counselors, pricing and crisis resources.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/us" className="rounded-full bg-primary px-6 py-3 font-semibold text-white shadow-soft">United States · USD</Link>
          <Link href="/uk" className="rounded-full border border-primary px-6 py-3 font-semibold text-primary">United Kingdom · GBP</Link>
        </div>
        <p className="mt-6 text-sm text-ink/60">Not an emergency service. Messages are not continuously monitored.</p>
      </div>
    </main>
  );
}
