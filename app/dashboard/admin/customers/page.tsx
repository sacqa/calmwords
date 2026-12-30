import DashboardShell, { DemoTable } from "@/components/DashboardShell"; export const metadata = { robots:{index:false,follow:false} };
export default function Page(){
  return <DashboardShell role="admin" title="Customers">
    <DemoTable head={["Customer","Region","Plan","Status"]} rows={[
      ["Demo Customer 1","UK","Standard","Active"],["Demo Customer 2","US","Starter","Active"],
      ["Demo Customer 3","UK","Premium","Paused"]]} />
    <p className="mt-4 text-sm text-ink/65">Support can manage accounts and tickets without routine access to counseling conversations.</p>
  </DashboardShell>;
}
