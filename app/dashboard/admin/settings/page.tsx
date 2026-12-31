import DashboardShell from "@/components/DashboardShell";
import { SettingsPanel } from "@/components/AdminPanel";
export const metadata = { robots:{index:false,follow:false} };
export const dynamic = "force-dynamic";
export default function Page(){
  return <DashboardShell role="admin" title="Settings"><SettingsPanel/></DashboardShell>;
}
