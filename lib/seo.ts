import type { Metadata } from "next"; import { config } from "./config"; import { regionConfig, type Region } from "./regions";
export function pageMetadata(region: Region, path: string, title: string, description: string): Metadata {
  const usPath = path.replace("/text-counselling","/text-counseling").replace("/counsellors","/counselors").replace("/anxiety-counselling","/anxiety-counseling").replace("/relationship-counselling","/relationship-counseling");
  const ukPath = path.replace("/text-counseling","/text-counselling").replace("/counselors","/counsellors").replace("/anxiety-counseling","/anxiety-counselling").replace("/relationship-counseling","/relationship-counselling");
  return { title, description,
    alternates: { canonical: `${config.siteUrl}/${region}${path}`,
      languages: { "en-US": `${config.siteUrl}/us${usPath}`, "en-GB": `${config.siteUrl}/uk${ukPath}`, "x-default": `${config.siteUrl}/us${usPath}` } },
    openGraph: { title, description, type: "website", locale: regionConfig[region].locale } };
}
