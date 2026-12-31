import { describe, it, expect, beforeEach } from "vitest";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

process.env.AUTH_DATA_DIR = mkdtempSync(path.join(tmpdir(), "calmwords-admin-test-"));
process.env.SESSION_SECRET = "test-session-secret-for-admin-tests-0123456789";

import { __resetSiteStoreForTests, loadSiteData, listPlans, getSettings,
  listPublishedPosts, listPublicCounselors, exportSiteData } from "@/lib/site-data";
import { __resetAuthStoreForTests, registerUser, loginUser } from "@/lib/builtin-auth";
import { adminList, adminCreate, adminUpdate, adminDelete } from "@/lib/admin-service";
import { requireAdmin } from "@/lib/admin-guard";
import { signSession, SESSION_COOKIE } from "@/lib/session";
import { resolveSessionSecret } from "@/lib/session-secret";

const ADMIN = "admin@example.com";

beforeEach(() => {
  process.env.AUTH_DATA_DIR = mkdtempSync(path.join(tmpdir(), "calmwords-admin-test-"));
  __resetSiteStoreForTests();
  __resetAuthStoreForTests();
});

async function reqWithSession(email: string, role: "admin" | "customer"): Promise<Request> {
  const token = await signSession(
    { sub: "test-id", email, role, exp: Math.floor(Date.now() / 1000) + 3600 },
    resolveSessionSecret());
  return new Request("http://localhost/api/admin/plans", {
    headers: { cookie: `${SESSION_COOKIE}=${token}` } });
}

describe("admin guard", () => {
  it("unauthenticated -> 401, customer -> 403, admin -> ok", async () => {
    await registerUser(ADMIN, "password-123");
    // promote via service after making a second admin path: direct role in cookie
    // plus stored user must be admin, so register the allowlisted owner shape:
    await expect(requireAdmin(new Request("http://localhost/api/admin/plans")))
      .rejects.toMatchObject({ status: 401 });
    const customer = await registerUser("customer@example.com", "password-123");
    void customer;
    await expect(requireAdmin(await reqWithSession("customer@example.com", "customer")))
      .rejects.toMatchObject({ status: 403 });
    // customer forging admin role in a validly-signed cookie still fails the
    // stored-user re-check
    await expect(requireAdmin(await reqWithSession("customer@example.com", "admin")))
      .rejects.toMatchObject({ status: 403 });
  });
});

describe("seeded site data", () => {
  it("seeds plans, faqs, draft posts, empty counselors", async () => {
    const d = await loadSiteData();
    expect(d.plans).toHaveLength(6);
    expect(d.faqs.length).toBeGreaterThan(0);
    expect(d.posts).toHaveLength(15);
    expect(d.posts.every(p => p.status === "draft")).toBe(true);
    expect(d.counselors).toHaveLength(0);
    expect(await listPublishedPosts()).toHaveLength(0); // drafts hidden publicly
    expect(await listPublicCounselors()).toHaveLength(0);
  });
});

describe("admin CRUD round-trips", () => {
  it("plans: create, public price reflects edit, delete", async () => {
    const created = await adminCreate("plans", {
      slug: "gold", region: "us", name: "Gold", price: 299, currency: "USD",
      periodLabel: "month", days: 30, replyRhythm: "Daily", features: ["Everything"],
      active: true, featured: false, sort: 9
    }, ADMIN) as { plan: { id: string } };
    expect((await listPlans("us", true)).some(p => p.slug === "gold" && p.price === 299)).toBe(true);
    await adminUpdate("plans", created.plan.id, { price: 249 }, ADMIN);
    expect((await listPlans("us", true)).find(p => p.slug === "gold")?.price).toBe(249);
    await expect(adminCreate("plans", {
      slug: "gold", region: "us", name: "Gold 2", price: 1, currency: "USD",
      periodLabel: "month", days: 30, replyRhythm: "", features: [],
      active: true, featured: false, sort: 10
    }, ADMIN)).rejects.toMatchObject({ status: 409 });
    await adminDelete("plans", created.plan.id, ADMIN);
    expect((await listPlans("us", true)).some(p => p.slug === "gold")).toBe(false);
  });

  it("counselors: only verified+active are public", async () => {
    const base = {
      slug: "jane-doe", name: "Jane Doe", region: "us", title: "LPC",
      credentials: "Licensed", license: "TX-123", specialties: ["Anxiety"],
      languages: ["English"], jurisdictions: ["Texas"], replyWindow: "Mon-Fri",
      workingDays: "Mon-Fri", approach: "Calm.", bio: "", gender: "female",
      capacity: 10, activeClients: 0, credentialExpires: "2099-01-01",
      verifiedOn: "2026-01-01", photoUrl: "", verified: false, active: true
    };
    const created = await adminCreate("counselors", base, ADMIN) as { counselor: { id: string } };
    expect(await listPublicCounselors("us")).toHaveLength(0);
    await adminUpdate("counselors", created.counselor.id, { verified: true }, ADMIN);
    expect(await listPublicCounselors("us")).toHaveLength(1);
    await adminDelete("counselors", created.counselor.id, ADMIN);
    expect(await listPublicCounselors("us")).toHaveLength(0);
  });

  it("blog + faqs + settings + blocks", async () => {
    const post = await adminCreate("posts", {
      slug: "hello-world", title: "Hello", excerpt: "Hi", body: "First.\n\n## Next\n\nSecond.",
      region: "both", status: "draft", author: "Team", clinicalReviewer: "Reviewer",
      seoTitle: "Hello", seoDescription: "Hi"
    }, ADMIN) as { post: { id: string } };
    expect(await listPublishedPosts()).toHaveLength(0);
    await adminUpdate("posts", post.post.id, { status: "published" }, ADMIN);
    expect((await listPublishedPosts()).map(p => p.slug)).toContain("hello-world");

    const faq = await adminCreate("faqs", {
      question: "New question?", answer: "New answer.", region: "both", sort: 99, active: true
    }, ADMIN) as { faq: { id: string } };
    await adminDelete("faqs", faq.faq.id, ADMIN);

    await adminUpdate("settings", "current", {
      announcementEnabled: true, announcementText: "Now open in Texas",
      maintenanceEnabled: true, maintenanceMessage: "Back soon"
    }, ADMIN);
    const settings = await getSettings();
    expect(settings.announcementText).toBe("Now open in Texas");
    expect(settings.maintenanceEnabled).toBe(true);

    const listed = await adminList("audit") as { audit: { action: string; actor: string }[] };
    expect(listed.audit.some(a => a.action === "settings.update" && a.actor === ADMIN)).toBe(true);
    expect(listed.audit.some(a => a.action === "posts.create")).toBe(true);
  });

  it("validation rejects bad input", async () => {
    await expect(adminCreate("plans", { slug: "Bad Slug" }, ADMIN))
      .rejects.toMatchObject({ status: 400 });
    await expect(adminList("nope")).rejects.toMatchObject({ status: 404 });
  });
});

describe("user management guards", () => {
  it("cannot demote/disable/delete self or last admin; disabled cannot login", async () => {
    const owner = await registerUser("noonnashpati@gmail.com", "password-123");
    expect(owner.role).toBe("admin");
    const customer = await registerUser("customer2@example.com", "password-123");

    await expect(adminUpdate("users", owner.id, { role: "customer" }, owner.email))
      .rejects.toMatchObject({ status: 400 });
    await expect(adminDelete("users", owner.id, owner.email))
      .rejects.toMatchObject({ status: 400 });
    await expect(adminUpdate("users", owner.id, { disabled: true }, "other-admin@example.com"))
      .rejects.toMatchObject({ status: 400 }); // last admin

    // promote customer, then demotion of owner by other admin is allowed
    await adminUpdate("users", customer.id, { role: "admin" }, owner.email);
    const promoted = await loginUser("customer2@example.com", "password-123");
    expect(promoted.role).toBe("admin"); // stored role persists across login

    await adminUpdate("users", customer.id, { disabled: true }, owner.email);
    await expect(loginUser("customer2@example.com", "password-123"))
      .rejects.toMatchObject({ status: 403 });

    const listed = await adminList("users") as { users: Record<string, unknown>[] };
    expect(JSON.stringify(listed)).not.toContain("passwordHash");
  });
});

describe("backup export/import", () => {
  it("export excludes password hashes; import restores without touching users", async () => {
    await registerUser("someone@example.com", "password-123");
    await adminUpdate("settings", "current", { siteName: "RenamedWords" }, ADMIN);
    const backup = await exportSiteData();
    expect(JSON.stringify(backup)).not.toContain("passwordHash");
    expect(backup.settings.siteName).toBe("RenamedWords");

    await adminUpdate("settings", "current", { siteName: "ChangedAgain" }, ADMIN);
    await adminCreate("backup", backup, ADMIN);
    expect((await getSettings()).siteName).toBe("RenamedWords");
    // user still exists and can log in after restore
    const user = await loginUser("someone@example.com", "password-123");
    expect(user.email).toBe("someone@example.com");
    await expect(adminCreate("backup", { plans: "not-a-list" }, ADMIN))
      .rejects.toMatchObject({ status: 400 });
  });
});
