import DashboardShell, { DemoTable } from "@/components/DashboardShell"; export const metadata = { robots:{index:false,follow:false} };
export default function Page(){
  return <DashboardShell role="counselor" title="Credentials & profile">
    <DemoTable head={["Credential","Status","Expires"]} rows={[
      ["Professional registration (demo)","Verified (demo)","30 Jun 2027"],
      ["Identity check (demo)","Verified (demo)","—"]]} />
    <p className="mt-4 text-sm text-ink/65">Upload qualification documents to a private storage bucket for verification. Expired credentials automatically block new assignments, with reminders before expiry. New counselors need approval before accepting clients.</p>
  </DashboardShell>;
}
