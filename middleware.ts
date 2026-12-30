import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/session";
import { resolveSessionSecret } from "@/lib/session-secret";

/**
 * Dashboard guard. The session cookie is issued only after server-side
 * verification (Supabase token, or built-in email/password login) and is
 * HMAC-signed: editing the role inside it invalidates the signature.
 * Node runtime so the persisted session secret can be read from disk.
 */
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (!pathname.startsWith("/dashboard")) return NextResponse.next();
  const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value, resolveSessionSecret());
  if (!session) {
    const url = req.nextUrl.clone(); url.pathname = "/auth/login";
    url.searchParams.set("next", pathname); return NextResponse.redirect(url);
  }
  if (pathname.startsWith("/dashboard/admin") && session.role !== "admin")
    return NextResponse.redirect(new URL("/dashboard", req.url));
  if (pathname.startsWith("/dashboard/counselor") && session.role !== "counselor" && session.role !== "admin")
    return NextResponse.redirect(new URL("/dashboard", req.url));
  return NextResponse.next();
}
export const config = { matcher: ["/dashboard/:path*"], runtime: "nodejs" };
