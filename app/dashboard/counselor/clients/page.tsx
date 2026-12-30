import DashboardShell, { EmptyState } from "@/components/DashboardShell";
export const metadata = { robots:{index:false,follow:false} };
export default function Page(){
  return <DashboardShell role="counselor" title="Assigned clients">
    <EmptyState title="No assigned clients yet">
      <p>Clients matched to you will appear here. You can only access clients assigned to you
      (row-level security).</p>
    </EmptyState>
    <p className="mt-4 text-sm text-ink/65">Request reassignment from the safety view if a case is outside your scope.</p>
  </DashboardShell>;
}
