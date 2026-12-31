import DashboardShell from "@/components/DashboardShell";
import { CounselorsSection } from "@/components/AdminSections";
export const metadata = { robots:{index:false,follow:false} };
export const dynamic = "force-dynamic";
export default function Page(){
  return <DashboardShell role="admin" title="Counselors"><CounselorsSection/></DashboardShell>;
}
