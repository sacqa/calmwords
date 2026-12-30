import { notFound } from "next/navigation"; import InfoPage from "@/components/InfoPage";
import { isRegion, regionConfig } from "@/lib/regions"; import { infoPage } from "@/lib/pages"; import { pageMetadata } from "@/lib/seo";
export function generateStaticParams(){ return [{region:"us"},{region:"uk"}]; }
export async function generateMetadata({ params }: { params: Promise<{region:string}> }) {
  const { region } = await params; if (!isRegion(region)) return {};
  const p = infoPage(region, "counselor-verification");
  return pageMetadata(region, "/counselor-verification", p.title, p.intro);
}
export default async function Page({ params }: { params: Promise<{region:string}> }) {
  const { region } = await params; if (!isRegion(region)) notFound();
  void regionConfig; return <InfoPage region={region} slug="counselor-verification" />;
}
