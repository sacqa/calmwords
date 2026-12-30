import Link from "next/link"; import DashboardShell from "@/components/DashboardShell";
import { CounselorCard } from "@/components/Cards"; import { counselors } from "@/lib/data";
export const metadata = { title:"My counselor", robots:{index:false,follow:false} };
export default function Page(){
  const c = counselors[0];
  return <DashboardShell role="customer" title="My counselor">
    <div className="max-w-xl"><CounselorCard c={c} /></div>
    <section className="mt-6 max-w-xl rounded-3xl border border-deep/10 bg-white p-6 shadow-soft">
      <h2 className="text-xl font-bold text-deep">Not the right fit?</h2>
      <p className="mt-2 text-ink/75">Request a change any time, no explanation needed. Your history stays private; a new counselor starts fresh unless you choose to share a summary.</p>
      <Link href="/uk/get-started" className="mt-4 inline-block rounded-full bg-primary px-6 py-3 font-semibold text-white">Request a change</Link>
    </section>
  </DashboardShell>;
}
