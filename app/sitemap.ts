import type { MetadataRoute } from "next"; import { config } from "@/lib/config";
import { listPublicCounselors, listPublishedPosts } from "@/lib/site-data";
export const dynamic = "force-dynamic";
const pages = ["","/how-it-works","/pricing","/faq","/blog","/about","/clinical-standards","/counselor-verification","/contact","/help","/become-a-counselor","/crisis-support","/accessibility","/editorial-policy","/security","/online-text-therapy"];
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const counselors = await listPublicCounselors();
  const articles = await listPublishedPosts();
  const urls: MetadataRoute.Sitemap = [{ url: config.siteUrl, changeFrequency: "weekly", priority: 1 }];
  for (const region of ["us","uk"] as const) {
    const local = [...pages,
      region==="us"?"/text-counseling":"/text-counselling",
      region==="us"?"/counselors":"/counsellors",
      region==="us"?"/anxiety-counseling":"/anxiety-counselling",
      region==="us"?"/relationship-counseling":"/relationship-counselling"];
    for (const p of local) urls.push({ url: `${config.siteUrl}/${region}${p}`, changeFrequency: "weekly", priority: p===""?1:0.7 });
    for (const c of counselors.filter(c=>c.region===region))
      urls.push({ url: `${config.siteUrl}/${region}/counselors/${c.slug}`, changeFrequency: "monthly", priority: 0.6 });
    for (const a of articles.filter(a=>a.region==="both"||a.region===region))
      urls.push({ url: `${config.siteUrl}/${region}/blog/${a.slug}`, changeFrequency: "monthly", priority: 0.5 });
  }
  return urls;
}
