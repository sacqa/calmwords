import DashboardShell from "@/components/DashboardShell"; import { regionConfig } from "@/lib/regions";
export const metadata = { title:"Urgent support", robots:{index:false,follow:false} };
export default function Page(){
  return <DashboardShell role="customer" title="Urgent support">
    <p className="max-w-2xl rounded-3xl bg-peach/60 p-5 font-medium">CalmWords is not an emergency service and messages are not continuously monitored. If you may act on urges to harm yourself, contact emergency services or a crisis line now.</p>
    <div className="mt-6 grid gap-5 md:grid-cols-2">
      {(["us","uk"] as const).map(r=><section key={r} className="rounded-3xl border border-deep/10 bg-white p-6 shadow-soft">
        <h2 className="text-xl font-bold text-deep">{regionConfig[r].country}</h2>
        <ul className="mt-3 space-y-3">{regionConfig[r].crisis.map(x=><li key={x.name}><strong>{x.name}</strong><br/><span className="text-ink/75">{x.detail}</span></li>)}</ul>
      </section>)}
    </div>
  </DashboardShell>;
}
