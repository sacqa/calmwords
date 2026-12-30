import { NextResponse } from "next/server";
import { hasSupabase, hasStripe, hasResend, hasPayPal } from "@/lib/config";
import { authStatus } from "@/lib/builtin-auth";

export async function GET() {
  const auth = await authStatus();
  return NextResponse.json({
    ok: true, service: "calmwords",
    auth,
    paypalConfigured: hasPayPal(), supabaseConfigured: hasSupabase(),
    integrations: { paypal: hasPayPal(), supabase: hasSupabase(), stripe: hasStripe(), resend: hasResend() }
  });
}
