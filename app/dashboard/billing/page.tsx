import DashboardShell from "@/components/DashboardShell";
import BillingPanel from "@/components/BillingPanel";
export const metadata = { title:"Billing", robots:{index:false,follow:false} };
export const dynamic = "force-dynamic";
export default function Page(){
  return <DashboardShell role="customer" title="Subscription & billing"><BillingPanel/></DashboardShell>;
}
