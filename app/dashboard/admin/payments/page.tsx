import DashboardShell, { DemoTable, Stat } from "@/components/DashboardShell"; export const metadata = { robots:{index:false,follow:false} };
export default function Page(){
  return <DashboardShell role="admin" title="Subscriptions & payments">
    <div className="grid gap-5 md:grid-cols-3">
      <Stat label="MRR" value="£11,480" note="Demo" /><Stat label="Refunds (month)" value="2" note="Demo" />
      <Stat label="Failed payments" value="3" note="Grace period applies" />
    </div>
    <h2 className="mb-3 mt-8 text-xl font-bold text-deep">Recent payments (demo)</h2>
    <DemoTable head={["Customer","Plan","Amount","Status"]} rows={[
      ["Demo Customer 1","Standard","£99.00","Paid"],["Demo Customer 2","Starter","$39.00","Paid"],
      ["Demo Customer 3","Premium","£159.00","Refunded"]]} />
    <p className="mt-4 text-sm text-ink/65">Pricing, discount codes and regional prices are admin-configurable (plans / regional_prices tables). Stripe webhooks are signature-verified and idempotent.</p>
  </DashboardShell>;
}
