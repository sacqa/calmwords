import { NextResponse } from "next/server";
import { hasSupabase, hasStripe, hasResend, hasPayPal, config } from "@/lib/config";
export function GET() {
  return NextResponse.json({
    ok: true, service: "calmwords", demoMode: config.demoMode,
    paypalConfigured: hasPayPal(), supabaseConfigured: hasSupabase(),
    integrations: { paypal: hasPayPal(), supabase: hasSupabase(), stripe: hasStripe(), resend: hasResend() },
    ...(config.demoMode ? { note: "Demo mode is explicitly enabled (NEXT_PUBLIC_DEMO_MODE=true)." } : {})
  });
}
