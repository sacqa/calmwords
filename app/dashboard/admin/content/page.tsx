import DashboardShell from "@/components/DashboardShell";
import { ContentSection } from "@/components/AdminSections";
export const metadata = { robots:{index:false,follow:false} };
export const dynamic = "force-dynamic";
export default function Page(){
  return <DashboardShell role="admin" title="Pages & content"><ContentSection/></DashboardShell>;
}
