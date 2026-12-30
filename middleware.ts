import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, sessionSecret, verifySession } from "@/lib/session";

/**
 * Dashboard guard. The session cookie is issued by /api/auth/session only
 * after server-side verification of the Supabase token, and is HMAC-signed:
 * editing the role inside it invalidates the signature.
 */
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (!pathname.startsWith("/dashboard")) return NextResponse.next();
  const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value, sessionSecret());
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
export const config = { matcher: ["/dashboard/:path*"] };
