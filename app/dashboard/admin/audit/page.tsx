import DashboardShell, { DataTable, EmptyState } from "@/components/DashboardShell";
import { listAudit, fmtDate } from "@/lib/admin-data";
export const metadata = { robots:{index:false,follow:false} };
export const dynamic = "force-dynamic";
export default async function Page(){
  const rows = await listAudit();
  return <DashboardShell role="admin" title="Audit log">
    {rows && rows.length ? <DataTable head={["When","Action","Target"]}
      rows={rows.map(r=>[fmtDate(r.created_at), r.action, r.target || "—"])} />
    : <EmptyState title="No audit entries yet"><p>Staff actions will be recorded here as they happen.</p></EmptyState>}
    <p className="mt-4 text-sm text-ink/65">Audit entries record who did what — never message or clinical content.</p>
  </DashboardShell>;
}
