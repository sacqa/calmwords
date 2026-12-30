import { notFound } from "next/navigation"; import InfoPage from "@/components/InfoPage";
import { isRegion, regionConfig } from "@/lib/regions"; import { infoPage } from "@/lib/pages"; import { pageMetadata } from "@/lib/seo";
export function generateStaticParams(){ return [{region:"us"},{region:"uk"}]; }
export async function generateMetadata({ params }: { params: Promise<{region:string}> }) {
  const { region } = await params; if (!isRegion(region)) return {};
  const p = infoPage(region, "clinical-standards");
  return pageMetadata(region, "/clinical-standards", p.title, p.intro);
}
export default async function Page({ params }: { params: Promise<{region:string}> }) {
  const { region } = await params; if (!isRegion(region)) notFound();
  void regionConfig; return <InfoPage region={region} slug="clinical-standards" />;
}
