/**
 * Admin panel service: validation schemas + CRUD dispatch for every
 * /api/admin/* resource. Routes stay thin; all logic is here so it can be
 * unit-tested. Every mutation is audit-logged inside lib/site-data (users
 * mutations are audited here). No secret values are ever returned.
 */
import { z } from "zod";
import {
  loadSiteData, updateSettings, createRow, updateRow, deleteRow,
  exportSiteData, importSiteData, siteDataStatus, appendAudit, SiteDataError,
  type Collection
} from "./site-data";
import { listUsers, adminUpdateUser, adminDeleteUser, authStatus, AuthError } from "./builtin-auth";
import { hasSupabase, hasStripe, hasResend } from "./config";
import {
  adminPaymentView, updatePayPalConfig, updateBankConfig, updateBankExpiryDays,
  availablePaymentMethods, isValidIban, resolvePayPal
} from "./payment-config";
import { patchOrder, findOrderById } from "./site-data";
import { refundCapture } from "./paypal";
import { runtimeStore } from "./store";

const slug = z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens").max(100);
const strList = z.array(z.string().trim().min(1).max(200)).max(50);

export const settingsSchema = z.object({
  siteName: z.string().trim().min(1).max(80),
  tagline: z.string().trim().max(160),
  contactEmail: z.union([z.literal(""), z.string().trim().email().max(254)]),
  announcementEnabled: z.boolean(),
  announcementText: z.string().trim().max(300),
  heroHeading: z.string().trim().min(1).max(200),
  heroSubheading: z.string().trim().max(500),
  footerText: z.string().trim().max(600),
  maintenanceEnabled: z.boolean(),
  maintenanceMessage: z.string().trim().max(500)
}).partial();

export const planSchema = z.object({
  slug, region: z.enum(["us", "uk"]), name: z.string().trim().min(1).max(80),
  price: z.number().min(0).max(100000), currency: z.enum(["USD", "GBP"]),
  periodLabel: z.string().trim().min(1).max(40), days: z.number().int().min(1).max(366),
  replyRhythm: z.string().trim().max(200), features: strList,
  active: z.boolean(), featured: z.boolean(), sort: z.number().int().min(0).max(999)
});

export const counselorSchema = z.object({
  slug, name: z.string().trim().min(1).max(120), region: z.enum(["us", "uk"]),
  title: z.string().trim().max(160), credentials: z.string().trim().max(300),
  license: z.string().trim().max(300),
  specialties: strList, languages: strList, jurisdictions: strList,
  replyWindow: z.string().trim().max(200), workingDays: z.string().trim().max(200),
  approach: z.string().trim().max(1000), bio: z.string().trim().max(4000),
  gender: z.enum(["female", "male", "nonbinary"]),
  capacity: z.number().int().min(0).max(500), activeClients: z.number().int().min(0).max(500),
  credentialExpires: z.string().trim().max(40), verifiedOn: z.string().trim().max(40),
  photoUrl: z.union([z.literal(""), z.string().trim().url().max(500)]),
  verified: z.boolean(), active: z.boolean()
});

export const postSchema = z.object({
  slug, title: z.string().trim().min(1).max(200),
  excerpt: z.string().trim().max(600), body: z.string().max(60000),
  region: z.enum(["us", "uk", "both"]), status: z.enum(["draft", "published"]),
  author: z.string().trim().max(160), clinicalReviewer: z.string().trim().max(160),
  seoTitle: z.string().trim().max(200), seoDescription: z.string().trim().max(400)
});

export const faqSchema = z.object({
  question: z.string().trim().min(1).max(300), answer: z.string().trim().min(1).max(4000),
  region: z.enum(["us", "uk", "both"]), sort: z.number().int().min(0).max(999), active: z.boolean()
});

export const blockSchema = z.object({
  key: z.string().trim().regex(/^[a-z0-9]+(?:[.-][a-z0-9]+)*$/).max(100),
  title: z.string().trim().max(200), body: z.string().max(20000)
});

export const paypalPatchSchema = z.object({
  enabled: z.boolean().optional(),
  mode: z.enum(["sandbox", "live"]).optional(),
  clientId: z.string().trim().max(200).optional(),
  clientSecret: z.string().trim().max(500).optional(),
  webhookId: z.string().trim().max(200).optional(),
  disconnect: z.boolean().optional()
});
export const bankPatchSchema = z.object({
  enabled: z.boolean().optional(),
  bankName: z.string().trim().max(160).optional(),
  accountTitle: z.string().trim().max(160).optional(),
  iban: z.string().trim().max(60).optional(),
  accountNumber: z.string().trim().max(60).optional(),
  swift: z.string().trim().max(20).optional(),
  routingCode: z.string().trim().max(30).optional(),
  currencyNote: z.string().trim().max(200).optional(),
  instructions: z.string().trim().max(2000).optional()
}).refine(v => !v.iban || isValidIban(v.iban), "That IBAN does not pass the IBAN checksum — please check it.");
export const orderPatchSchema = z.object({
  status: z.enum(["pending", "pending_payment", "paid", "cancelled", "refunded", "failed"]).optional(),
  adminNote: z.string().trim().max(1000).optional(),
  refundViaPayPal: z.boolean().optional()
}).refine(v => v.status !== undefined || v.adminNote !== undefined, "Nothing to update.");

export const waitlistPatchSchema = z.object({ status: z.enum(["new", "contacted", "closed"]) });
export const ticketPatchSchema = z.object({ status: z.enum(["new", "in-progress", "closed"]) });
export const userPatchSchema = z.object({
  role: z.enum(["customer", "counselor", "admin"]).optional(),
  disabled: z.boolean().optional()
}).refine(v => v.role !== undefined || v.disabled !== undefined, "Nothing to update.");

const collectionSchemas: Record<string, z.ZodTypeAny> = {
  plans: planSchema, counselors: counselorSchema, posts: postSchema,
  faqs: faqSchema, blocks: blockSchema
};
export const CRUD_COLLECTIONS = Object.keys(collectionSchemas);
export const STATUS_COLLECTIONS: Record<string, z.ZodTypeAny> = {
  waitlist: waitlistPatchSchema, tickets: ticketPatchSchema
};

function parse<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new SiteDataError(400, result.error.issues[0]?.message || "Please check the form fields.");
  }
  return result.data;
}

export async function adminOverview() {
  const d = await loadSiteData();
  const users = await listUsers().catch(() => []);
  const [auth, site] = await Promise.all([authStatus(), siteDataStatus()]);
  return {
    counts: {
      users: users.length,
      admins: users.filter(u => u.role === "admin").length,
      counselors: d.counselors.length,
      verifiedCounselors: d.counselors.filter(c => c.verified && c.active).length,
      plans: d.plans.length,
      posts: d.posts.length,
      publishedPosts: d.posts.filter(p => p.status === "published").length,
      faqs: d.faqs.length,
      blocks: d.blocks.length,
      waitlist: d.waitlist.length,
      tickets: d.tickets.length,
      openTickets: d.tickets.filter(t => t.status !== "closed").length,
      orders: d.orders.length
    },
    system: {
      authMode: auth.mode, authPersistent: auth.persistent, siteDataPersistent: site.persistent,
      integrations: { supabase: hasSupabase(), paypal: (await availablePaymentMethods()).paypal, stripe: hasStripe(), resend: hasResend() },
      payments: await availablePaymentMethods(),
      maintenanceEnabled: d.settings.maintenanceEnabled
    },
    settings: d.settings
  };
}

export async function adminList(resource: string): Promise<unknown> {
  const d = await loadSiteData();
  switch (resource) {
    case "overview": return adminOverview();
    case "settings": return { settings: d.settings };
    case "payments": return { payments: await adminPaymentView() };
    case "users": return { users: await listUsers() };
    case "audit": return { audit: d.audit };
    case "orders": {
      const merged = [...d.orders];
      for (const p of runtimeStore.payments) {
        if (!merged.some(o => o.orderId === p.orderId)) {
          merged.push({ id: `runtime-${p.orderId}`, provider: p.provider, orderId: p.orderId,
            captureId: p.captureId, planId: p.planId, region: p.region,
            amountCents: p.amountCents, currency: p.currency, status: p.status, createdAt: p.createdAt,
            method: p.method || p.provider, customerEmail: p.customerEmail || "",
            planName: p.planName || "", counselorSlug: p.counselorSlug || "", reference: p.reference || "" });
        }
      }
      return { orders: merged.sort((a, b) => b.createdAt.localeCompare(a.createdAt)) };
    }
    case "backup": return { backup: await exportSiteData() };
    default:
      if ([...CRUD_COLLECTIONS, "waitlist", "tickets"].includes(resource)) {
        return { [resource]: d[resource as Collection] };
      }
      throw new SiteDataError(404, "Unknown admin resource.");
  }
}

export async function adminCreate(resource: string, body: unknown, actor: string): Promise<unknown> {
  if (resource === "backup") {
    const data = await importSiteData(body, actor);
    return { ok: true, counts: { plans: data.plans.length, posts: data.posts.length, counselors: data.counselors.length } };
  }
  const schema = collectionSchemas[resource];
  if (!schema) throw new SiteDataError(404, "Unknown admin resource.");
  const input = parse(schema, body) as Record<string, unknown>;
  if (resource === "posts") {
    const now = new Date().toISOString();
    input.createdAt = now; input.updatedAt = now;
  }
  const row = await createRow(resource as Collection, input, actor);
  return { [resource.slice(0, -1)]: row };
}

export async function adminUpdate(resource: string, id: string, body: unknown, actor: string): Promise<unknown> {
  if (resource === "payments") {
    if (id === "paypal") {
      await updatePayPalConfig(parse(paypalPatchSchema, body), actor);
    } else if (id === "bank") {
      const raw = (body || {}) as Record<string, unknown>;
      const { bankOrderExpiryDays, ...bankPatch } = raw;
      await updateBankConfig(parse(bankPatchSchema, bankPatch), actor);
      if (bankOrderExpiryDays !== undefined) {
        const days = Number(bankOrderExpiryDays);
        if (!Number.isFinite(days) || days < 1 || days > 30)
          throw new SiteDataError(400, "Bank-transfer expiry must be between 1 and 30 days.");
        await updateBankExpiryDays(days, actor);
      }
    } else {
      throw new SiteDataError(404, "Unknown payment section.");
    }
    return { payments: await adminPaymentView() };
  }
  if (resource === "orders") {
    const patch = parse(orderPatchSchema, body);
    const order = await findOrderById(id);
    if (!order) throw new SiteDataError(404, "Order not found.");
    let note = patch.adminNote;
    if (patch.status === "refunded" && patch.refundViaPayPal) {
      if ((order.method || order.provider) !== "paypal" || !order.captureId)
        throw new SiteDataError(400, "This order has no PayPal capture to refund. Refund it in your bank/PayPal dashboard and mark it refunded here.");
      const creds = await resolvePayPal();
      if (!creds) throw new SiteDataError(503, "PayPal is not connected, so the refund cannot be sent from here.");
      try {
        const refund = await refundCapture(order.captureId, creds);
        note = `${note ? `${note} ` : ""}PayPal refund ${refund.id} (${refund.status}).`;
      } catch {
        throw new SiteDataError(502, "PayPal refused the refund. Check the PayPal dashboard — the order was not changed.");
      }
    }
    const updated = await patchOrder(id, {
      ...(patch.status ? { status: patch.status } : {}),
      ...(patch.status === "paid" ? { paidAt: new Date().toISOString() } : {}),
      ...(note !== undefined ? { adminNote: note } : {})
    }, actor, "orders.update");
    return { order: updated };
  }
  if (resource === "settings") {
    const patch = parse(settingsSchema, body);
    return { settings: await updateSettings(patch, actor) };
  }
  if (resource === "users") {
    const patch = parse(userPatchSchema, body);
    try {
      const user = await adminUpdateUser(id, patch, actor);
      await appendAudit(actor, "users.update", `${user.email} role=${user.role} disabled=${user.disabled}`);
      return { user };
    } catch (e) {
      if (e instanceof AuthError) throw new SiteDataError(e.status, e.message);
      throw e;
    }
  }
  const schema = collectionSchemas[resource] || STATUS_COLLECTIONS[resource];
  if (!schema) throw new SiteDataError(404, "Unknown admin resource.");
  const patch = parse((schema as z.ZodObject<z.ZodRawShape>).partial(), body) as Record<string, unknown>;
  if (resource === "posts") patch.updatedAt = new Date().toISOString();
  const row = await updateRow(resource as Collection, id, patch, actor);
  return { row };
}

export async function adminDelete(resource: string, id: string, actor: string): Promise<unknown> {
  if (resource === "users") {
    try {
      const user = await adminDeleteUser(id, actor);
      await appendAudit(actor, "users.delete", user.email);
      return { ok: true };
    } catch (e) {
      if (e instanceof AuthError) throw new SiteDataError(e.status, e.message);
      throw e;
    }
  }
  if (resource === "orders" && id.startsWith("runtime-")) {
    const orderId = id.slice("runtime-".length);
    runtimeStore.payments = runtimeStore.payments.filter(p => p.orderId !== orderId);
    return { ok: true };
  }
  if (![...CRUD_COLLECTIONS, "waitlist", "tickets", "orders"].includes(resource)) {
    throw new SiteDataError(404, "Unknown admin resource.");
  }
  await deleteRow(resource as Collection, id, actor);
  return { ok: true };
}
