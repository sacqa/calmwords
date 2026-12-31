"use client";
/** Section configurations for the generic admin CRUD panel. */
import { CrudPanel, StatusPanel, type CrudConfig } from "./AdminPanel";

const yesNo = (v: unknown) => (v === true ? "Yes" : "No");
const list = (v: unknown) => (Array.isArray(v) ? v.join(", ") : "");

export const plansConfig: CrudConfig = {
  resource: "plans", title: "Plans & pricing", singular: "Plan",
  intro: "Pricing plans per region. The public pricing pages and checkout amounts use these immediately. Inactive plans disappear from the site and cannot be bought.",
  fields: [
    { name: "name", label: "Plan name" },
    { name: "slug", label: "Slug", help: "Lowercase with hyphens, e.g. standard. Unique per region." },
    { name: "region", label: "Region", type: "select", options: ["us", "uk"] },
    { name: "price", label: "Price", type: "number" },
    { name: "currency", label: "Currency", type: "select", options: ["USD", "GBP"] },
    { name: "periodLabel", label: "Period label", help: "Shown after the price, e.g. month or 7 days." },
    { name: "days", label: "Days included", type: "number" },
    { name: "sort", label: "Sort order", type: "number" },
    { name: "replyRhythm", label: "Reply rhythm line" },
    { name: "features", label: "Features (one per line)", type: "list" },
    { name: "active", label: "Active (shown + buyable)", type: "checkbox" },
    { name: "featured", label: "Featured (Most chosen)", type: "checkbox" }
  ],
  columns: [
    { label: "Plan", value: r => `${String(r.name)} (${String(r.slug)})` },
    { label: "Region", value: r => String(r.region).toUpperCase() },
    { label: "Price", value: r => `${String(r.currency)} ${String(r.price)} / ${String(r.periodLabel)}` },
    { label: "Active", value: r => yesNo(r.active) },
    { label: "Featured", value: r => yesNo(r.featured) }
  ],
  defaults: { name: "", slug: "", region: "us", price: 0, currency: "USD", periodLabel: "month",
    days: 30, sort: 1, replyRhythm: "", features: [], active: true, featured: false }
};
export function PlansSection() { return <CrudPanel config={plansConfig} />; }

export const counselorsConfig: CrudConfig = {
  resource: "counselors", title: "Counselors", singular: "Counselor",
  intro: "Only counselors marked BOTH verified and active appear on the public site, in matching, and at checkout. Add real, credential-checked people only — never invented profiles.",
  fields: [
    { name: "name", label: "Full name" },
    { name: "slug", label: "Slug", help: "Profile URL, e.g. jane-smith." },
    { name: "region", label: "Region", type: "select", options: ["us", "uk"] },
    { name: "title", label: "Title", help: "e.g. Licensed Professional Counselor" },
    { name: "credentials", label: "Credentials" },
    { name: "license", label: "License / registration" },
    { name: "specialties", label: "Specialties (one per line)", type: "list" },
    { name: "languages", label: "Languages (one per line)", type: "list" },
    { name: "jurisdictions", label: "Eligible jurisdictions (one per line)", type: "list",
      help: "Must match the questionnaire choices, e.g. California, England." },
    { name: "replyWindow", label: "Reply window", help: "e.g. Replies Mon–Fri within one working day" },
    { name: "workingDays", label: "Working days" },
    { name: "approach", label: "Approach (short quote)", type: "textarea", rows: 3 },
    { name: "bio", label: "Bio", type: "textarea", rows: 5 },
    { name: "gender", label: "Gender", type: "select", options: ["female", "male", "nonbinary"] },
    { name: "capacity", label: "Capacity (max clients)", type: "number" },
    { name: "activeClients", label: "Active clients", type: "number" },
    { name: "credentialExpires", label: "Credential expiry date", type: "date" },
    { name: "verifiedOn", label: "Verified on", type: "date" },
    { name: "photoUrl", label: "Photo URL (optional)" },
    { name: "verified", label: "Verified (credentials checked)", type: "checkbox" },
    { name: "active", label: "Active (accepting clients)", type: "checkbox" }
  ],
  columns: [
    { label: "Counselor", value: r => `${String(r.name)} — ${String(r.title || "")}` },
    { label: "Region", value: r => String(r.region).toUpperCase() },
    { label: "Jurisdictions", value: r => list(r.jurisdictions) },
    { label: "Verified", value: r => yesNo(r.verified) },
    { label: "Active", value: r => yesNo(r.active) },
    { label: "Clients", value: r => `${String(r.activeClients)}/${String(r.capacity)}` }
  ],
  defaults: { name: "", slug: "", region: "us", title: "", credentials: "", license: "",
    specialties: [], languages: ["English"], jurisdictions: [], replyWindow: "", workingDays: "",
    approach: "", bio: "", gender: "female", capacity: 20, activeClients: 0,
    credentialExpires: "", verifiedOn: "", photoUrl: "", verified: false, active: false }
};
export function CounselorsSection() { return <CrudPanel config={counselorsConfig} />; }

export const postsConfig: CrudConfig = {
  resource: "posts", title: "Blog posts", singular: "Blog post",
  intro: "Drafts are hidden from the public site. Publish only after clinical review — no invented statistics, testimonials or medical claims.",
  fields: [
    { name: "title", label: "Title" },
    { name: "slug", label: "Slug" },
    { name: "region", label: "Region", type: "select", options: ["both", "us", "uk"] },
    { name: "status", label: "Status", type: "select", options: ["draft", "published"] },
    { name: "excerpt", label: "Excerpt", type: "textarea", rows: 3 },
    { name: "body", label: "Body (blank line = new paragraph, ## = heading)", type: "textarea", rows: 14 },
    { name: "author", label: "Author" },
    { name: "clinicalReviewer", label: "Clinical reviewer" },
    { name: "seoTitle", label: "SEO title" },
    { name: "seoDescription", label: "SEO description", type: "textarea", rows: 2 }
  ],
  columns: [
    { label: "Title", value: r => String(r.title) },
    { label: "Slug", value: r => String(r.slug) },
    { label: "Region", value: r => String(r.region).toUpperCase() },
    { label: "Status", value: r => String(r.status) }
  ],
  defaults: { title: "", slug: "", region: "both", status: "draft", excerpt: "", body: "",
    author: "CalmWords editorial team", clinicalReviewer: "", seoTitle: "", seoDescription: "" }
};
export function BlogSection() { return <CrudPanel config={postsConfig} />; }

export const faqsConfig: CrudConfig = {
  resource: "faqs", title: "FAQs", singular: "FAQ",
  intro: "Shown on the homepage and FAQ page, in sort order. Inactive FAQs are hidden.",
  fields: [
    { name: "question", label: "Question" },
    { name: "answer", label: "Answer", type: "textarea", rows: 5 },
    { name: "region", label: "Region", type: "select", options: ["both", "us", "uk"] },
    { name: "sort", label: "Sort order", type: "number" },
    { name: "active", label: "Active (shown)", type: "checkbox" }
  ],
  columns: [
    { label: "Question", value: r => String(r.question) },
    { label: "Region", value: r => String(r.region).toUpperCase() },
    { label: "Sort", value: r => String(r.sort) },
    { label: "Active", value: r => yesNo(r.active) }
  ],
  defaults: { question: "", answer: "", region: "both", sort: 1, active: true }
};
export function FaqsSection() { return <CrudPanel config={faqsConfig} />; }

export const blocksConfig: CrudConfig = {
  resource: "blocks", title: "Pages & content blocks", singular: "Content block",
  intro: "Key page texts by key: about and how-it-works replace those pages' body text; home.how-it-works and home.cta control homepage sections. Blank line = new paragraph.",
  fields: [
    { name: "key", label: "Key", help: "e.g. about, how-it-works, home.cta" },
    { name: "title", label: "Title / heading" },
    { name: "body", label: "Body", type: "textarea", rows: 12 }
  ],
  columns: [
    { label: "Key", value: r => String(r.key) },
    { label: "Title", value: r => String(r.title) }
  ],
  defaults: { key: "", title: "", body: "" }
};
export function ContentSection() { return <CrudPanel config={blocksConfig} />; }

export function WaitlistSection() {
  return <StatusPanel resource="waitlist" statuses={["new", "contacted", "closed"]}
    intro="People who joined the waitlist from the counselors page or contact form. Email them when matching opens in their region."
    columns={[
      { label: "Email", value: r => String(r.email) },
      { label: "Region", value: r => String(r.region).toUpperCase() },
      { label: "Note", value: r => String(r.note || "—") },
      { label: "Joined", value: r => new Date(String(r.createdAt)).toLocaleDateString("en-GB") }
    ]} />;
}

export function TicketsSection() {
  return <StatusPanel resource="tickets" statuses={["new", "in-progress", "closed"]}
    intro="Contact-form messages. Reply by email — support staff cannot read counseling messages, and tickets must never contain clinical content."
    columns={[
      { label: "From", value: r => `${String(r.name)} <${String(r.email)}>` },
      { label: "Topic", value: r => String(r.topic) },
      { label: "Message", value: r => String(r.message) },
      { label: "Received", value: r => new Date(String(r.createdAt)).toLocaleDateString("en-GB") }
    ]} />;
}

export function OrdersSection() {
  return <StatusPanel resource="orders"
    intro="Recorded PayPal/Stripe payments (plan and amount only — never health or message data). Deleting removes the record from this list."
    columns={[
      { label: "Order", value: r => String(r.orderId) },
      { label: "Provider", value: r => String(r.provider) },
      { label: "Plan", value: r => `${String(r.planId)} (${String(r.region).toUpperCase()})` },
      { label: "Amount", value: r => `${String(r.currency)} ${(Number(r.amountCents) / 100).toFixed(2)}` },
      { label: "Status", value: r => String(r.status) },
      { label: "Date", value: r => new Date(String(r.createdAt)).toLocaleDateString("en-GB") }
    ]} />;
}
