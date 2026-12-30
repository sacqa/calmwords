import DashboardShell, { EmptyState } from "@/components/DashboardShell";
export const metadata = { title:"Billing", robots:{index:false,follow:false} };
export default function Page(){
  return <DashboardShell role="customer" title="Subscription & billing">
    <EmptyState title="No subscription yet">
      <p>You have no active plan and nothing has been charged. Checkout opens only when a verified
      counselor can be matched to you — then your plan, renewal date and invoices will appear here.</p>
    </EmptyState>
    <h2 className="mb-3 mt-8 text-xl font-bold text-deep">Invoice history</h2>
    <EmptyState title="No invoices yet"><p>Receipts from PayPal payments will be listed here.</p></EmptyState>
    <p className="mt-4 text-sm text-ink/65">Payments run through PayPal. No health, intake or message data is sent to PayPal — only plan and region.</p>
  </DashboardShell>;
}
