import DashboardShell, { DataTable, EmptyState } from "@/components/DashboardShell";
import { listCounselors, fmtDate } from "@/lib/admin-data";
export const metadata = { robots:{index:false,follow:false} };
export const dynamic = "force-dynamic";
export default async function Page(){
  const rows = await listCounselors();
  return <DashboardShell role="admin" title="Counselors & credential verification">
    {rows && rows.length ? <DataTable head={["Counselor","Title","Capacity","Status","Added"]}
      rows={rows.map(r=>[r.slug, r.title || "—", String(r.capacity), r.approved ? "Approved" : "Pending verification", fmtDate(r.created_at)])} />
    : <EmptyState title="No counselors yet">
      <p>No counselor has been onboarded. Add a verified counselor to the counselors table and set
      approved once identity, credentials and jurisdictions are checked — only then can matching offer them.</p>
    </EmptyState>}
  </DashboardShell>;
}
