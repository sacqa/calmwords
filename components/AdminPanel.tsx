"use client";
/**
 * Admin panel UI. One config-driven CRUD component powers Plans, Counselors,
 * Blog, FAQs and Content blocks; Settings, Users, Waitlist, Tickets, Orders,
 * Audit and Backup get dedicated sections below. All data comes from
 * /api/admin/* (admin-session checked server-side on every route).
 */
import { useCallback, useEffect, useState } from "react";

type Row = Record<string, unknown> & { id: string };
export interface Field {
  name: string; label: string;
  type?: "text" | "textarea" | "number" | "checkbox" | "select" | "list" | "date";
  options?: string[]; help?: string; rows?: number;
}
export interface CrudConfig {
  resource: string; title: string; singular: string; intro: string;
  fields: Field[]; columns: { label: string; value: (r: Row) => string }[];
  defaults: Record<string, unknown>;
}

const inputCls = "mt-1 w-full glass-input rounded-2xl px-4 py-3";
const btnPrimary = "btn-primary rounded-full px-5 py-2.5 font-semibold disabled:opacity-50";
const btnGlass = "btn-glass rounded-full px-4 py-2 text-sm font-semibold !text-primary disabled:opacity-50";

async function api(path: string, init?: RequestInit): Promise<Record<string, unknown>> {
  const res = await fetch(path, { headers: { "Content-Type": "application/json" }, ...init });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) throw new Error(String(data.error || "Something went wrong. Please try again."));
  return data;
}

function Feedback({ msg, error }: { msg: string; error: string }) {
  return (<>
    {msg && <p role="status" className="glass-mint rounded-2xl p-3 text-sm font-medium text-deep">{msg}</p>}
    {error && <p role="alert" className="glass-peach rounded-2xl p-3 text-sm font-medium text-deep">{error}</p>}
  </>);
}

function FieldInput({ field, value, onChange }: { field: Field; value: unknown; onChange: (v: unknown) => void }) {
  const id = `admin-${field.name}`;
  if (field.type === "checkbox") {
    return (
      <label className="flex cursor-pointer items-center gap-3 glass-mint rounded-2xl p-4">
        <input id={id} type="checkbox" checked={value === true} onChange={e => onChange(e.target.checked)} className="h-5 w-5" />
        <span className="font-semibold text-deep">{field.label}</span>
        {field.help && <span className="text-sm text-ink/65">{field.help}</span>}
      </label>
    );
  }
  return (
    <div>
      <label htmlFor={id} className="font-semibold text-deep">{field.label}</label>
      {field.help && <p className="text-xs text-ink/60">{field.help}</p>}
      {field.type === "textarea" || field.type === "list" ? (
        <textarea id={id} rows={field.rows || (field.type === "list" ? 4 : 6)} className={inputCls}
          value={field.type === "list" ? (Array.isArray(value) ? value.join("\n") : "") : String(value ?? "")}
          onChange={e => onChange(field.type === "list"
            ? e.target.value.split("\n").map(x => x.trim()).filter(Boolean)
            : e.target.value)} />
      ) : field.type === "select" ? (
        <select id={id} className={inputCls} value={String(value ?? "")} onChange={e => onChange(e.target.value)}>
          {(field.options || []).map(o => <option key={o} value={o}>{o}</option>)}
        </select>
      ) : (
        <input id={id} type={field.type === "number" ? "number" : field.type === "date" ? "date" : "text"}
          className={inputCls} value={String(value ?? "")}
          onChange={e => onChange(field.type === "number" ? Number(e.target.value) : e.target.value)} />
      )}
    </div>
  );
}

export function CrudPanel({ config }: { config: CrudConfig }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [editing, setEditing] = useState<Row | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<Record<string, unknown>>({});
  const [msg, setMsg] = useState(""); const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await api(`/api/admin/${config.resource}`);
      setRows((data[config.resource] as Row[]) || []);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not load."); setRows([]); }
  }, [config.resource]);
  useEffect(() => { void load(); }, [load]);

  function startCreate() { setForm({ ...config.defaults }); setCreating(true); setEditing(null); setMsg(""); setError(""); }
  function startEdit(row: Row) { setForm({ ...row }); setEditing(row); setCreating(false); setMsg(""); setError(""); }

  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(""); setError("");
    try {
      const payload: Record<string, unknown> = {};
      for (const f of config.fields) payload[f.name] = form[f.name] ?? config.defaults[f.name];
      if (creating) await api(`/api/admin/${config.resource}`, { method: "POST", body: JSON.stringify(payload) });
      else if (editing) await api(`/api/admin/${config.resource}/${editing.id}`, { method: "PATCH", body: JSON.stringify(payload) });
      setMsg(`${config.singular} saved. The public site now shows the change.`);
      setCreating(false); setEditing(null);
      await load();
    } catch (err) { setError(err instanceof Error ? err.message : "Could not save."); }
    finally { setBusy(false); }
  }

  async function remove(row: Row) {
    const label = String(row.name || row.title || row.question || row.key || row.slug || row.id);
    if (!window.confirm(`Delete "${label}"? This removes it from the website immediately.`)) return;
    setBusy(true); setMsg(""); setError("");
    try {
      await api(`/api/admin/${config.resource}/${row.id}`, { method: "DELETE" });
      setMsg(`${config.singular} deleted.`);
      await load();
    } catch (err) { setError(err instanceof Error ? err.message : "Could not delete."); }
    finally { setBusy(false); }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <p className="max-w-2xl text-ink/75">{config.intro}</p>
        <button onClick={startCreate} className={`${btnPrimary} ml-auto`}>+ Add {config.singular.toLowerCase()}</button>
      </div>
      <Feedback msg={msg} error={error} />
      {(creating || editing) && (
        <form onSubmit={save} className="glass-strong space-y-4 rounded-[2rem] p-5 sm:p-6">
          <h2 className="font-heading text-xl font-bold text-deep">{creating ? `Add ${config.singular.toLowerCase()}` : `Edit ${config.singular.toLowerCase()}`}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {config.fields.map(f => (
              <div key={f.name} className={f.type === "textarea" || f.type === "list" ? "sm:col-span-2" : ""}>
                <FieldInput field={f} value={form[f.name]} onChange={v => setForm(prev => ({ ...prev, [f.name]: v }))} />
              </div>
            ))}
          </div>
          <div className="flex gap-3">
            <button disabled={busy} className={btnPrimary}>{busy ? "Saving…" : "Save"}</button>
            <button type="button" disabled={busy} className={btnGlass}
              onClick={() => { setCreating(false); setEditing(null); }}>Cancel</button>
          </div>
        </form>
      )}
      {rows === null ? <p className="glass rounded-3xl p-6 text-deep">Loading…</p>
        : rows.length === 0 ? <p className="glass rounded-3xl p-6 text-deep">Nothing here yet. Use “Add {config.singular.toLowerCase()}” to create the first one.</p>
        : (
          <div className="glass-strong overflow-x-auto rounded-[2rem]">
            <table className="w-full min-w-[40rem] text-left text-sm">
              <thead><tr className="bg-mint/70 text-deep">
                {config.columns.map(c => <th key={c.label} className="p-4">{c.label}</th>)}
                <th className="p-4">Actions</th>
              </tr></thead>
              <tbody>{rows.map(r => (
                <tr key={r.id} className="border-t border-deep/10">
                  {config.columns.map(c => <td key={c.label} className="max-w-[18rem] p-4 align-top">{c.value(r)}</td>)}
                  <td className="whitespace-nowrap p-4 align-top">
                    <button disabled={busy} onClick={() => startEdit(r)} className={btnGlass}>Edit</button>{" "}
                    <button disabled={busy} onClick={() => void remove(r)}
                      className="rounded-full bg-red-50 px-4 py-2 text-sm font-semibold text-red-800 disabled:opacity-50">Delete</button>
                  </td>
                </tr>))}
              </tbody>
            </table>
          </div>
        )}
    </div>
  );
}

/* ---------- Settings ---------- */

const SETTINGS_FIELDS: Field[] = [
  { name: "siteName", label: "Site name" },
  { name: "tagline", label: "Tagline" },
  { name: "contactEmail", label: "Contact email (shown in footer)" },
  { name: "announcementEnabled", label: "Announcement banner on", type: "checkbox" },
  { name: "announcementText", label: "Announcement text", help: "Shown at the top of every public page when on." },
  { name: "heroHeading", label: "Homepage hero heading" },
  { name: "heroSubheading", label: "Homepage hero subheading", type: "textarea", rows: 3 },
  { name: "footerText", label: "Footer text", type: "textarea", rows: 3 },
  { name: "maintenanceEnabled", label: "Maintenance mode on", type: "checkbox",
    help: "Public pages show the maintenance page. Admin and login always stay open." },
  { name: "maintenanceMessage", label: "Maintenance message", type: "textarea", rows: 3 }
];

export function SettingsPanel() {
  const [form, setForm] = useState<Record<string, unknown> | null>(null);
  const [msg, setMsg] = useState(""); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  useEffect(() => {
    api("/api/admin/settings").then(d => setForm(d.settings as Record<string, unknown>))
      .catch(e => setError(e instanceof Error ? e.message : "Could not load settings."));
  }, []);
  async function save(e: React.FormEvent) {
    e.preventDefault(); if (!form) return;
    setBusy(true); setMsg(""); setError("");
    try {
      const payload: Record<string, unknown> = {};
      for (const f of SETTINGS_FIELDS) payload[f.name] = form[f.name];
      const d = await api("/api/admin/settings/current", { method: "PATCH", body: JSON.stringify(payload) });
      setForm(d.settings as Record<string, unknown>);
      setMsg("Settings saved. The public site now shows the change.");
    } catch (err) { setError(err instanceof Error ? err.message : "Could not save."); }
    finally { setBusy(false); }
  }
  if (!form) return <div className="space-y-4"><Feedback msg={msg} error={error} /><p className="glass rounded-3xl p-6 text-deep">Loading settings…</p></div>;
  return (
    <form onSubmit={save} className="glass-strong space-y-4 rounded-[2rem] p-5 sm:p-6">
      <p className="text-ink/75">Site name, banner, homepage hero, footer and maintenance mode — changes go live immediately, no redeploy.</p>
      <Feedback msg={msg} error={error} />
      <div className="grid gap-4 sm:grid-cols-2">
        {SETTINGS_FIELDS.map(f => (
          <div key={f.name} className={f.type === "textarea" ? "sm:col-span-2" : ""}>
            <FieldInput field={f} value={form[f.name]} onChange={v => setForm(prev => ({ ...(prev || {}), [f.name]: v }))} />
          </div>
        ))}
      </div>
      <button disabled={busy} className={btnPrimary}>{busy ? "Saving…" : "Save settings"}</button>
    </form>
  );
}

/* ---------- Users ---------- */

interface AdminUser { id: string; email: string; role: string; createdAt: string; disabled: boolean; }
export function UsersPanel() {
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [msg, setMsg] = useState(""); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    try { const d = await api("/api/admin/users"); setUsers((d.users as AdminUser[]) || []); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not load users."); setUsers([]); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function patch(user: AdminUser, body: Record<string, unknown>, done: string) {
    setBusy(true); setMsg(""); setError("");
    try { await api(`/api/admin/users/${user.id}`, { method: "PATCH", body: JSON.stringify(body) }); setMsg(done); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not update user."); }
    finally { setBusy(false); }
  }
  async function remove(user: AdminUser) {
    if (!window.confirm(`Delete account ${user.email}? They will no longer be able to sign in.`)) return;
    setBusy(true); setMsg(""); setError("");
    try { await api(`/api/admin/users/${user.id}`, { method: "DELETE" }); setMsg(`Deleted ${user.email}.`); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not delete user."); }
    finally { setBusy(false); }
  }

  return (
    <div className="space-y-5">
      <p className="max-w-2xl text-ink/75">Every registered account. Change roles, disable sign-in, or delete accounts.
        You cannot demote, disable or delete yourself or the last remaining admin. Passwords are never shown.</p>
      <Feedback msg={msg} error={error} />
      {users === null ? <p className="glass rounded-3xl p-6 text-deep">Loading users…</p>
        : users.length === 0 ? <p className="glass rounded-3xl p-6 text-deep">No accounts yet.</p>
        : (
          <div className="glass-strong overflow-x-auto rounded-[2rem]">
            <table className="w-full min-w-[44rem] text-left text-sm">
              <thead><tr className="bg-mint/70 text-deep">
                <th className="p-4">Email</th><th className="p-4">Role</th><th className="p-4">Status</th>
                <th className="p-4">Registered</th><th className="p-4">Actions</th>
              </tr></thead>
              <tbody>{users.map(u => (
                <tr key={u.id} className="border-t border-deep/10">
                  <td className="p-4 font-medium text-deep">{u.email}</td>
                  <td className="p-4">
                    <select aria-label={`Role for ${u.email}`} value={u.role} disabled={busy}
                      className="glass-input rounded-full px-3 py-2"
                      onChange={e => void patch(u, { role: e.target.value }, `${u.email} is now ${e.target.value}.`)}>
                      <option value="customer">customer</option>
                      <option value="counselor">counselor</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td className="p-4">{u.disabled ? "Disabled" : "Active"}</td>
                  <td className="p-4">{new Date(u.createdAt).toLocaleDateString("en-GB")}</td>
                  <td className="whitespace-nowrap p-4">
                    <button disabled={busy} className={btnGlass}
                      onClick={() => void patch(u, { disabled: !u.disabled }, u.disabled ? `${u.email} enabled.` : `${u.email} disabled — they cannot sign in.`)}>
                      {u.disabled ? "Enable" : "Disable"}</button>{" "}
                    <button disabled={busy} onClick={() => void remove(u)}
                      className="rounded-full bg-red-50 px-4 py-2 text-sm font-semibold text-red-800 disabled:opacity-50">Delete</button>
                  </td>
                </tr>))}
              </tbody>
            </table>
          </div>
        )}
    </div>
  );
}

/* ---------- Waitlist / Tickets / Orders / Audit (status + delete) ---------- */

export function StatusPanel({ resource, intro, columns, statuses }: {
  resource: string; intro: string;
  columns: { label: string; value: (r: Row) => string }[];
  statuses?: string[];
}) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [msg, setMsg] = useState(""); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    try { const d = await api(`/api/admin/${resource}`); setRows((d[resource] as Row[]) || []); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not load."); setRows([]); }
  }, [resource]);
  useEffect(() => { void load(); }, [load]);

  async function setStatus(row: Row, status: string) {
    setBusy(true); setMsg(""); setError("");
    try { await api(`/api/admin/${resource}/${row.id}`, { method: "PATCH", body: JSON.stringify({ status }) }); setMsg("Status updated."); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not update."); }
    finally { setBusy(false); }
  }
  async function remove(row: Row) {
    if (!window.confirm("Delete this record permanently?")) return;
    setBusy(true); setMsg(""); setError("");
    try { await api(`/api/admin/${resource}/${row.id}`, { method: "DELETE" }); setMsg("Record deleted."); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not delete."); }
    finally { setBusy(false); }
  }

  return (
    <div className="space-y-5">
      <p className="max-w-2xl text-ink/75">{intro}</p>
      <Feedback msg={msg} error={error} />
      {rows === null ? <p className="glass rounded-3xl p-6 text-deep">Loading…</p>
        : rows.length === 0 ? <p className="glass rounded-3xl p-6 text-deep">Nothing here yet.</p>
        : (
          <div className="glass-strong overflow-x-auto rounded-[2rem]">
            <table className="w-full min-w-[40rem] text-left text-sm">
              <thead><tr className="bg-mint/70 text-deep">
                {columns.map(c => <th key={c.label} className="p-4">{c.label}</th>)}
                {statuses && <th className="p-4">Status</th>}
                <th className="p-4">Actions</th>
              </tr></thead>
              <tbody>{rows.map(r => (
                <tr key={r.id} className="border-t border-deep/10">
                  {columns.map(c => <td key={c.label} className="max-w-[20rem] p-4 align-top">{c.value(r)}</td>)}
                  {statuses && (
                    <td className="p-4 align-top">
                      <select aria-label="Status" value={String(r.status || statuses[0])} disabled={busy}
                        className="glass-input rounded-full px-3 py-2"
                        onChange={e => void setStatus(r, e.target.value)}>
                        {statuses.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </td>
                  )}
                  <td className="p-4 align-top">
                    <button disabled={busy} onClick={() => void remove(r)}
                      className="rounded-full bg-red-50 px-4 py-2 text-sm font-semibold text-red-800 disabled:opacity-50">Delete</button>
                  </td>
                </tr>))}
              </tbody>
            </table>
          </div>
        )}
    </div>
  );
}

export function AuditPanel() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api("/api/admin/audit").then(d => setRows((d.audit as Row[]) || []))
      .catch(e => { setError(e instanceof Error ? e.message : "Could not load audit log."); setRows([]); });
  }, []);
  return (
    <div className="space-y-5">
      <p className="max-w-2xl text-ink/75">Every admin change — who did what, and when. Never message or clinical content, never passwords.</p>
      <Feedback msg="" error={error} />
      {rows === null ? <p className="glass rounded-3xl p-6 text-deep">Loading…</p>
        : rows.length === 0 ? <p className="glass rounded-3xl p-6 text-deep">No admin actions recorded yet.</p>
        : (
          <div className="glass-strong overflow-x-auto rounded-[2rem]">
            <table className="w-full min-w-[36rem] text-left text-sm">
              <thead><tr className="bg-mint/70 text-deep"><th className="p-4">When</th><th className="p-4">Admin</th><th className="p-4">Action</th><th className="p-4">Target</th></tr></thead>
              <tbody>{rows.map(r => (
                <tr key={r.id} className="border-t border-deep/10">
                  <td className="p-4">{new Date(String(r.at)).toLocaleString("en-GB")}</td>
                  <td className="p-4">{String(r.actor)}</td>
                  <td className="p-4 font-medium text-deep">{String(r.action)}</td>
                  <td className="p-4">{String(r.target)}</td>
                </tr>))}
              </tbody>
            </table>
          </div>
        )}
    </div>
  );
}

/* ---------- Backup ---------- */

export function BackupPanel() {
  const [msg, setMsg] = useState(""); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);

  async function download() {
    setBusy(true); setMsg(""); setError("");
    try {
      const d = await api("/api/admin/backup");
      const blob = new Blob([JSON.stringify(d.backup, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = "calmwords-backup.json"; a.click();
      URL.revokeObjectURL(url);
      setMsg("Backup downloaded. It contains site data only — never user accounts, passwords or payment credentials.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not download backup."); }
    finally { setBusy(false); }
  }

  async function restore(file: File) {
    if (!window.confirm("Restore this backup? Current plans, counselors, posts, FAQs, settings, waitlist, tickets and orders will be replaced. User accounts and passwords are not touched.")) return;
    setBusy(true); setMsg(""); setError("");
    try {
      const parsed = JSON.parse(await file.text()) as unknown;
      await api("/api/admin/backup", { method: "POST", body: JSON.stringify(parsed) });
      setMsg("Backup restored. The public site now shows the restored data.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not restore backup."); }
    finally { setBusy(false); }
  }

  return (
    <div className="glass-strong space-y-5 rounded-[2rem] p-5 sm:p-6">
      <p className="text-ink/75">Download a full backup of everything the admin panel manages (settings, plans, counselors,
        blog, FAQs, content, waitlist, tickets, orders) as one JSON file, or restore a previous backup.
        User accounts, passwords and payment credentials (PayPal secret, bank details) are never included and never overwritten by a restore.</p>
      <Feedback msg={msg} error={error} />
      <div className="flex flex-wrap items-center gap-3">
        <button disabled={busy} onClick={() => void download()} className={btnPrimary}>
          {busy ? "Working…" : "Download backup"}</button>
        <label className={`${btnGlass} cursor-pointer`}>
          Restore from backup file
          <input type="file" accept="application/json" className="hidden" disabled={busy}
            onChange={e => { const f = e.target.files?.[0]; if (f) void restore(f); e.target.value = ""; }} />
        </label>
      </div>
    </div>
  );
}
