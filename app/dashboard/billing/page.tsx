import DashboardShell, { Stat, DemoTable } from "@/components/DashboardShell";
export const metadata = { title:"Billing", robots:{index:false,follow:false} };
export default function Page(){
  return <DashboardShell role="customer" title="Subscription & billing">
    <div className="grid gap-5 md:grid-cols-3">
      <Stat label="Current plan" value="Standard" note="Demo · £99/month" />
      <Stat label="Renews" value="21 days" note="Pause or cancel any time" />
      <Stat label="Payment method" value="Stripe" note="Test mode until launch approvals" />
    </div>
    <h2 className="mb-3 mt-8 text-xl font-bold text-deep">Invoice history (demo)</h2>
    <DemoTable head={["Invoice","Date","Amount","Status"]} rows={[
      ["INV-1003","This month","£99.00","Paid"],["INV-1002","Last month","£99.00","Paid"],["INV-1001","First month","£29.00","Paid"]]} />
    <p className="mt-4 text-sm text-ink/65">In production, invoices, payment-method updates and cancellation run through the Stripe Customer Portal. No health data is stored by Stripe.</p>
  </DashboardShell>;
}
