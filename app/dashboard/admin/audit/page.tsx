import DashboardShell, { DemoTable } from "@/components/DashboardShell"; export const metadata = { robots:{index:false,follow:false} };
export default function Page(){
  return <DashboardShell role="admin" title="Audit log">
    <DemoTable head={["When","Actor","Action","Target"]} rows={[
      ["Today 09:14","admin (demo)","credential.view","counselor profile"],
      ["Today 08:02","support (demo)","ticket.update","CW-123456"],
      ["Yesterday 17:40","system","webhook.processed","checkout.session.completed"]]} />
    <p className="mt-4 text-sm text-ink/65">Audit entries record who did what — never message or clinical content.</p>
  </DashboardShell>;
}
