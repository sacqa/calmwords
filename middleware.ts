import { NextResponse, type NextRequest } from "next/server";
import { readFileSync } from "node:fs";
import path from "node:path";
import { SESSION_COOKIE, verifySession } from "@/lib/session";
import { resolveSessionSecret } from "@/lib/session-secret";
import { dataDir } from "@/lib/data-dir";

/**
 * 1. Maintenance mode (admin Settings): public pages show /maintenance,
 *    but /auth/*, /dashboard/* and /api/* are NEVER locked out, and a
 *    signed-in admin can browse the whole site normally.
 * 2. Dashboard guard: HMAC-signed session cookie, role-checked.
 * Node runtime so the persisted session secret + site settings can be read.
 */
function maintenanceOn(): boolean {
  try {
    const raw = readFileSync(path.join(dataDir(), "site.json"), "utf8");
    return JSON.parse(raw)?.settings?.maintenanceEnabled === true;
  } catch { return false; }
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value, resolveSessionSecret());

  if (maintenanceOn()
    && session?.role !== "admin"
    && !pathname.startsWith("/auth")
    && !pathname.startsWith("/dashboard")
    && !pathname.startsWith("/api")
    && pathname !== "/maintenance") {
    const url = req.nextUrl.clone(); url.pathname = "/maintenance"; url.search = "";
    return NextResponse.rewrite(url);
  }

  if (!pathname.startsWith("/dashboard")) return NextResponse.next();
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
export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)"],
  runtime: "nodejs"
};
