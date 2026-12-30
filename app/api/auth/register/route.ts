import { NextResponse } from "next/server";
import { AuthError, checkRateLimit, clientIp, registerUser } from "@/lib/builtin-auth";
import { setSessionCookie } from "@/lib/issue-session";
import { dashboardPath } from "@/lib/roles";
import { credentialsSchema } from "@/lib/validation";

/**
 * Built-in account creation (fallback when Supabase is not configured).
 * The browser only uses this route in that case; the route itself is safe
 * to call either way and never touches Supabase accounts.
 */
export async function POST(req: Request) {
  const parsed = credentialsSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Enter a valid email and a password of at least 8 characters." },
      { status: 400 });
  }
  const { email, password } = parsed.data;
  try {
    checkRateLimit(`register:${clientIp(req)}:${email}`);
    const user = await registerUser(email, password);
    const res = NextResponse.json(
      { ok: true, role: user.role, redirect: dashboardPath(user.role) }, { status: 201 });
    await setSessionCookie(res, user);
    return res;
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: e.message }, { status: e.status });
    return NextResponse.json({ error: "Could not create your account. Please try again." }, { status: 500 });
  }
}
