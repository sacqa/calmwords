"use client";
import { getSupabase } from "./supabase";
import { config } from "./config";
export type Role = "customer" | "counselor" | "admin";
export const SESSION_COOKIE = "calmwords_session";
export const ACCOUNTS_NOT_OPEN = "Accounts are not open yet. Registration opens once verified counselors are onboarded.";
function setSession(role: Role, email: string) {
  document.cookie = `${SESSION_COOKIE}=${role}:${encodeURIComponent(email)}; path=/; max-age=${60*60*24*7}; samesite=lax`;
  localStorage.setItem("calmwords_user", JSON.stringify({ role, email }));
}
export function currentUser(): { role: Role; email: string } | null {
  try { const raw = localStorage.getItem("calmwords_user"); return raw ? JSON.parse(raw) : null; } catch { return null; }
}
export async function signIn(email: string, password: string, role: Role) {
  const sb = getSupabase();
  if (sb) { const { error } = await sb.auth.signInWithPassword({ email, password }); if (error) throw error; }
  else if (!config.demoMode) throw new Error(ACCOUNTS_NOT_OPEN);
  // Demo adapter (only when NEXT_PUBLIC_DEMO_MODE=true): local sign-in.
  // Real role comes from the profiles table in production.
  setSession(role, email); return { demo: !sb, role, email };
}
export async function signUp(email: string, password: string) {
  const sb = getSupabase();
  if (sb) { const { error } = await sb.auth.signUp({ email, password }); if (error) throw error; }
  else if (!config.demoMode) throw new Error(ACCOUNTS_NOT_OPEN);
  setSession("customer", email); return { demo: !sb };
}
export async function resetPassword(email: string) {
  const sb = getSupabase();
  if (sb) { const { error } = await sb.auth.resetPasswordForEmail(email); if (error) throw error; }
  else if (!config.demoMode) throw new Error(ACCOUNTS_NOT_OPEN);
  return { demo: !sb };
}
export async function signOut() {
  const sb = getSupabase(); if (sb) await sb.auth.signOut();
  document.cookie = `${SESSION_COOKIE}=; path=/; max-age=0`; localStorage.removeItem("calmwords_user");
}
