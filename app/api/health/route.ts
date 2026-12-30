import { NextResponse } from "next/server"; import { hasSupabase, hasStripe, hasResend, config } from "@/lib/config";
export function GET(){
  return NextResponse.json({ ok:true, service:"calmwords", demoMode:config.demoMode,
    integrations:{ supabase:hasSupabase(), stripe:hasStripe(), resend:hasResend() },
    note:"Demo adapters are used for any integration without credentials." });
}
