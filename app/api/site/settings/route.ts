import { NextResponse } from "next/server";
import { getSettings } from "@/lib/site-data";
export const dynamic = "force-dynamic";
/** Public site settings only (name, tagline, banner, contact email). */
export async function GET() {
  const s = await getSettings();
  return NextResponse.json({
    siteName: s.siteName, tagline: s.tagline, contactEmail: s.contactEmail,
    announcementEnabled: s.announcementEnabled, announcementText: s.announcementText
  });
}
