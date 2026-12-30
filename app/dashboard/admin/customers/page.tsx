import DashboardShell, { DataTable, EmptyState } from "@/components/DashboardShell";
import { listCustomers, fmtDate } from "@/lib/admin-data";
export const metadata = { robots:{index:false,follow:false} };
export const dynamic = "force-dynamic";
export default async function Page(){
  const rows = await listCustomers();
  return <DashboardShell role="admin" title="Customers">
    {rows && rows.length ? <DataTable head={["Customer","Region","Registered"]}
      rows={rows.map(r=>[r.email, (r.region || "—").toUpperCase(), fmtDate(r.created_at)])} />
    : <EmptyState title="No customers yet"><p>Registered accounts will appear here once people sign up.</p></EmptyState>}
    <p className="mt-4 text-sm text-ink/65">Support can manage accounts and tickets without routine access to counseling conversations.</p>
  </DashboardShell>;
}
