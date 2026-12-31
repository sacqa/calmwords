import DashboardShell from "@/components/DashboardShell";
import { TicketsSection } from "@/components/AdminSections";
export const metadata = { robots:{index:false,follow:false} };
export const dynamic = "force-dynamic";
export default function Page(){
  return <DashboardShell role="admin" title="Support tickets"><TicketsSection/></DashboardShell>;
}
