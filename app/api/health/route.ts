import { NextResponse } from "next/server";
import { hasSupabase, hasStripe, hasResend, hasPayPal } from "@/lib/config";
import { authStatus } from "@/lib/builtin-auth";
import { siteDataStatus } from "@/lib/site-data";

export async function GET() {
  const auth = await authStatus();
  const site = await siteDataStatus();
  return NextResponse.json({
    ok: true, service: "calmwords",
    auth, siteData: site,
    paypalConfigured: hasPayPal(), supabaseConfigured: hasSupabase(),
    integrations: { paypal: hasPayPal(), supabase: hasSupabase(), stripe: hasStripe(), resend: hasResend() }
  });
}
