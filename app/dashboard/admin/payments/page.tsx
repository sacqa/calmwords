import DashboardShell from "@/components/DashboardShell";
import { PaymentsPanel } from "@/components/AdminPayments";
export const metadata = { robots:{index:false,follow:false} };
export const dynamic = "force-dynamic";
export default function Page(){
  return <DashboardShell role="admin" title="Payments & merchants"><PaymentsPanel/></DashboardShell>;
}
