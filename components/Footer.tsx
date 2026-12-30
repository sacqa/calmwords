import Link from "next/link"; import { regionConfig, type Region } from "@/lib/regions";
export default function Footer({ region }: { region: Region }) {
  const c = regionConfig[region];
  const cols: [string, [string,string][]][] = [
    ["Service", [["How It Works",`/${region}/how-it-works`],["Pricing",`/${region}/pricing`],[`Find a ${c.counselor}`,`/${region}/${c.counselors}`],["Become a "+c.counselor,`/${region}/become-a-counselor`]]],
    ["Trust", [["About Us",`/${region}/about`],["Clinical Standards",`/${region}/clinical-standards`],[`${c.counselor} Verification`,`/${region}/counselor-verification`],["Security & Data",`/${region}/security`],["Editorial Policy",`/${region}/editorial-policy`]]],
    ["Support", [["FAQ",`/${region}/faq`],["Help Center",`/${region}/help`],["Contact",`/${region}/contact`],["Accessibility",`/${region}/accessibility`],["Crisis Support",`/${region}/crisis-support`]]],
    ["Legal (draft)", [["Privacy",`/${region}/privacy`],["Terms",`/${region}/terms`],["Cookies",`/${region}/cookies`],["Refunds",`/${region}/refund-policy`],["Cancellation",`/${region}/cancellation-policy`],["Confidentiality",`/${region}/confidentiality`]]]
  ];
  return (
    <footer className="mt-20 bg-deep text-mint">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 md:grid-cols-5">
        <div>
          <p className="font-heading text-xl font-bold text-white">CalmWords</p>
          <p className="mt-2 text-sm text-mint/80">A quiet room, in writing. Private text {c.counseling} for adults in the {c.country}.</p>
          <p className="mt-4 rounded-2xl bg-white/10 p-3 text-sm"><strong className="text-white">Not an emergency service.</strong> Messages are not continuously monitored. {c.crisis[0].name}: {c.crisis[0].detail}</p>
        </div>
        {cols.map(([title, links]) => (
          <nav key={title} aria-label={title}><p className="font-heading font-bold text-white">{title}</p>
            <ul className="mt-3 space-y-2 text-sm">{links.map(([label, href]) => <li key={href}><Link className="text-mint/85 hover:text-white" href={href}>{label}</Link></li>)}</ul>
          </nav>
        ))}
      </div>
      <p className="border-t border-white/10 py-4 text-center text-xs text-mint/70">CalmWords is onboarding verified counselors; matching opens once they are approved, and nobody is charged before then. Legal and clinical copy is draft pending qualified review.</p>
    </footer>
  );
}
