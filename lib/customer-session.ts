/** Signed-in session for customer APIs (orders, bank-transfer checkout). */
import { SESSION_COOKIE, verifySession, type SessionPayload } from "./session";
import { resolveSessionSecret } from "./session-secret";
import { findUserByEmail } from "./builtin-auth";
import { hasSupabase } from "./config";

export async function sessionFromRequest(req: Request): Promise<SessionPayload | null> {
  const header = req.headers.get("cookie") || "";
  let token: string | undefined;
  for (const part of header.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === SESSION_COOKIE) token = decodeURIComponent(rest.join("="));
  }
  const session = await verifySession(token, resolveSessionSecret());
  if (!session) return null;
  if (!hasSupabase()) {
    const user = await findUserByEmail(session.email);
    if (!user || user.disabled) return null;
  }
  return session;
}
