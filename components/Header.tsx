"use client";
import Link from "next/link"; import { useEffect, useState } from "react";
import { Feather, Menu, Moon, Sun, X } from "lucide-react"; import { regionConfig, otherRegion, type Region } from "@/lib/regions";
export default function Header({ region }: { region: Region }) {
  const c = regionConfig[region]; const [quiet, setQuiet] = useState(false); const [open, setOpen] = useState(false);
  const [siteName, setSiteName] = useState("CalmWords");
  const [announcement, setAnnouncement] = useState("");
  useEffect(() => {
    fetch("/api/site/settings").then(r => r.ok ? r.json() : null).then(d => {
      if (!d) return;
      if (d.siteName) setSiteName(d.siteName);
      if (d.announcementEnabled && d.announcementText) setAnnouncement(d.announcementText);
    }).catch(() => {});
  }, []);
  useEffect(() => { const q = localStorage.getItem("calmwords_quiet") === "1"; setQuiet(q); document.documentElement.classList.toggle("quiet", q); }, []);
  const toggleQuiet = () => { const q = !quiet; setQuiet(q); localStorage.setItem("calmwords_quiet", q ? "1" : "0"); document.documentElement.classList.toggle("quiet", q); };
  const links: [string, string][] = [
    ["How It Works", `/${region}/how-it-works`],
    [`Our ${c.counselors === "counsellors" ? "Counsellors" : "Counselors"}`, `/${region}/${c.counselors}`],
    ["Pricing", `/${region}/pricing`],
    ["Resources", `/${region}/blog`],
  ];
  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-4">
      {announcement && <p role="status" className="glass-mint mx-auto mb-2 max-w-6xl rounded-full px-5 py-2 text-center text-sm font-semibold text-deep">{announcement}</p>}
      <a href="#main" className="skip-link">Skip to content</a>
      <div className="glass mx-auto flex max-w-6xl items-center gap-2 rounded-full py-2 pl-3 pr-2 sm:gap-3 sm:pl-4">
        <Link href={`/${region}`} className="flex min-h-11 shrink-0 items-center gap-2 font-heading text-lg font-bold text-deep sm:text-xl">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-[#2E7D66] to-[#173E35] text-white shadow-lg shadow-primary/30"><Feather size={18} aria-hidden /></span>
          <span className="hidden min-[380px]:inline">{siteName}</span>
        </Link>
        <nav aria-label="Main" className="ml-2 hidden items-center gap-1 text-sm font-medium text-ink/80 lg:flex">
          {links.map(([label, href]) => <Link key={href} href={href} className="nav-link px-3">{label}</Link>)}
        </nav>
        <div className="ml-auto flex items-center gap-1.5 text-sm sm:gap-2">
          <Link href={`/${otherRegion(region)}`} aria-label={`Switch to ${regionConfig[otherRegion(region)].country}`}
            className="chip-glass hidden rounded-full px-3 py-1.5 font-semibold min-[430px]:inline-flex">{region.toUpperCase()} · {c.currency}</Link>
          <button onClick={toggleQuiet} aria-pressed={quiet} className="chip-glass h-11 w-11 justify-center rounded-full" title="Quiet mode: lower stimulation">
            {quiet ? <Sun size={17} aria-hidden /> : <Moon size={17} aria-hidden />}<span className="sr-only">Toggle quiet mode</span>
          </button>
          <Link href="/auth/login" className="nav-link hidden px-3 font-semibold sm:inline-flex">Login</Link>
          <Link href={`/${region}/get-started`} className="btn-primary rounded-full px-4 py-2 font-semibold sm:px-5">Get Started</Link>
          <button onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="mobile-nav" aria-label={open ? "Close menu" : "Open menu"}
            className="chip-glass h-11 w-11 justify-center rounded-full lg:hidden">
            {open ? <X size={19} aria-hidden /> : <Menu size={19} aria-hidden />}
          </button>
        </div>
      </div>
      {open && (
        <nav id="mobile-nav" aria-label="Mobile" className="glass-strong rise mx-auto mt-2 max-w-6xl rounded-[1.75rem] p-3 lg:hidden">
          <ul className="grid gap-1 text-base font-medium text-ink/85">
            {links.map(([label, href]) => (
              <li key={href}><Link href={href} onClick={() => setOpen(false)} className="flex min-h-12 items-center rounded-2xl px-4 hover:bg-white/60">{label}</Link></li>
            ))}
            <li><Link href="/auth/login" onClick={() => setOpen(false)} className="flex min-h-12 items-center rounded-2xl px-4 hover:bg-white/60">Login</Link></li>
            <li><Link href={`/${otherRegion(region)}`} onClick={() => setOpen(false)} className="flex min-h-12 items-center rounded-2xl px-4 hover:bg-white/60">
              Switch to {regionConfig[otherRegion(region)].country} ({regionConfig[otherRegion(region)].currency})</Link></li>
          </ul>
        </nav>
      )}
    </header>
  );
}
