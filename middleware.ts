import { NextResponse, type NextRequest } from "next/server";
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (!pathname.startsWith("/dashboard")) return NextResponse.next();
  const session = req.cookies.get("calmwords_session")?.value;
  if (!session) {
    const url = req.nextUrl.clone(); url.pathname = "/auth/login";
    url.searchParams.set("next", pathname); return NextResponse.redirect(url);
  }
  const role = session.split(":")[0];
  if (pathname.startsWith("/dashboard/admin") && role !== "admin")
    return NextResponse.redirect(new URL("/dashboard", req.url));
  if (pathname.startsWith("/dashboard/counselor") && role !== "counselor" && role !== "admin")
    return NextResponse.redirect(new URL("/dashboard", req.url));
  return NextResponse.next();
}
export const config = { matcher: ["/dashboard/:path*"] };
