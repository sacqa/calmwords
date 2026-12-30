import DashboardShell, { EmptyState } from "@/components/DashboardShell";
export const metadata = { robots:{index:false,follow:false} };
export default function Page(){
  return <DashboardShell role="counselor" title="Credentials & profile">
    <EmptyState title="No credentials on file yet">
      <p>Your verified credentials and their expiry dates will be listed here once onboarding checks
      are complete. New counselors need approval before accepting clients.</p>
    </EmptyState>
    <p className="mt-4 text-sm text-ink/65">Qualification documents go to a private storage bucket for verification. Expired credentials automatically block new assignments, with reminders before expiry.</p>
  </DashboardShell>;
}
