"use client";
import { getSupabase } from "./supabase";
import { dashboardPath, type Role } from "./roles";
export type { Role };

/**
 * Auth client. Supabase Auth is primary when configured; otherwise the
 * built-in email/password API (/api/auth/register|login) is used so
 * account creation works immediately with zero setup.
 */
async function establishSession(accessToken: string): Promise<{ role: Role; redirect: string }> {
  const res = await fetch("/api/auth/session", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ accessToken })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Could not start your session. Please try again.");
  return { role: data.role as Role, redirect: data.redirect || dashboardPath(data.role as Role) };
}

async function builtinAuth(path: "/api/auth/register" | "/api/auth/login", email: string, password: string) {
  let res: Response;
  try {
    res = await fetch(path, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });
  } catch {
    throw new Error("Network problem — please check your connection and try again.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");
  return { role: data.role as Role, redirect: data.redirect || dashboardPath(data.role as Role) };
}

export async function signIn(email: string, password: string) {
  const sb = getSupabase();
  if (!sb) return builtinAuth("/api/auth/login", email, password);
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);
  if (!data.session) throw new Error("Sign-in did not return a session. Please try again.");
  return establishSession(data.session.access_token);
}

export async function signUp(email: string, password: string) {
  const sb = getSupabase();
  if (!sb) return { needsConfirmation: false, ...(await builtinAuth("/api/auth/register", email, password)) };
  const { data, error } = await sb.auth.signUp({ email, password });
  if (error) throw new Error(error.message);
  // With email confirmation enabled there is no session yet: the user must
  // confirm, then sign in. With it disabled we can start the session now.
  if (data.session) return { needsConfirmation: false, ...(await establishSession(data.session.access_token)) };
  return { needsConfirmation: true, role: "customer" as Role, redirect: "/auth/login" };
}

export async function resetPassword(email: string) {
  const sb = getSupabase();
  if (!sb) {
    throw new Error(
      "Password reset by email is not available yet. Please contact support and we will help you regain access.");
  }
  const { error } = await sb.auth.resetPasswordForEmail(email);
  if (error) throw new Error(error.message);
}

export async function signOut() {
  const sb = getSupabase(); if (sb) await sb.auth.signOut();
  await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
}
