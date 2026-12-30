import DashboardShell, { Stat } from "@/components/DashboardShell"; export const metadata = { robots:{index:false,follow:false} };
export default function Page(){
  return <DashboardShell role="admin" title="Admin overview">
    <div className="grid gap-5 md:grid-cols-4">
      <Stat label="Active customers" value="128" note="Demo aggregate" />
      <Stat label="MRR" value="£11,480" note="Demo aggregate" />
      <Stat label="Counselors" value="6" note="Demo profiles" />
      <Stat label="Retention (90d)" value="71%" note="Demo aggregate" />
    </div>
    <p className="mt-5 max-w-2xl text-ink/70">Reporting is aggregated and never exposes clinical message content. Roles: super admin, operations, clinical supervisor, counselor, content editor, support, customer — least privilege throughout.</p>
  </DashboardShell>;
}
