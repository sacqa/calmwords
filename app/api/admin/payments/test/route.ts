import { NextResponse } from "next/server";
import { requireAdmin, AdminAuthError } from "@/lib/admin-guard";
import { resolvePayPal } from "@/lib/payment-config";
import { testPayPalConnection } from "@/lib/paypal";
import { checkRateLimit, clientIp, AuthError } from "@/lib/builtin-auth";
import { appendAudit } from "@/lib/site-data";

export const dynamic = "force-dynamic";

/** Admin-only PayPal credential test (OAuth only, creates no order). */
export async function POST(req: Request) {
  try {
    const session = await requireAdmin(req);
    checkRateLimit(`paypal-test:${clientIp(req)}:${session.email}`);
    const creds = await resolvePayPal();
    if (!creds) {
      return NextResponse.json({
        ok: false,
        message: "PayPal is not connected yet. Enter your Client ID and secret above, save, then test."
      });
    }
    const result = await testPayPalConnection(creds);
    await appendAudit(session.email, "payments.paypal.test",
      `${creds.mode} via ${creds.source}: ${result.ok ? "ok" : "failed"}`).catch(() => {});
    return NextResponse.json({ ...result, mode: creds.mode, source: creds.source });
  } catch (e) {
    if (e instanceof AdminAuthError || e instanceof AuthError)
      return NextResponse.json({ error: e.message }, { status: e.status });
    return NextResponse.json({ error: "Could not test the PayPal connection." }, { status: 500 });
  }
}
