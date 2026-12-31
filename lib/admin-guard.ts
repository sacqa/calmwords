/**
 * Admin API guard. Every /api/admin/* route runs this first:
 * no session -> 401, signed-in non-admin -> 403. When built-in auth is in
 * use the stored user is re-checked too, so a demoted/disabled/deleted
 * admin loses API access immediately instead of at cookie expiry.
 */
import { SESSION_COOKIE, verifySession, type SessionPayload } from "./session";
import { resolveSessionSecret } from "./session-secret";
import { findUserByEmail } from "./builtin-auth";
import { hasSupabase } from "./config";
import { adminEmailsFromEnv } from "./roles";

export class AdminAuthError extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}

export function sessionCookieFromRequest(req: Request): string | undefined {
  const header = req.headers.get("cookie") || "";
  for (const part of header.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === SESSION_COOKIE) return decodeURIComponent(rest.join("="));
  }
  return undefined;
}

export async function requireAdmin(req: Request): Promise<SessionPayload> {
  const session = await verifySession(sessionCookieFromRequest(req), resolveSessionSecret());
  if (!session) throw new AdminAuthError(401, "Please sign in to continue.");
  if (session.role !== "admin") throw new AdminAuthError(403, "Admin access only.");
  if (!hasSupabase()) {
    const user = await findUserByEmail(session.email);
    const allowlisted = adminEmailsFromEnv().includes(session.email.toLowerCase());
    if (!user || user.disabled || (user.role !== "admin" && !allowlisted)) {
      throw new AdminAuthError(403, "Admin access only.");
    }
  }
  return session;
}
