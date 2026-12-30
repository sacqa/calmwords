import DashboardShell, { Stat, EmptyState } from "@/components/DashboardShell";
import { adminCounts } from "@/lib/admin-data";
export const metadata = { robots:{index:false,follow:false} };
export const dynamic = "force-dynamic";
export default async function Page(){
  const counts = await adminCounts();
  return <DashboardShell role="admin" title="Admin overview">
    {counts ? <div className="grid gap-5 md:grid-cols-4">
      <Stat label="Registered accounts" value={String(counts.customers)} note="From the profiles table" />
      <Stat label="Counselors" value={String(counts.counselors)} note="Approved and pending" />
      <Stat label="Payments recorded" value={String(counts.payments)} note="PayPal and Stripe" />
      <Stat label="Support tickets" value={String(counts.tickets)} note="From the contact form" />
    </div> : <EmptyState title="No data yet">
      <p>Supabase is not configured on this deployment yet, so there are no accounts, counselors or
      payments to report. Once the database is connected these figures come from real rows.</p>
    </EmptyState>}
    <p className="mt-5 max-w-2xl text-ink/70">Reporting is aggregated and never exposes clinical message content. Roles: super admin, operations, clinical supervisor, counselor, content editor, support, customer — least privilege throughout.</p>
  </DashboardShell>;
}
