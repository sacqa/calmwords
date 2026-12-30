import DashboardShell, { DataTable, EmptyState, Stat } from "@/components/DashboardShell";
import { listPayments, fmtAmount, fmtDate } from "@/lib/admin-data";
export const metadata = { robots:{index:false,follow:false} };
export const dynamic = "force-dynamic";
export default async function Page(){
  const rows = await listPayments();
  const total = (rows || []).filter(r=>r.status==="completed"||r.status==="paid")
    .reduce((sum,r)=>sum+(r.amount_cents||0),0);
  return <DashboardShell role="admin" title="Subscriptions & payments">
    <div className="grid gap-5 md:grid-cols-3">
      <Stat label="Payments recorded" value={String(rows?.length ?? 0)} note="Most recent 50" />
      <Stat label="Completed total (listed)" value={fmtAmount(total, rows?.[0]?.currency || "USD")} note="Mixed currencies are not converted" />
      <Stat label="Refunds (listed)" value={String((rows||[]).filter(r=>r.status==="refunded").length)} note="From payment records" />
    </div>
    <h2 className="mb-3 mt-8 text-xl font-bold text-deep">Recent payments</h2>
    {rows && rows.length ? <DataTable head={["Date","Provider","Plan","Region","Amount","Status"]}
      rows={rows.map(r=>[fmtDate(r.created_at), r.provider || "—", r.plan_id || "—", (r.region||"—").toUpperCase(), fmtAmount(r.amount_cents, r.currency), r.status || "—"])} />
    : <EmptyState title="No payments yet"><p>Completed PayPal and Stripe payments will be recorded here.</p></EmptyState>}
    <p className="mt-4 text-sm text-ink/65">Pricing and regional prices live in the plans / regional_prices tables. Webhooks are signature-verified and idempotent.</p>
  </DashboardShell>;
}
