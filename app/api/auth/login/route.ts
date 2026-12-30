import { NextResponse } from "next/server";
import { AuthError, checkRateLimit, clientIp, loginUser } from "@/lib/builtin-auth";
import { setSessionCookie } from "@/lib/issue-session";
import { dashboardPath } from "@/lib/roles";
import { credentialsSchema } from "@/lib/validation";

/** Built-in sign-in (fallback when Supabase is not configured). */
export async function POST(req: Request) {
  const parsed = credentialsSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Enter a valid email and your password." },
      { status: 400 });
  }
  const { email, password } = parsed.data;
  try {
    checkRateLimit(`login:${clientIp(req)}:${email}`);
    const user = await loginUser(email, password);
    const res = NextResponse.json({ ok: true, role: user.role, redirect: dashboardPath(user.role) });
    await setSessionCookie(res, user);
    return res;
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: e.message }, { status: e.status });
    return NextResponse.json({ error: "Could not sign you in. Please try again." }, { status: 500 });
  }
}
