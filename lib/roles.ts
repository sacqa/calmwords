/** Pure role mapping — shared by the session API route and tests. */
export type Role = "customer" | "counselor" | "admin";
const ADMIN_DB_ROLES = new Set(["super_admin", "operations_admin", "admin"]);
export function parseAdminEmails(raw: string | undefined): string[] {
  return (raw || "").split(",").map(e => e.trim().toLowerCase()).filter(Boolean);
}
/** Owner's admin email (already documented in README/.env.example). */
export const DEFAULT_ADMIN_EMAILS = ["noonnashpati@gmail.com"];
/** ADMIN_EMAILS allowlist, defaulting to the owner's email when unset. */
export function adminEmailsFromEnv(): string[] {
  const parsed = parseAdminEmails(process.env.ADMIN_EMAILS);
  return parsed.length ? parsed : [...DEFAULT_ADMIN_EMAILS];
}
export function resolveRole(email: string, dbRoleNames: string[], adminEmails: string[]): Role {
  if (adminEmails.includes(email.trim().toLowerCase())) return "admin";
  if (dbRoleNames.some(r => ADMIN_DB_ROLES.has(r))) return "admin";
  if (dbRoleNames.includes("counselor")) return "counselor";
  return "customer";
}
export function dashboardPath(role: Role): string {
  return role === "admin" ? "/dashboard/admin" : role === "counselor" ? "/dashboard/counselor" : "/dashboard";
}
