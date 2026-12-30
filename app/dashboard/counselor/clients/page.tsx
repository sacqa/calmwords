import DashboardShell, { DemoTable } from "@/components/DashboardShell"; export const metadata = { robots:{index:false,follow:false} };
export default function Page(){
  return <DashboardShell role="counselor" title="Assigned clients">
    <DemoTable head={["Client","Concerns","Intake summary","Notes"]} rows={[
      ["Client A (demo)","Anxiety","Prefers longer replies; weekdays","Private note (demo)"],
      ["Client B (demo)","Burnout","Shorter check-ins; evenings","Private note (demo)"]]} />
    <p className="mt-4 text-sm text-ink/65">You can only access clients assigned to you (row-level security). Request reassignment from the safety view if a case is outside your scope.</p>
  </DashboardShell>;
}
