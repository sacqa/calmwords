import Link from "next/link";
import DashboardShell, { Stat } from "@/components/DashboardShell";
import { adminOverview } from "@/lib/admin-service";
export const metadata = { robots:{index:false,follow:false} };
export const dynamic = "force-dynamic";

const SECTIONS: [string, string, string][] = [
  ["Settings", "/dashboard/admin/settings", "Site name, banner, hero, footer, maintenance mode"],
  ["Plans & pricing", "/dashboard/admin/plans", "Add, edit or remove plans and prices"],
  ["Counselors", "/dashboard/admin/counselors", "Add verified counselors; only verified + active go live"],
  ["Blog posts", "/dashboard/admin/blog", "Write, publish or delete articles"],
  ["FAQs", "/dashboard/admin/faqs", "Homepage and FAQ page questions"],
  ["Pages & content", "/dashboard/admin/content", "About, How it works and homepage section texts"],
  ["Users", "/dashboard/admin/users", "Roles, disable or delete accounts"],
  ["Waitlist", "/dashboard/admin/waitlist", "People waiting for matching to open"],
  ["Support tickets", "/dashboard/admin/tickets", "Contact-form messages"],
  ["Orders", "/dashboard/admin/orders", "Recorded payments"],
  ["Audit log", "/dashboard/admin/audit", "Every admin change, who and when"],
  ["Backup", "/dashboard/admin/backup", "Download or restore full site data"]
];

export default async function Page(){
  const { counts, system } = await adminOverview();
  const onOff = (b: boolean) => b ? "Connected" : "Not configured";
  return <DashboardShell role="admin" title="Admin overview">
    <p className="max-w-3xl text-ink/75">Full control of the website: settings, pricing, counselors, blog,
      FAQs, page content, users, waitlist, tickets and orders. Every change goes live immediately —
      no redeploy — and is recorded in the audit log.</p>
    <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      <Stat label="Users" value={String(counts.users)} note={`${counts.admins} admin(s)`} />
      <Stat label="Counselors" value={String(counts.counselors)} note={`${counts.verifiedCounselors} verified + active (live)`} />
      <Stat label="Plans" value={String(counts.plans)} note="US + UK pricing" />
      <Stat label="Blog posts" value={String(counts.posts)} note={`${counts.publishedPosts} published, rest draft`} />
      <Stat label="FAQs" value={String(counts.faqs)} note={`${counts.blocks} content blocks`} />
      <Stat label="Waitlist" value={String(counts.waitlist)} note="Waiting for matching" />
      <Stat label="Support tickets" value={String(counts.tickets)} note={`${counts.openTickets} open`} />
      <Stat label="Orders" value={String(counts.orders)} note="Recorded payments" />
    </div>
    <h2 className="mb-3 mt-10 text-xl font-bold text-deep">Manage everything</h2>
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {SECTIONS.map(([label, href, note]) => (
        <Link key={href} href={href} className="glass glass-hover rounded-[2rem] p-5">
          <span className="font-heading text-lg font-bold text-deep">{label}</span>
          <span className="mt-1 block text-sm text-ink/70">{note}</span>
        </Link>
      ))}
    </div>
    <h2 className="mb-3 mt-10 text-xl font-bold text-deep">System status</h2>
    <div className="glass-strong overflow-x-auto rounded-[2rem]">
      <table className="w-full min-w-[30rem] text-left text-sm"><tbody>
        {[
          ["Accounts (auth)", system.authMode === "supabase" ? "Supabase" : `Built-in${system.authPersistent ? " (persistent)" : " (in-memory — set AUTH_DATA_DIR)"}`],
          ["Site data store", system.siteDataPersistent ? "Persistent file (site.json)" : "In-memory — set AUTH_DATA_DIR to a persistent path"],
          ["Supabase", onOff(system.integrations.supabase)],
          ["PayPal", onOff(system.integrations.paypal)],
          ["Stripe", onOff(system.integrations.stripe)],
          ["Resend email", onOff(system.integrations.resend)],
          ["Maintenance mode", system.maintenanceEnabled ? "ON — public site shows maintenance page" : "Off"]
        ].map(([k, v]) => (
          <tr key={k} className="border-t border-deep/10 first:border-t-0">
            <th className="p-4 text-deep">{k}</th><td className="p-4">{v}</td>
          </tr>
        ))}
      </tbody></table>
    </div>
    <p className="mt-5 max-w-2xl text-sm text-ink/65">Reporting never exposes clinical message content.
      Checkout stays closed (no charge) until a verified, active counselor exists.</p>
  </DashboardShell>;
}
