import Link from "next/link"; import { regionConfig, type Region } from "@/lib/regions";
import { getSettings } from "@/lib/site-data";
export default async function Footer({ region }: { region: Region }) {
  const settings = await getSettings();
  const c = regionConfig[region];
  const cols: [string, [string,string][]][] = [
    ["Service", [["How It Works",`/${region}/how-it-works`],["Pricing",`/${region}/pricing`],[`Find a ${c.counselor}`,`/${region}/${c.counselors}`],["Become a "+c.counselor,`/${region}/become-a-counselor`]]],
    ["Trust", [["About Us",`/${region}/about`],["Clinical Standards",`/${region}/clinical-standards`],[`${c.counselor} Verification`,`/${region}/counselor-verification`],["Security & Data",`/${region}/security`],["Editorial Policy",`/${region}/editorial-policy`]]],
    ["Support", [["FAQ",`/${region}/faq`],["Help Center",`/${region}/help`],["Contact",`/${region}/contact`],["Accessibility",`/${region}/accessibility`],["Crisis Support",`/${region}/crisis-support`]]],
    ["Legal (draft)", [["Privacy",`/${region}/privacy`],["Terms",`/${region}/terms`],["Cookies",`/${region}/cookies`],["Refunds",`/${region}/refund-policy`],["Cancellation",`/${region}/cancellation-policy`],["Confidentiality",`/${region}/confidentiality`]]]
  ];
  return (
    <footer className="glass-deep relative mt-20 overflow-hidden text-mint">
      <div aria-hidden className="pointer-events-none absolute -top-32 right-0 h-72 w-72 rounded-full bg-[#3E9B7E]/25 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-40 left-0 h-72 w-72 rounded-full bg-peach/15 blur-3xl" />
      <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 sm:grid-cols-2 md:grid-cols-5">
        <div>
          <p className="font-heading text-xl font-bold text-white">{settings.siteName}</p>
          <p className="mt-2 text-sm text-mint/80">{settings.tagline}. Private text {c.counseling} for adults in the {c.country}.</p>
          {settings.contactEmail && <p className="mt-2 text-sm text-mint/80">Contact: <a className="underline" href={`mailto:${settings.contactEmail}`}>{settings.contactEmail}</a></p>}
          <p className="mt-4 rounded-3xl border border-white/15 bg-white/10 p-4 text-sm backdrop-blur-md"><strong className="text-white">Not an emergency service.</strong> Messages are not continuously monitored. {c.crisis[0].name}: {c.crisis[0].detail}</p>
        </div>
        {cols.map(([title, links]) => (
          <nav key={title} aria-label={title}><p className="font-heading font-bold text-white">{title}</p>
            <ul className="mt-2 text-sm">{links.map(([label, href]) => <li key={href}><Link className="flex min-h-11 items-center text-mint/85 transition hover:text-white" href={href}>{label}</Link></li>)}</ul>
          </nav>
        ))}
      </div>
      <p className="relative border-t border-white/10 px-4 py-5 text-center text-xs leading-relaxed text-mint/70">{settings.footerText}</p>
    </footer>
  );
}
