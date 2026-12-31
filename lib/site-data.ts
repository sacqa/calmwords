/**
 * Site data layer — the admin-managed content/settings store.
 *
 * Everything the admin panel can add/edit/remove lives here: settings,
 * plans, counselors, blog posts, FAQs, content blocks, waitlist entries,
 * contact tickets, orders and the audit log. Stored as JSON in the same
 * data dir as built-in auth (AUTH_DATA_DIR / DATA_DIR, else <cwd>/data/
 * site.json), atomic tmp+rename writes behind an in-process queue, seeded
 * from the code defaults in lib/data.ts on first read. If the filesystem
 * is read-only we fall back to in-memory and report persistent:false
 * honestly (see /api/health and admin System status).
 *
 * This is the interim store until Supabase is configured for production;
 * the exported functions are the seam where a Supabase implementation can
 * be swapped in without touching pages or admin APIs.
 */
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { dataDir } from "./data-dir";
import { plans as seedPlans, faqs as seedFaqs, articles as seedArticles } from "./data";
import type { Region } from "./regions";

export interface SiteSettings {
  siteName: string; tagline: string; contactEmail: string;
  announcementEnabled: boolean; announcementText: string;
  heroHeading: string; heroSubheading: string;
  footerText: string;
  maintenanceEnabled: boolean; maintenanceMessage: string;
}
export interface SitePlan {
  id: string; slug: string; region: Region; name: string;
  price: number; currency: "USD" | "GBP"; periodLabel: string; days: number;
  replyRhythm: string; features: string[];
  active: boolean; featured: boolean; sort: number;
}
export interface SiteCounselor {
  id: string; slug: string; name: string; region: Region; title: string;
  credentials: string; license: string;
  specialties: string[]; languages: string[]; jurisdictions: string[];
  replyWindow: string; workingDays: string; approach: string; bio: string;
  gender: "female" | "male" | "nonbinary";
  capacity: number; activeClients: number;
  credentialExpires: string; verifiedOn: string;
  photoUrl: string; verified: boolean; active: boolean;
}
export interface SitePost {
  id: string; slug: string; title: string; excerpt: string; body: string;
  region: Region | "both"; status: "draft" | "published";
  author: string; clinicalReviewer: string;
  seoTitle: string; seoDescription: string;
  createdAt: string; updatedAt: string;
}
export interface SiteFaq {
  id: string; question: string; answer: string;
  region: Region | "both"; sort: number; active: boolean;
}
export interface ContentBlock { id: string; key: string; title: string; body: string; }
export interface WaitlistEntry {
  id: string; email: string; region: string; note: string;
  status: "new" | "contacted" | "closed"; createdAt: string;
}
export interface Ticket {
  id: string; name: string; email: string; topic: string; message: string;
  status: "new" | "in-progress" | "closed"; createdAt: string;
}
export interface SiteOrder {
  id: string; provider: string; orderId: string; captureId: string | null;
  planId: string; region: string; amountCents: number; currency: string;
  status: string; createdAt: string;
  /** "paypal" | "bank_transfer" (older rows: provider). */
  method?: string;
  customerEmail?: string;
  planName?: string;
  counselorSlug?: string;
  /** Bank-transfer payment reference the customer quotes (CW-XXXXXXXX). */
  reference?: string;
  /** Customer-submitted transfer proof note/reference (text only). */
  proofNote?: string;
  adminNote?: string;
  expiresAt?: string;
  paidAt?: string;
  updatedAt?: string;
}
export interface AuditEntry {
  id: string; actor: string; action: string; target: string; at: string;
}
export interface SiteData {
  version: 1;
  settings: SiteSettings;
  plans: SitePlan[]; counselors: SiteCounselor[]; posts: SitePost[];
  faqs: SiteFaq[]; blocks: ContentBlock[];
  waitlist: WaitlistEntry[]; tickets: Ticket[]; orders: SiteOrder[];
  audit: AuditEntry[];
}
export type Collection = "plans" | "counselors" | "posts" | "faqs" | "blocks" | "waitlist" | "tickets" | "orders";

export const defaultSettings: SiteSettings = {
  siteName: "CalmWords",
  tagline: "A quiet room, in writing",
  contactEmail: "",
  announcementEnabled: false,
  announcementText: "",
  heroHeading: "Sometimes it's easier to write than to talk.",
  heroSubheading: "Connect with a professional counselor through private messages. No calls. No camera. Just your words, at your own pace.",
  footerText: "CalmWords is onboarding verified counselors; matching opens once they are approved, and nobody is charged before then. Legal and clinical copy is draft pending qualified review.",
  maintenanceEnabled: false,
  maintenanceMessage: "We are doing a little maintenance and will be back shortly. If you need urgent help, please use the crisis resources for your country."
};

export function seedSiteData(): SiteData {
  const now = new Date().toISOString();
  const plans: SitePlan[] = [];
  for (const region of ["us", "uk"] as Region[]) {
    seedPlans.forEach((p, i) => plans.push({
      id: randomUUID(), slug: p.id, region, name: p.name,
      price: p.price[region], currency: region === "us" ? "USD" : "GBP",
      periodLabel: p.days === 7 ? "7 days" : "month", days: p.days,
      replyRhythm: p.replyRhythm, features: [...p.features],
      active: true, featured: i === 1, sort: i + 1
    }));
  }
  return {
    version: 1,
    settings: { ...defaultSettings },
    plans,
    counselors: [],
    posts: seedArticles.map(a => ({
      id: randomUUID(), slug: a.slug, title: a.title, excerpt: a.summary,
      body: a.outline.map(o => `## ${o}\n\nDraft outline only — to be written, referenced from real sources, and clinically reviewed before publication.`).join("\n\n"),
      region: a.region, status: "draft" as const, author: a.author,
      clinicalReviewer: a.clinicalReviewer, seoTitle: a.title, seoDescription: a.summary,
      createdAt: now, updatedAt: now
    })),
    faqs: seedFaqs.map((f, i) => ({
      id: randomUUID(), question: f.q, answer: f.a, region: "both" as const, sort: i + 1, active: true
    })),
    blocks: [
      { id: randomUUID(), key: "home.how-it-works", title: "How it works",
        body: "Tell us what you need, choose an eligible counselor and plan, start messaging, and receive thoughtful replies in their published working hours." },
      { id: randomUUID(), key: "home.cta", title: "Your first message can be one honest sentence.", body: "" },
      { id: randomUUID(), key: "about", title: "About CalmWords",
        body: "A quiet room, in writing — built for people who think best on the page.\n\nWhy text? Many people freeze on camera or cannot speak freely at home. Writing slows things down, leaves a record you own, and fits around real life.\n\nWhat we will not do: no invented testimonials, ratings, patient counts or accreditations. No AI-written counseling replies. No dark patterns around cancelling.\n\nWhere we are: CalmWords is being built for adults in the United States and United Kingdom, with regional eligibility, pricing and crisis resources from day one." },
      { id: randomUUID(), key: "how-it-works", title: "How It Works",
        body: "Four unhurried steps from first thought to thoughtful reply.\n\n1. Tell us what you need — a short questionnaire covers age, current location, language, concerns and preferences. It does not diagnose anything, and answers are never sent to advertising platforms.\n\n2. Choose an eligible counselor and plan — eligibility for your location is checked before ranking. No eligible match means a waitlist, and no charge.\n\n3. Start messaging — write any time during an active plan. Your words wait safely until your counselor is working.\n\n4. Receive thoughtful replies — replies arrive within published working hours, never promised instantly. You can change counselor, pause or cancel from your dashboard." }
    ],
    waitlist: [], tickets: [], orders: [], audit: []
  };
}

/* ---------- store ---------- */

interface Store { data: SiteData | null; persistent: boolean | null; queue: Promise<unknown>; }
const g = globalThis as unknown as { __calmwordsSiteData?: Store };
const store: Store = g.__calmwordsSiteData ?? (g.__calmwordsSiteData = { data: null, persistent: null, queue: Promise.resolve() });

function siteFile(): string { return path.join(dataDir(), "site.json"); }

function normalize(raw: Partial<SiteData>): SiteData {
  const seed = seedSiteData();
  return {
    version: 1,
    settings: { ...seed.settings, ...(raw.settings || {}) },
    plans: Array.isArray(raw.plans) ? raw.plans : seed.plans,
    counselors: Array.isArray(raw.counselors) ? raw.counselors : [],
    posts: Array.isArray(raw.posts) ? raw.posts : seed.posts,
    faqs: Array.isArray(raw.faqs) ? raw.faqs : seed.faqs,
    blocks: Array.isArray(raw.blocks) ? raw.blocks : seed.blocks,
    waitlist: Array.isArray(raw.waitlist) ? raw.waitlist : [],
    tickets: Array.isArray(raw.tickets) ? raw.tickets : [],
    orders: Array.isArray(raw.orders) ? raw.orders : [],
    audit: Array.isArray(raw.audit) ? raw.audit : []
  };
}

export async function loadSiteData(): Promise<SiteData> {
  if (store.data) return store.data;
  let data: SiteData | null = null;
  try {
    await mkdir(dataDir(), { recursive: true });
    try {
      data = normalize(JSON.parse(await readFile(siteFile(), "utf8")) as Partial<SiteData>);
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
    }
    store.persistent = true;
  } catch {
    store.persistent = false;
  }
  store.data = data ?? seedSiteData();
  if (store.persistent && !data) await persist();
  return store.data;
}

async function persist(): Promise<void> {
  if (!store.persistent || !store.data) return;
  const file = siteFile();
  const tmp = `${file}.tmp-${process.pid}-${Date.now()}`;
  try {
    await writeFile(tmp, JSON.stringify(store.data, null, 2), { mode: 0o600 });
    await rename(tmp, file);
  } catch {
    store.persistent = false;
  }
}

function withLock<T>(fn: () => Promise<T>): Promise<T> {
  const run = store.queue.then(fn, fn);
  store.queue = run.then(() => {}, () => {});
  return run;
}

/** Test hook: drop the in-memory cache so a fresh data dir is re-read. */
export function __resetSiteStoreForTests(): void {
  store.data = null; store.persistent = null; store.queue = Promise.resolve();
}

export async function siteDataStatus(): Promise<{ persistent: boolean }> {
  await loadSiteData();
  return { persistent: store.persistent === true };
}

/* ---------- reads used by the public site ---------- */

export async function getSettings(): Promise<SiteSettings> {
  return (await loadSiteData()).settings;
}
export async function listPlans(region?: Region, activeOnly = false): Promise<SitePlan[]> {
  const d = await loadSiteData();
  return d.plans
    .filter(p => (!region || p.region === region) && (!activeOnly || p.active))
    .sort((a, b) => a.region.localeCompare(b.region) || a.sort - b.sort);
}
export async function findPlan(region: Region, slug: string): Promise<SitePlan | undefined> {
  const d = await loadSiteData();
  return d.plans.find(p => p.region === region && p.slug === slug && p.active);
}
export async function listPublicCounselors(region?: Region): Promise<SiteCounselor[]> {
  const d = await loadSiteData();
  return d.counselors.filter(c => c.verified && c.active && (!region || c.region === region));
}
export async function findPublicCounselor(region: Region, slug: string): Promise<SiteCounselor | undefined> {
  return (await listPublicCounselors(region)).find(c => c.slug === slug);
}
export async function listPublishedPosts(region?: Region): Promise<SitePost[]> {
  const d = await loadSiteData();
  return d.posts.filter(p => p.status === "published" && (!region || p.region === "both" || p.region === region));
}
export async function findPublishedPost(slug: string): Promise<SitePost | undefined> {
  return (await listPublishedPosts()).find(p => p.slug === slug);
}
export async function listPublicFaqs(region?: Region): Promise<SiteFaq[]> {
  const d = await loadSiteData();
  return d.faqs.filter(f => f.active && (!region || f.region === "both" || f.region === region))
    .sort((a, b) => a.sort - b.sort);
}
export async function getBlock(key: string): Promise<ContentBlock | undefined> {
  const d = await loadSiteData();
  return d.blocks.find(b => b.key === key);
}

/* ---------- mutations (admin + public forms) ---------- */

export class SiteDataError extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}

function audit(d: SiteData, actor: string, action: string, target: string): void {
  d.audit.unshift({ id: randomUUID(), actor, action, target, at: new Date().toISOString() });
  d.audit = d.audit.slice(0, 500);
}

export async function updateSettings(patch: Partial<SiteSettings>, actor: string): Promise<SiteSettings> {
  return withLock(async () => {
    const d = await loadSiteData();
    d.settings = { ...d.settings, ...patch };
    audit(d, actor, "settings.update", Object.keys(patch).join(", "));
    await persist();
    return d.settings;
  });
}

type Row = { id: string } & Record<string, unknown>;

function checkUnique(d: SiteData, collection: Collection, row: Row, excludeId?: string): void {
  const rows = d[collection] as unknown as Row[];
  if (collection === "posts" && rows.some(r => r.slug === row.slug && r.id !== excludeId))
    throw new SiteDataError(409, "A blog post with this slug already exists.");
  if (collection === "counselors" && rows.some(r => r.slug === row.slug && r.id !== excludeId))
    throw new SiteDataError(409, "A counselor with this slug already exists.");
  if (collection === "plans" && rows.some(r => r.slug === row.slug && r.region === row.region && r.id !== excludeId))
    throw new SiteDataError(409, "A plan with this slug already exists for that region.");
  if (collection === "blocks" && rows.some(r => r.key === row.key && r.id !== excludeId))
    throw new SiteDataError(409, "A content block with this key already exists.");
}

export async function createRow<T extends object>(collection: Collection, input: T, actor: string): Promise<T & { id: string }> {
  return withLock(async () => {
    const d = await loadSiteData();
    const row = { ...input, id: randomUUID() } as T & { id: string };
    checkUnique(d, collection, row as unknown as Row);
    (d[collection] as unknown as Row[]).push(row as unknown as Row);
    audit(d, actor, `${collection}.create`, String((row as Row).slug || (row as Row).key || (row as Row).name || (row as Row).email || row.id));
    await persist();
    return row;
  });
}

export async function updateRow<T extends object>(collection: Collection, id: string, patch: Partial<T>, actor: string): Promise<T & { id: string }> {
  return withLock(async () => {
    const d = await loadSiteData();
    const rows = d[collection] as unknown as Row[];
    const idx = rows.findIndex(r => r.id === id);
    if (idx < 0) throw new SiteDataError(404, "Not found.");
    const merged = { ...rows[idx], ...patch, id } as Row;
    checkUnique(d, collection, merged, id);
    rows[idx] = merged;
    audit(d, actor, `${collection}.update`, String(merged.slug || merged.key || merged.name || merged.email || id));
    await persist();
    return merged as T & { id: string };
  });
}

export async function deleteRow(collection: Collection, id: string, actor: string): Promise<void> {
  return withLock(async () => {
    const d = await loadSiteData();
    const rows = d[collection] as unknown as Row[];
    const idx = rows.findIndex(r => r.id === id);
    if (idx < 0) throw new SiteDataError(404, "Not found.");
    const [removed] = rows.splice(idx, 1);
    audit(d, actor, `${collection}.delete`, String(removed.slug || removed.key || removed.name || removed.email || id));
    await persist();
  });
}

export async function addWaitlistEntry(email: string, region: string, note = ""): Promise<WaitlistEntry> {
  return withLock(async () => {
    const d = await loadSiteData();
    const existing = d.waitlist.find(w => w.email === email && w.region === region && w.status !== "closed");
    if (existing) return existing;
    const entry: WaitlistEntry = { id: randomUUID(), email, region, note, status: "new", createdAt: new Date().toISOString() };
    d.waitlist.unshift(entry);
    await persist();
    return entry;
  });
}

export async function addTicket(input: Omit<Ticket, "id" | "status" | "createdAt">): Promise<Ticket> {
  return withLock(async () => {
    const d = await loadSiteData();
    const ticket: Ticket = { ...input, id: randomUUID(), status: "new", createdAt: new Date().toISOString() };
    d.tickets.unshift(ticket);
    await persist();
    return ticket;
  });
}

export async function recordSiteOrder(order: Omit<SiteOrder, "id">): Promise<SiteOrder> {
  return withLock(async () => {
    const d = await loadSiteData();
    const existing = d.orders.find(o => o.orderId === order.orderId);
    if (existing) {
      // Capture/webhook confirming an order we created as pending: upgrade
      // it in place instead of leaving a stale pending row.
      if (order.status === "paid" && existing.status !== "paid") {
        existing.status = "paid";
        existing.captureId = order.captureId ?? existing.captureId;
        existing.paidAt = new Date().toISOString();
        existing.updatedAt = existing.paidAt;
        await persist();
      }
      return existing;
    }
    const row: SiteOrder = { ...order, id: randomUUID() };
    d.orders.unshift(row);
    await persist();
    return row;
  });
}

export async function findOrderById(id: string): Promise<SiteOrder | undefined> {
  return (await loadSiteData()).orders.find(o => o.id === id);
}

export async function listOrdersForEmail(email: string): Promise<SiteOrder[]> {
  const d = await loadSiteData();
  return d.orders
    .filter(o => (o.customerEmail || "").toLowerCase() === email.toLowerCase())
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** Patch one order (admin actions, customer proof note). Audit optional. */
export async function patchOrder(
  id: string, patch: Partial<SiteOrder>, actor?: string, action?: string
): Promise<SiteOrder> {
  return withLock(async () => {
    const d = await loadSiteData();
    const row = d.orders.find(o => o.id === id);
    if (!row) throw new SiteDataError(404, "Order not found.");
    Object.assign(row, patch, { id: row.id, updatedAt: new Date().toISOString() });
    if (actor && action) audit(d, actor, action, `${row.reference || row.orderId} status=${row.status}`);
    await persist();
    return row;
  });
}

/* ---------- backup export / import (never includes users/passwords) ---------- */

export async function exportSiteData(): Promise<SiteData> {
  const d = await loadSiteData();
  const copy = JSON.parse(JSON.stringify(d)) as SiteData & Record<string, unknown>;
  // Payment credentials live in payments.json (never exported). Strip any
  // such keys defensively in case an old/foreign backup shape sneaks in.
  delete copy.payments;
  delete copy.paymentConfig;
  return copy;
}

export async function importSiteData(raw: unknown, actor: string): Promise<SiteData> {
  if (!raw || typeof raw !== "object") throw new SiteDataError(400, "Backup file is not valid JSON data.");
  const candidate = raw as Partial<SiteData>;
  for (const key of ["plans", "counselors", "posts", "faqs", "blocks", "waitlist", "tickets", "orders"] as const) {
    if (candidate[key] !== undefined && !Array.isArray(candidate[key]))
      throw new SiteDataError(400, `Backup field "${key}" must be a list.`);
  }
  if (candidate.settings !== undefined && (typeof candidate.settings !== "object" || candidate.settings === null))
    throw new SiteDataError(400, "Backup field \"settings\" must be an object.");
  return withLock(async () => {
    const d = await loadSiteData();
    // A backup can never overwrite payment credentials (separate store).
    delete (candidate as Record<string, unknown>).payments;
    delete (candidate as Record<string, unknown>).paymentConfig;
    const next = normalize(candidate);
    // Import never touches user accounts/passwords (they live in users.json,
    // which is not part of this backup at all).
    next.audit = d.audit;
    store.data = next;
    audit(next, actor, "backup.import", "site data restored from backup");
    await persist();
    return next;
  });
}

/** Append an audit entry for mutations outside this store (e.g. users). */
export async function appendAudit(actor: string, action: string, target: string): Promise<void> {
  return withLock(async () => {
    const d = await loadSiteData();
    audit(d, actor, action, target);
    await persist();
  });
}
