import DashboardShell from "@/components/DashboardShell"; import ChatDemo from "@/components/ChatDemo";
export const metadata = { title:"Private messages", robots:{index:false,follow:false} };
export default function Page(){
  return <DashboardShell role="customer" title="Private messages">
    <ChatDemo counselorName="Eleanor H. (demo)" />
  </DashboardShell>;
}
