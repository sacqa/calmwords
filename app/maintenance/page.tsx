import { Feather } from "lucide-react";
import { getSettings } from "@/lib/site-data";
export const dynamic = "force-dynamic";
export const metadata = { title: "Maintenance", robots: { index: false, follow: false } };
export default async function MaintenancePage() {
  const s = await getSettings();
  return (
    <main className="paper grid min-h-screen place-items-center px-4">
      <div className="glass-strong glass-stack rise w-full max-w-2xl rounded-[2.5rem] px-5 py-10 text-center sm:px-10 sm:py-12">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-[#2E7D66] to-[#173E35] text-white shadow-xl shadow-primary/30"><Feather aria-hidden /></span>
        <h1 className="mt-6 text-[2rem] leading-tight font-extrabold text-deep sm:text-4xl">{s.siteName} is briefly offline</h1>
        <p className="mt-4 text-lg text-ink/75">{s.maintenanceMessage}</p>
        <p className="mt-6 text-sm text-ink/60">Not an emergency service. Messages are not continuously monitored.</p>
      </div>
    </main>
  );
}
