import DashboardShell from "@/components/DashboardShell";
import { PlansSection } from "@/components/AdminSections";
export const metadata = { robots:{index:false,follow:false} };
export const dynamic = "force-dynamic";
export default function Page(){
  return <DashboardShell role="admin" title="Plans & pricing"><PlansSection/></DashboardShell>;
}
