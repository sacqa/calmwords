import { NextResponse } from "next/server";
import { hasSupabase, hasStripe, hasResend, hasPayPal } from "@/lib/config";
export function GET() {
  return NextResponse.json({
    ok: true, service: "calmwords",
    paypalConfigured: hasPayPal(), supabaseConfigured: hasSupabase(),
    integrations: { paypal: hasPayPal(), supabase: hasSupabase(), stripe: hasStripe(), resend: hasResend() }
  });
}
