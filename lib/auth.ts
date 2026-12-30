"use client";
import { getSupabase } from "./supabase";
import { dashboardPath, type Role } from "./roles";
export type { Role };
export const ACCOUNTS_NOT_OPEN = "Accounts are not open yet. Registration opens once verified counselors are onboarded.";
/** Exchange the Supabase access token for the signed dashboard session cookie. */
async function establishSession(accessToken: string): Promise<{ role: Role; redirect: string }> {
  const res = await fetch("/api/auth/session", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ accessToken })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Could not start your session. Please try again.");
  return { role: data.role as Role, redirect: data.redirect || dashboardPath(data.role as Role) };
}
export async function signIn(email: string, password: string) {
  const sb = getSupabase();
  if (!sb) throw new Error(ACCOUNTS_NOT_OPEN);
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw error;
  if (!data.session) throw new Error("Sign-in did not return a session. Please try again.");
  return establishSession(data.session.access_token);
}
export async function signUp(email: string, password: string) {
  const sb = getSupabase();
  if (!sb) throw new Error(ACCOUNTS_NOT_OPEN);
  const { data, error } = await sb.auth.signUp({ email, password });
  if (error) throw error;
  // With email confirmation enabled there is no session yet: the user must
  // confirm, then sign in. With it disabled we can start the session now.
  if (data.session) return { needsConfirmation: false, ...(await establishSession(data.session.access_token)) };
  return { needsConfirmation: true, role: "customer" as Role, redirect: "/auth/login" };
}
export async function resetPassword(email: string) {
  const sb = getSupabase();
  if (!sb) throw new Error(ACCOUNTS_NOT_OPEN);
  const { error } = await sb.auth.resetPasswordForEmail(email);
  if (error) throw error;
}
export async function signOut() {
  const sb = getSupabase(); if (sb) await sb.auth.signOut();
  await fetch("/api/auth/session", { method: "DELETE" }).catch(() => {});
}
