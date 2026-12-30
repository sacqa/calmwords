"use client";
import Link from "next/link"; import { useEffect, useState } from "react";
import { Feather, Moon, Sun } from "lucide-react"; import { regionConfig, otherRegion, type Region } from "@/lib/regions";
export default function Header({ region }: { region: Region }) {
  const c = regionConfig[region]; const [quiet, setQuiet] = useState(false);
  useEffect(() => { const q = localStorage.getItem("calmwords_quiet") === "1"; setQuiet(q); document.documentElement.classList.toggle("quiet", q); }, []);
  const toggleQuiet = () => { const q = !quiet; setQuiet(q); localStorage.setItem("calmwords_quiet", q ? "1" : "0"); document.documentElement.classList.toggle("quiet", q); };
  return (
    <header className="sticky top-0 z-40 border-b border-deep/10 bg-warm/90 backdrop-blur">
      <a href="#main" className="skip-link">Skip to content</a>
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
        <Link href={`/${region}`} className="flex items-center gap-2 font-heading text-xl font-bold text-deep">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-primary text-white"><Feather size={18} aria-hidden /></span>CalmWords
        </Link>
        <nav aria-label="Main" className="ml-4 hidden items-center gap-5 text-sm font-medium text-ink/80 md:flex">
          <Link href={`/${region}/how-it-works`}>How It Works</Link>
          <Link href={`/${region}/${c.counselors}`}>Our {c.counselors === "counsellors" ? "Counsellors" : "Counselors"}</Link>
          <Link href={`/${region}/pricing`}>Pricing</Link>
          <Link href={`/${region}/blog`}>Resources</Link>
        </nav>
        <div className="ml-auto flex items-center gap-2 text-sm">
          <Link href={`/${otherRegion(region)}`} aria-label={`Switch to ${regionConfig[otherRegion(region)].country}`} className="rounded-full border border-deep/20 px-3 py-1.5 font-semibold">{region.toUpperCase()} · {c.currency}</Link>
          <button onClick={toggleQuiet} aria-pressed={quiet} className="rounded-full border border-deep/20 p-2" title="Quiet mode: lower stimulation">
            {quiet ? <Sun size={16} aria-hidden /> : <Moon size={16} aria-hidden />}<span className="sr-only">Toggle quiet mode</span>
          </button>
          <Link href="/auth/login" className="hidden px-2 font-semibold sm:block">Login</Link>
          <Link href={`/${region}/get-started`} className="rounded-full bg-primary px-4 py-2 font-semibold text-white shadow-soft">Get Started</Link>
        </div>
      </div>
    </header>
  );
}
