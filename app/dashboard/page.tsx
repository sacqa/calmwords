import Link from "next/link"; import DashboardShell, { Stat } from "@/components/DashboardShell";
export const metadata = { title:"Your dashboard", robots:{index:false,follow:false} };
export default function Page(){
  return <DashboardShell role="customer" title="Welcome back">
    <div className="grid gap-5 md:grid-cols-3">
      <Stat label="Plan" value="Standard" note="Demo subscription · 21 days remaining" />
      <Stat label="Your counselor" value="Eleanor H." note="Demo profile · replies Mon–Fri" />
      <Stat label="Next reply window" value="Tomorrow" note="Within one working day" />
    </div>
    <div className="mt-6 grid gap-5 md:grid-cols-2">
      <section className="rounded-3xl bg-mint p-6"><h2 className="text-xl font-bold text-deep">Write when you are ready</h2>
        <p className="mt-2 text-ink/75">Your thread is private. Write at 2am if that is when the thoughts arrive.</p>
        <Link href="/dashboard/messages" className="mt-4 inline-block rounded-full bg-primary px-6 py-3 font-semibold text-white">Open messages</Link></section>
      <section className="rounded-3xl border border-deep/10 bg-white p-6 shadow-soft"><h2 className="text-xl font-bold text-deep">Need urgent help?</h2>
        <p className="mt-2 text-ink/75">CalmWords is not an emergency service and messages are not continuously monitored.</p>
        <Link href="/dashboard/urgent" className="mt-4 inline-block rounded-full border border-primary px-6 py-3 font-semibold text-primary">Crisis resources</Link></section>
    </div>
  </DashboardShell>;
}
