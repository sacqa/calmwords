"use client";
import Link from "next/link"; import { usePathname, useRouter } from "next/navigation";
import { Feather, LogOut } from "lucide-react"; import { signOut } from "@/lib/auth";
const nav: Record<string,[string,string][]> = {
  customer: [["Overview","/dashboard"],["Messages","/dashboard/messages"],["My Counselor","/dashboard/my-counselor"],
    ["Billing","/dashboard/billing"],["Settings","/dashboard/settings"],["Urgent Support","/dashboard/urgent"]],
  counselor: [["Queue","/dashboard/counselor"],["Clients","/dashboard/counselor/clients"],
    ["Availability","/dashboard/counselor/availability"],["Credentials","/dashboard/counselor/credentials"],
    ["Safety","/dashboard/counselor/safety"]],
  admin: [["Overview","/dashboard/admin"],["Settings","/dashboard/admin/settings"],
    ["Plans","/dashboard/admin/plans"],["Counselors","/dashboard/admin/counselors"],
    ["Blog","/dashboard/admin/blog"],["FAQs","/dashboard/admin/faqs"],
    ["Pages","/dashboard/admin/content"],["Users","/dashboard/admin/users"],
    ["Waitlist","/dashboard/admin/waitlist"],["Tickets","/dashboard/admin/tickets"],
    ["Payments","/dashboard/admin/payments"],["Orders","/dashboard/admin/orders"],["Audit Log","/dashboard/admin/audit"],
    ["Backup","/dashboard/admin/backup"]]
};
export default function DashboardShell({ role, title, children }:
  { role:"customer"|"counselor"|"admin"; title:string; children:React.ReactNode }) {
  const pathname = usePathname(); const router = useRouter();
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-40 px-3 pt-3 sm:px-4"><div className="glass mx-auto max-w-6xl rounded-[1.75rem] px-3 py-2 sm:px-4">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2 font-heading text-lg font-bold text-deep">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-[#2E7D66] to-[#173E35] text-white shadow-lg shadow-primary/30"><Feather size={15} aria-hidden /></span>CalmWords
          </Link>
          <span className="glass-peach rounded-full px-3 py-1 text-xs font-bold capitalize text-deep">{role}</span>
          <button onClick={async()=>{ await signOut(); router.push("/auth/login"); }}
            className="chip-glass ml-auto gap-1.5 rounded-full px-4 text-sm font-semibold text-deep"><LogOut size={15} aria-hidden /> Log out</button>
        </div>
        <nav aria-label={`${role} dashboard`} className="mt-1 flex gap-1.5 overflow-x-auto pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {nav[role].map(([label,href])=>(
            <Link key={href} href={href} aria-current={pathname===href?"page":undefined}
              className={`inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-full px-4 text-sm font-semibold transition ${pathname===href?"btn-primary":"chip-glass text-deep"}`}>{label}</Link>))}
        </nav>
      </div></header>
      <main id="main" className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <h1 className="text-[1.75rem] leading-tight font-extrabold text-deep sm:text-3xl">{title}</h1>
        <div className="mt-6">{children}</div>
      </main>
    </div>
  );
}
export function Stat({ label, value, note }: { label:string; value:string; note?:string }) {
  return <div className="glass glass-hover rounded-[2rem] p-5">
    <p className="text-sm font-semibold text-ink/60">{label}</p>
    <p className="mt-1 font-heading text-3xl font-extrabold text-deep">{value}</p>
    {note && <p className="mt-1 text-sm text-ink/65">{note}</p>}</div>;
}
export function DataTable({ head, rows }: { head:string[]; rows:string[][] }) {
  return <div className="glass-strong overflow-x-auto rounded-[2rem]">
    <table className="w-full min-w-[34rem] text-left text-sm"><thead><tr className="bg-mint/70 text-deep">
      {head.map(h=><th key={h} className="p-4">{h}</th>)}</tr></thead>
    <tbody>{rows.map((r,i)=><tr key={i} className="border-t border-deep/10">{r.map((c,j)=><td key={j} className="p-4">{c}</td>)}</tr>)}</tbody>
    </table></div>;
}

export function EmptyState({ title, children }: { title:string; children?:React.ReactNode }) {
  return <section className="glass-strong rounded-[2rem] p-5 sm:p-6">
    <h2 className="text-xl font-bold text-deep">{title}</h2>
    {children && <div className="mt-2 text-ink/75">{children}</div>}
  </section>;
}
