import DashboardShell, { Stat, DemoTable } from "@/components/DashboardShell"; export const metadata = { robots:{index:false,follow:false} };
export default function Page(){
  return <DashboardShell role="counselor" title="Awaiting-reply queue">
    <div className="grid gap-5 md:grid-cols-3">
      <Stat label="Awaiting reply" value="4" note="Demo queue" />
      <Stat label="Active clients" value="11 / 20" note="Capacity guardrail on" />
      <Stat label="Earnings (month)" value="£1,240" note="Demo figure" />
    </div>
    <h2 className="mb-3 mt-8 text-xl font-bold text-deep">Queue (demo clients)</h2>
    <DemoTable head={["Client","Waiting since","Reply deadline","Plan"]} rows={[
      ["Client A (demo)","Today 08:12","Tomorrow 17:00","Standard"],
      ["Client B (demo)","Yesterday 21:40","Today 17:00","Premium"],
      ["Client C (demo)","Yesterday 09:05","Today 17:00","Standard"]]} />
    <p className="mt-4 text-sm text-ink/65">Replies are written by you — never AI-generated. Private notes stay separate from client messages.</p>
  </DashboardShell>;
}
