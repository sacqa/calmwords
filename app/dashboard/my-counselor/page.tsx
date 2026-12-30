import Link from "next/link"; import DashboardShell, { EmptyState } from "@/components/DashboardShell";
export const metadata = { title:"My counselor", robots:{index:false,follow:false} };
export default function Page(){
  return <DashboardShell role="customer" title="My counselor">
    <EmptyState title="No counselor assigned yet">
      <p>Verified counselors are being onboarded. Once matching opens and you are paired with an
      eligible counselor, their verified profile — credentials, eligible locations, languages and
      reply window — will appear here.</p>
      <Link href="/us/get-started" className="mt-4 inline-block rounded-full bg-primary px-6 py-3 font-semibold text-white">Join the waitlist</Link>
    </EmptyState>
    <section className="mt-6 max-w-xl rounded-3xl border border-deep/10 bg-white p-6 shadow-soft">
      <h2 className="text-xl font-bold text-deep">Not the right fit?</h2>
      <p className="mt-2 text-ink/75">Once assigned, you can request a change any time, no explanation needed. Your history stays private; a new counselor starts fresh unless you choose to share a summary.</p>
    </section>
  </DashboardShell>;
}
