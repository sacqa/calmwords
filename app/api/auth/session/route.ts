import { NextResponse } from "next/server";
import { anonClient, serviceClient, supabaseConfigured } from "@/lib/supabase-server";
import { adminEmailsFromEnv, resolveRole, dashboardPath } from "@/lib/roles";
import { clearSessionCookie, setSessionCookie } from "@/lib/issue-session";

/**
 * Exchange a Supabase access token for the signed dashboard session cookie.
 * The token is verified server-side; the role comes from the ADMIN_EMAILS
 * allowlist and/or user_roles in the database — never from the browser.
 */
export async function POST(req: Request) {
  if (!supabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase sign-in is not configured; use the built-in login instead." },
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

  const role = resolveRole(user.email, dbRoles, adminEmailsFromEnv());
  const res = NextResponse.json({ ok: true, role, redirect: dashboardPath(role) });
  await setSessionCookie(res, { id: user.id, email: user.email, role });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  clearSessionCookie(res);
  return res;
}
