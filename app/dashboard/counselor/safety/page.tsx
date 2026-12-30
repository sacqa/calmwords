import DashboardShell from "@/components/DashboardShell"; export const metadata = { robots:{index:false,follow:false} };
export default function Page(){
  return <DashboardShell role="counselor" title="Safety escalation">
    <section className="max-w-2xl glass-peach rounded-3xl p-5 sm:p-6">
      <h2 className="text-xl font-bold text-deep">Human-led escalation</h2>
      <ol className="mt-3 list-decimal space-y-2 pl-6">
        <li>Respond supportively and share region crisis resources.</li>
        <li>Escalate to the clinical supervisor through the incident workflow.</li>
        <li>Document actions in the safety incident record — never rely on automated detection alone.</li>
        <li>Request reassignment if the case is outside your competence or jurisdiction.</li>
      </ol>
      <p className="mt-3 text-sm">Draft workflow pending qualified clinical approval.</p>
    </section>
  </DashboardShell>;
}
