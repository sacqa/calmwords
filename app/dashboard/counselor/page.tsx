import DashboardShell, { EmptyState } from "@/components/DashboardShell";
export const metadata = { robots:{index:false,follow:false} };
export default function Page(){
  return <DashboardShell role="counselor" title="Awaiting-reply queue">
    <EmptyState title="No clients assigned yet">
      <p>Your reply queue is empty. Once your credentials are verified, your profile is approved and
      clients are matched to you, conversations awaiting your reply will appear here with their
      reply deadlines.</p>
    </EmptyState>
    <p className="mt-4 text-sm text-ink/65">Replies are written by you — never AI-generated. Private notes stay separate from client messages.</p>
  </DashboardShell>;
}
