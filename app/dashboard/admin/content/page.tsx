import DashboardShell, { DataTable } from "@/components/DashboardShell"; import { articles, faqs } from "@/lib/data";
export const metadata = { robots:{index:false,follow:false} };
export const dynamic = "force-dynamic";
export default function Page(){
  return <DashboardShell role="admin" title="Blog CMS, SEO & FAQ">
    <h2 className="mb-3 text-xl font-bold text-deep">Articles (all draft pending clinical review)</h2>
    <DataTable head={["Title","Region","Status","Reviewer"]}
      rows={articles.map(a=>[a.title,a.region.toUpperCase(),a.status,a.clinicalReviewer])} />
    <h2 className="mb-3 mt-8 text-xl font-bold text-deep">FAQs</h2>
    <DataTable head={["Question"]} rows={faqs.map(f=>[f.q])} />
    <p className="mt-4 text-sm text-ink/65">CMS fields: rich text, slug, SEO title/meta, canonical, author, clinical reviewer, references, scheduled publishing, regional versions.</p>
  </DashboardShell>;
}
