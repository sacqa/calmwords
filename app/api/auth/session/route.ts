import { NextResponse } from "next/server";
import { anonClient, serviceClient, supabaseConfigured } from "@/lib/supabase-server";
import { parseAdminEmails, resolveRole, dashboardPath } from "@/lib/roles";
import { SESSION_COOKIE, sessionSecret, signSession } from "@/lib/session";

/**
 * Exchange a Supabase access token for the signed dashboard session cookie.
 * The token is verified server-side; the role comes from the ADMIN_EMAILS
 * allowlist and/or user_roles in the database — never from the browser.
 */
export async function POST(req: Request) {
  if (!supabaseConfigured()) {
    return NextResponse.json(
      { error: "Accounts are not open yet. Registration opens once verified counselors are onboarded." },
      { status: 503 });
  }
  const secret = sessionSecret();
  if (!secret) {
    return NextResponse.json(
      { error: "Sign-in is not fully configured on the server yet (SESSION_SECRET or SUPABASE_SERVICE_ROLE_KEY missing)." },
      { status: 503 });
  }
  const body = await req.json().catch(() => null) as { accessToken?: string } | null;
  if (!body?.accessToken) return NextResponse.json({ error: "Missing access token." }, { status: 400 });

  const anon = anonClient()!;
  const { data: userData, error: userError } = await anon.auth.getUser(body.accessToken);
  const user = userData?.user;
  if (userError || !user?.email) {
    return NextResponse.json({ error: "Your sign-in could not be verified. Please sign in again." }, { status: 401 });
  }

  let dbRoles: string[] = [];
  const service = serviceClient();
  if (service) {
    // Keep a profiles row for every account so user_roles and assignments
    // have something to reference. Best-effort: sign-in still works without it.
    await service.from("profiles").upsert(
      { id: user.id, email: user.email }, { onConflict: "id" }).then(() => {}, () => {});
    const { data } = await service
      .from("user_roles")
      .select("roles(name)")
      .eq("user_id", user.id);
    dbRoles = (data || [])
      .map((row: Record<string, unknown>) => (row.roles as { name?: string } | null)?.name)
      .filter((n): n is string => Boolean(n));
  }

  const role = resolveRole(user.email, dbRoles, parseAdminEmails(process.env.ADMIN_EMAILS));
  const token = await signSession(
    { sub: user.id, email: user.email, role, exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7 },
    secret);
  const res = NextResponse.json({ ok: true, role, redirect: dashboardPath(role) });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true, sameSite: "lax", path: "/",
    maxAge: 60 * 60 * 24 * 7, secure: process.env.NODE_ENV === "production"
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
  return res;
}
