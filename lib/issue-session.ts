import type { NextResponse } from "next/server";
import type { Role } from "./roles";
import { SESSION_COOKIE, signSession } from "./session";
import { resolveSessionSecret } from "./session-secret";

export const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

/** Issue the signed httpOnly dashboard session cookie on a response. */
export async function setSessionCookie(
  res: NextResponse, user: { id: string; email: string; role: Role }
): Promise<void> {
  const token = await signSession(
    { sub: user.id, email: user.email, role: user.role,
      exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE },
    resolveSessionSecret());
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true, sameSite: "lax", path: "/",
    maxAge: SESSION_MAX_AGE, secure: process.env.NODE_ENV === "production"
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
}
