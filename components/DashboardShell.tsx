"use client";
import Link from "next/link"; import { usePathname, useRouter } from "next/navigation";
import { Feather, LogOut } from "lucide-react"; import { signOut } from "@/lib/auth";
const nav: Record<string,[string,string][]> = {
  customer: [["Overview","/dashboard"],["Messages","/dashboard/messages"],["My Counselor","/dashboard/my-counselor"],
    ["Billing","/dashboard/billing"],["Settings","/dashboard/settings"],["Urgent Support","/dashboard/urgent"]],
  counselor: [["Queue","/dashboard/counselor"],["Clients","/dashboard/counselor/clients"],
    ["Availability","/dashboard/counselor/availability"],["Credentials","/dashboard/counselor/credentials"],
    ["Safety","/dashboard/counselor/safety"]],
  admin: [["Overview","/dashboard/admin"],["Customers","/dashboard/admin/customers"],
    ["Counselors","/dashboard/admin/counselors"],["Payments","/dashboard/admin/payments"],
    ["Content & SEO","/dashboard/admin/content"],["Audit Log","/dashboard/admin/audit"]]
};
export default function DashboardShell({ role, title, children }:
  { role:"customer"|"counselor"|"admin"; title:string; children:React.ReactNode }) {
  const pathname = usePathname(); const router = useRouter();
  return (
    <div className="min-h-screen bg-warm">
      <header className="border-b border-deep/10 bg-white">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
          <Link href="/" className="flex items-center gap-2 font-heading text-lg font-bold text-deep">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-primary text-white"><Feather size={15} aria-hidden /></span>CalmWords
          </Link>
          <span className="rounded-full bg-peach px-3 py-1 text-xs font-bold text-deep">{role}</span>
          <button onClick={async()=>{ await signOut(); router.push("/auth/login"); }}
            className="ml-auto flex items-center gap-1 text-sm font-semibold text-deep"><LogOut size={15} aria-hidden /> Log out</button>
        </div>
        <nav aria-label={`${role} dashboard`} className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 pb-3">
          {nav[role].map(([label,href])=>(
            <Link key={href} href={href} aria-current={pathname===href?"page":undefined}
              className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-semibold ${pathname===href?"bg-primary text-white":"bg-mint text-deep"}`}>{label}</Link>))}
        </nav>
      </header>
      <main id="main" className="mx-auto max-w-6xl px-4 py-10">
        <h1 className="text-3xl font-extrabold text-deep">{title}</h1>
        <div className="mt-6">{children}</div>
      </main>
    </div>
  );
}
export function Stat({ label, value, note }: { label:string; value:string; note?:string }) {
  return <div className="rounded-3xl border border-deep/10 bg-white p-5 shadow-soft">
    <p className="text-sm font-semibold text-ink/60">{label}</p>
    <p className="mt-1 font-heading text-3xl font-extrabold text-deep">{value}</p>
    {note && <p className="mt-1 text-sm text-ink/65">{note}</p>}</div>;
}
export function DataTable({ head, rows }: { head:string[]; rows:string[][] }) {
  return <div className="overflow-x-auto rounded-3xl border border-deep/10 bg-white shadow-soft">
    <table className="w-full text-left text-sm"><thead><tr className="bg-mint text-deep">
      {head.map(h=><th key={h} className="p-4">{h}</th>)}</tr></thead>
    <tbody>{rows.map((r,i)=><tr key={i} className="border-t border-deep/10">{r.map((c,j)=><td key={j} className="p-4">{c}</td>)}</tr>)}</tbody>
    </table></div>;
}

export function EmptyState({ title, children }: { title:string; children?:React.ReactNode }) {
  return <section className="rounded-3xl border border-deep/10 bg-white p-6 shadow-soft">
    <h2 className="text-xl font-bold text-deep">{title}</h2>
    {children && <div className="mt-2 text-ink/75">{children}</div>}
  </section>;
}
