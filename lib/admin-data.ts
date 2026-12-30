/** Server-only dashboard data. Returns null when Supabase is not configured,
 *  so pages render honest empty states instead of invented figures. */
import { serviceClient } from "./supabase-server";

async function count(table: string): Promise<number | null> {
  const sb = serviceClient(); if (!sb) return null;
  const { count: n, error } = await sb.from(table).select("*", { count: "exact", head: true });
  return error ? null : (n ?? 0);
}
export async function adminCounts() {
  const [customers, counselors, payments, tickets] = await Promise.all([
    count("profiles"), count("counselors"), count("payments"), count("support_tickets")]);
  if (customers === null && counselors === null && payments === null) return null;
  return { customers: customers ?? 0, counselors: counselors ?? 0, payments: payments ?? 0, tickets: tickets ?? 0 };
}
async function list<T>(table: string, columns: string, order = "created_at"): Promise<T[] | null> {
  const sb = serviceClient(); if (!sb) return null;
  const { data, error } = await sb.from(table).select(columns).order(order, { ascending: false }).limit(50);
  return error ? null : ((data || []) as T[]);
}
export interface CustomerRow { email: string; region: string | null; created_at: string; }
export const listCustomers = () => list<CustomerRow>("profiles", "email, region, created_at");
export interface CounselorRow { slug: string; title: string | null; capacity: number; approved: boolean; created_at: string; }
export const listCounselors = () => list<CounselorRow>("counselors", "slug, title, capacity, approved, created_at");
export interface PaymentRow { provider: string | null; plan_id: string | null; region: string | null; amount_cents: number | null; currency: string | null; status: string | null; created_at: string; }
export const listPayments = () => list<PaymentRow>("payments", "provider, plan_id, region, amount_cents, currency, status, created_at");
export interface AuditRow { action: string; target: string | null; created_at: string; }
export const listAudit = () => list<AuditRow>("audit_logs", "action, target, created_at");
export function fmtAmount(cents: number | null, currency: string | null): string {
  if (cents === null) return "—";
  const symbol = currency === "GBP" ? "£" : currency === "USD" ? "$" : `${currency || ""} `;
  return `${symbol}${(cents / 100).toFixed(2)}`;
}
export function fmtDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
