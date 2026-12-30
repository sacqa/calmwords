import DashboardShell, { DemoTable } from "@/components/DashboardShell"; import { counselors } from "@/lib/data"; export const metadata = { robots:{index:false,follow:false} };
export default function Page(){
  return <DashboardShell role="admin" title="Counselors & credential verification">
    <DemoTable head={["Counselor","Region","Load","Credential expiry","Status"]}
      rows={counselors.map(c=>[c.name+" (demo)",c.region.toUpperCase(),`${c.activeClients}/${c.capacity}`,c.credentialExpires,"Demo — verify before launch"])} />
  </DashboardShell>;
}
