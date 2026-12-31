import { NextResponse } from "next/server";
import { hasSupabase, hasStripe, hasResend } from "@/lib/config";
import { availablePaymentMethods } from "@/lib/payment-config";
import { authStatus } from "@/lib/builtin-auth";
import { siteDataStatus } from "@/lib/site-data";

export async function GET() {
  const auth = await authStatus();
  const site = await siteDataStatus();
  const payments = await availablePaymentMethods();
  return NextResponse.json({
    ok: true, service: "calmwords",
    auth, siteData: site,
    paypalConfigured: payments.paypal, supabaseConfigured: hasSupabase(),
    payments: { paypalConnected: payments.paypal, bankTransferEnabled: payments.bankTransfer },
    integrations: { paypal: payments.paypal, supabase: hasSupabase(), stripe: hasStripe(), resend: hasResend() }
  });
}
