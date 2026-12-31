"use client";
/**
 * Admin Payments section: connect PayPal (credentials entered here over
 * HTTPS, secret write-only + encrypted server-side), bank-transfer details,
 * and the upgraded Orders manager (filter, detail, mark paid/cancel/refund).
 * All data via /api/admin/* (admin session checked server-side).
 */
import { useCallback, useEffect, useState } from "react";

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

interface PaymentsView {
  paypal: {
    enabled: boolean; mode: string; clientIdMasked: string; clientIdSet: boolean;
    secretSet: boolean; webhookId: string; connected: boolean;
    source: string | null; envConfigured: boolean; updatedAt: string;
  };
  bank: Record<string, unknown>;
  bankConfigured: boolean;
  bankOrderExpiryDays: number;
  methods: { paypal: boolean; bankTransfer: boolean };
  sessionSecretFromEnv: boolean;
}

export function PaymentsPanel() {
  const [view, setView] = useState<PaymentsView | null>(null);
  const [msg, setMsg] = useState(""); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  // PayPal form (secret is write-only: blank keeps the stored one)
  const [ppEnabled, setPpEnabled] = useState(false);
  const [ppMode, setPpMode] = useState("sandbox");
  const [ppClientId, setPpClientId] = useState("");
  const [ppSecret, setPpSecret] = useState("");
  const [ppWebhookId, setPpWebhookId] = useState("");
  // Bank form
  const [bank, setBank] = useState<Record<string, string>>({});
  const [bankEnabled, setBankEnabled] = useState(false);
  const [expiryDays, setExpiryDays] = useState(3);

  const apply = useCallback((v: PaymentsView) => {
    setView(v);
    setPpEnabled(v.paypal.enabled); setPpMode(v.paypal.mode);
    setPpClientId(""); setPpSecret(""); setPpWebhookId(v.paypal.webhookId);
    const b: Record<string, string> = {};
    for (const k of ["bankName", "accountTitle", "iban", "accountNumber", "swift", "routingCode", "currencyNote", "instructions"])
      b[k] = String(v.bank[k] || "");
    setBank(b); setBankEnabled(v.bank.enabled === true);
    setExpiryDays(v.bankOrderExpiryDays);
  }, []);

  const load = useCallback(async () => {
    try { const d = await api("/api/admin/payments"); apply(d.payments as PaymentsView); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not load payment settings."); }
  }, [apply]);
  useEffect(() => { void load(); }, [load]);

  async function savePayPal(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(""); setError("");
    try {
      const body: Record<string, unknown> = { enabled: ppEnabled, mode: ppMode, webhookId: ppWebhookId };
      if (ppClientId.trim()) body.clientId = ppClientId.trim();
      if (ppSecret.trim()) body.clientSecret = ppSecret.trim();
      const d = await api("/api/admin/payments/paypal", { method: "PATCH", body: JSON.stringify(body) });
      apply(d.payments as PaymentsView);
      setMsg("PayPal settings saved. Use “Test connection” to verify the credentials.");
    } catch (err) { setError(err instanceof Error ? err.message : "Could not save PayPal settings."); }
    finally { setBusy(false); }
  }

  async function testPayPal() {
    setBusy(true); setMsg(""); setError("");
    try {
      const d = await api("/api/admin/payments/test", { method: "POST", body: "{}" });
      if (d.ok) setMsg(String(d.message)); else setError(String(d.message || "Connection test failed."));
      await load();
    } catch (err) { setError(err instanceof Error ? err.message : "Could not test the connection."); }
    finally { setBusy(false); }
  }

  async function disconnectPayPal() {
    if (!window.confirm("Disconnect PayPal? The stored Client ID and secret will be deleted and PayPal will stop being offered at checkout.")) return;
    setBusy(true); setMsg(""); setError("");
    try {
      const d = await api("/api/admin/payments/paypal", { method: "PATCH", body: JSON.stringify({ disconnect: true }) });
      apply(d.payments as PaymentsView);
      setMsg("PayPal disconnected. Stored credentials deleted.");
    } catch (err) { setError(err instanceof Error ? err.message : "Could not disconnect PayPal."); }
    finally { setBusy(false); }
  }

  async function saveBank(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(""); setError("");
    try {
      const d = await api("/api/admin/payments/bank", {
        method: "PATCH",
        body: JSON.stringify({ ...bank, enabled: bankEnabled, bankOrderExpiryDays: expiryDays })
      });
      apply(d.payments as PaymentsView);
      setMsg("Bank-transfer settings saved. Customers can now choose bank transfer at checkout (once a verified counselor exists).");
    } catch (err) { setError(err instanceof Error ? err.message : "Could not save bank details."); }
    finally { setBusy(false); }
  }

  if (!view) return <div className="space-y-4"><Feedback msg={msg} error={error} />
    <p className="glass rounded-3xl p-6 text-deep">Loading payment settings…</p></div>;

  const webhookUrl = typeof window !== "undefined"
    ? `${window.location.origin}/api/webhooks/paypal` : "/api/webhooks/paypal";

  return (
    <div className="space-y-6">
      <Feedback msg={msg} error={error} />

      <section className="glass-strong rounded-[2rem] p-5 sm:p-6">
        <h2 className="font-heading text-xl font-bold text-deep">Checkout payment methods</h2>
        <ul className="mt-3 space-y-2 text-ink/80">
          <li>PayPal: <strong className="text-deep">{view.methods.paypal ? "offered at checkout" : "not offered"}</strong>
            {view.paypal.connected && <> — connected via {view.paypal.source === "admin" ? "this admin panel" : "Hostinger env vars"} ({view.paypal.mode})</>}</li>
          <li>Bank transfer: <strong className="text-deep">{view.methods.bankTransfer ? "offered at checkout" : "not offered"}</strong></li>
        </ul>
        {!view.methods.paypal && !view.methods.bankTransfer && (
          <p className="mt-3 glass-peach rounded-2xl p-3 text-sm text-deep">
            No payment method is connected yet, so checkout honestly tells customers payments are not
            available. Connect PayPal or bank transfer below. Nobody can be charged until a verified
            counselor also exists.</p>)}
        {!view.sessionSecretFromEnv && (
          <p className="mt-3 glass-peach rounded-2xl p-3 text-sm text-deep">
            Tip: set <code>SESSION_SECRET</code> in Hostinger env vars for the strongest encryption of
            stored credentials (currently a generated server secret is used).</p>)}
      </section>

      <form onSubmit={savePayPal} className="glass-strong space-y-4 rounded-[2rem] p-5 sm:p-6">
        <h2 className="font-heading text-xl font-bold text-deep">PayPal merchant</h2>
        <p className="text-ink/75">Connect your own PayPal app here. Get the Client ID and Secret from
          developer.paypal.com → Apps &amp; Credentials. Start with a <strong>Sandbox</strong> app, test,
          then switch to a <strong>Live</strong> app. If a secret was ever shared anywhere (chat, email),
          regenerate it in PayPal first and paste only the new one here. The secret is encrypted on the
          server and never shown again.</p>
        <label className="flex cursor-pointer items-center gap-3 glass-mint rounded-2xl p-4">
          <input type="checkbox" checked={ppEnabled} onChange={e => setPpEnabled(e.target.checked)} className="h-5 w-5" />
          <span className="font-semibold text-deep">Enable PayPal at checkout</span>
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="pp-mode" className="font-semibold text-deep">Mode</label>
            <select id="pp-mode" className={inputCls} value={ppMode} onChange={e => setPpMode(e.target.value)}>
              <option value="sandbox">Sandbox (testing)</option>
              <option value="live">Live (real payments)</option>
            </select>
          </div>
          <div>
            <label htmlFor="pp-client" className="font-semibold text-deep">Client ID</label>
            <input id="pp-client" className={inputCls} value={ppClientId} autoComplete="off"
              placeholder={view.paypal.clientIdSet ? `Saved (${view.paypal.clientIdMasked}) — paste to replace` : "Paste Client ID"}
              onChange={e => setPpClientId(e.target.value)} />
          </div>
          <div>
            <label htmlFor="pp-secret" className="font-semibold text-deep">Client Secret</label>
            <input id="pp-secret" type="password" className={inputCls} value={ppSecret} autoComplete="new-password"
              placeholder={view.paypal.secretSet ? "Saved (encrypted) — paste to replace" : "Paste Client Secret"}
              onChange={e => setPpSecret(e.target.value)} />
          </div>
          <div>
            <label htmlFor="pp-webhook" className="font-semibold text-deep">Webhook ID</label>
            <input id="pp-webhook" className={inputCls} value={ppWebhookId} autoComplete="off"
              placeholder="From your PayPal app webhook"
              onChange={e => setPpWebhookId(e.target.value)} />
          </div>
        </div>
        <p className="text-sm text-ink/70">In your PayPal app, add a webhook with URL{" "}
          <code className="break-all font-semibold text-deep">{webhookUrl}</code> and event{" "}
          <code className="font-semibold text-deep">PAYMENT.CAPTURE.COMPLETED</code>, then paste the
          Webhook ID PayPal shows into the field above.
          {view.paypal.envConfigured && " Hostinger PAYPAL_* env vars are also set — this admin connection takes precedence when saved."}</p>
        <div className="flex flex-wrap gap-3">
          <button disabled={busy} className={btnPrimary}>{busy ? "Working…" : "Save PayPal"}</button>
          <button type="button" disabled={busy} onClick={() => void testPayPal()} className={btnGlass}>Test connection</button>
          {(view.paypal.clientIdSet || view.paypal.secretSet) && (
            <button type="button" disabled={busy} onClick={() => void disconnectPayPal()}
              className="rounded-full bg-red-50 px-4 py-2 text-sm font-semibold text-red-800 disabled:opacity-50">
              Disconnect</button>)}
        </div>
      </form>

      <form onSubmit={saveBank} className="glass-strong space-y-4 rounded-[2rem] p-5 sm:p-6">
        <h2 className="font-heading text-xl font-bold text-deep">Bank transfer</h2>
        <p className="text-ink/75">Customers who choose bank transfer at checkout see these details with a
          unique payment reference. Their order stays “pending payment” until you mark it paid in Orders —
          the plan does not start before that. Details are shown only to a customer who chose bank transfer.</p>
        <label className="flex cursor-pointer items-center gap-3 glass-mint rounded-2xl p-4">
          <input type="checkbox" checked={bankEnabled} onChange={e => setBankEnabled(e.target.checked)} className="h-5 w-5" />
          <span className="font-semibold text-deep">Enable bank transfer at checkout</span>
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          {([
            ["bankName", "Bank name"], ["accountTitle", "Account title"],
            ["iban", "IBAN"], ["accountNumber", "Account number (if no IBAN)"],
            ["swift", "SWIFT / BIC"], ["routingCode", "Routing / sort code"],
            ["currencyNote", "Currency note (e.g. USD account)"]
          ] as [string, string][]).map(([name, label]) => (
            <div key={name}>
              <label htmlFor={`bank-${name}`} className="font-semibold text-deep">{label}</label>
              <input id={`bank-${name}`} className={inputCls} value={bank[name] || ""} autoComplete="off"
                onChange={e => setBank(prev => ({ ...prev, [name]: e.target.value }))} />
            </div>
          ))}
          <div>
            <label htmlFor="bank-expiry" className="font-semibold text-deep">Pending order expiry (days)</label>
            <input id="bank-expiry" type="number" min={1} max={30} className={inputCls} value={expiryDays}
              onChange={e => setExpiryDays(Number(e.target.value))} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="bank-instructions" className="font-semibold text-deep">Payment instructions</label>
            <textarea id="bank-instructions" rows={4} className={inputCls} value={bank.instructions || ""}
              placeholder="e.g. Please quote your payment reference exactly, and send the transfer receipt to support."
              onChange={e => setBank(prev => ({ ...prev, instructions: e.target.value }))} />
          </div>
        </div>
        <button disabled={busy} className={btnPrimary}>{busy ? "Working…" : "Save bank details"}</button>
      </form>
    </div>
  );
}

/* ---------- Orders manager ---------- */

interface Order {
  id: string; provider: string; method?: string; orderId: string; captureId: string | null;
  planId: string; planName?: string; region: string; amountCents: number; currency: string;
  status: string; createdAt: string; customerEmail?: string; counselorSlug?: string;
  reference?: string; proofNote?: string; adminNote?: string;
  expiresAt?: string; paidAt?: string; updatedAt?: string;
}

const STATUS_LABEL: Record<string, string> = {
  pending: "Pending", pending_payment: "Pending payment", paid: "Paid",
  COMPLETED: "Paid", cancelled: "Cancelled", refunded: "Refunded", failed: "Failed"
};

export function OrdersPanel() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [methodFilter, setMethodFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [openId, setOpenId] = useState("");
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState(""); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try { const d = await api("/api/admin/orders"); setOrders((d.orders as Order[]) || []); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not load orders."); setOrders([]); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function act(order: Order, body: Record<string, unknown>, done: string, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true); setMsg(""); setError("");
    try {
      await api(`/api/admin/orders/${order.id}`, { method: "PATCH", body: JSON.stringify(body) });
      setMsg(done); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not update the order."); }
    finally { setBusy(false); }
  }
  async function remove(order: Order) {
    if (!window.confirm("Delete this order record permanently? This does not refund anything.")) return;
    setBusy(true); setMsg(""); setError("");
    try { await api(`/api/admin/orders/${order.id}`, { method: "DELETE" }); setMsg("Order record deleted."); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not delete the order."); }
    finally { setBusy(false); }
  }

  const filtered = (orders || []).filter(o =>
    (methodFilter === "all" || (o.method || o.provider) === methodFilter) &&
    (statusFilter === "all" || o.status === statusFilter ||
      (statusFilter === "paid" && o.status === "COMPLETED")));

  return (
    <div className="space-y-5">
      <p className="max-w-2xl text-ink/75">Every PayPal and bank-transfer order. Bank-transfer orders stay
        “pending payment” until you confirm the money arrived and mark them paid — that is what activates
        the customer&apos;s plan. Never health or message data here.</p>
      <Feedback msg={msg} error={error} />
      <div className="flex flex-wrap gap-3">
        <label className="text-sm font-semibold text-deep">Method{" "}
          <select aria-label="Filter by method" className="glass-input rounded-full px-3 py-2"
            value={methodFilter} onChange={e => setMethodFilter(e.target.value)}>
            <option value="all">All methods</option>
            <option value="paypal">PayPal</option>
            <option value="bank_transfer">Bank transfer</option>
          </select></label>
        <label className="text-sm font-semibold text-deep">Status{" "}
          <select aria-label="Filter by status" className="glass-input rounded-full px-3 py-2"
            value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="all">All statuses</option>
            <option value="pending_payment">Pending payment</option>
            <option value="pending">Pending (PayPal)</option>
            <option value="paid">Paid</option>
            <option value="cancelled">Cancelled</option>
            <option value="refunded">Refunded</option>
            <option value="failed">Failed</option>
          </select></label>
      </div>
      {orders === null ? <p className="glass rounded-3xl p-6 text-deep">Loading orders…</p>
        : filtered.length === 0 ? <p className="glass rounded-3xl p-6 text-deep">No orders match. Orders appear here as soon as a customer checks out.</p>
        : (
          <div className="space-y-3">
            {filtered.map(o => {
              const method = o.method || o.provider;
              const open = openId === o.id;
              return (
                <article key={o.id} className="glass-strong rounded-[2rem] p-5">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="min-w-0">
                      <p className="font-heading font-bold text-deep">
                        {o.planName || o.planId} — {o.currency} {(o.amountCents / 100).toFixed(2)}</p>
                      <p className="text-sm text-ink/70">
                        {method === "bank_transfer" ? "Bank transfer" : "PayPal"} ·{" "}
                        {STATUS_LABEL[o.status] || o.status} · {o.customerEmail || "no email recorded"} ·{" "}
                        {new Date(o.createdAt).toLocaleDateString("en-GB")}
                        {o.reference ? <> · ref <span className="font-mono font-semibold">{o.reference}</span></> : null}
                      </p>
                    </div>
                    <button disabled={busy} className={`${btnGlass} ml-auto`}
                      onClick={() => { setOpenId(open ? "" : o.id); setNote(o.adminNote || ""); }}>
                      {open ? "Close" : "Details"}</button>
                  </div>
                  {open && (
                    <div className="mt-4 space-y-3 text-sm text-ink/80">
                      <dl className="grid gap-2 sm:grid-cols-2">
                        <div><dt className="font-semibold text-deep">Customer</dt><dd>{o.customerEmail || "—"}</dd></div>
                        <div><dt className="font-semibold text-deep">Plan / region</dt><dd>{o.planName || o.planId} ({o.region.toUpperCase()})</dd></div>
                        <div><dt className="font-semibold text-deep">Amount</dt><dd>{o.currency} {(o.amountCents / 100).toFixed(2)}</dd></div>
                        <div><dt className="font-semibold text-deep">Status</dt><dd>{STATUS_LABEL[o.status] || o.status}</dd></div>
                        {o.reference && <div><dt className="font-semibold text-deep">Payment reference</dt><dd className="font-mono">{o.reference}</dd></div>}
                        {method === "paypal" && <div><dt className="font-semibold text-deep">PayPal order</dt><dd className="break-all font-mono">{o.orderId}</dd></div>}
                        {o.captureId && <div><dt className="font-semibold text-deep">PayPal capture</dt><dd className="break-all font-mono">{o.captureId}</dd></div>}
                        {o.counselorSlug && <div><dt className="font-semibold text-deep">Counselor</dt><dd>{o.counselorSlug}</dd></div>}
                        {o.expiresAt && <div><dt className="font-semibold text-deep">Expires</dt><dd>{new Date(o.expiresAt).toLocaleString("en-GB")}</dd></div>}
                        {o.paidAt && <div><dt className="font-semibold text-deep">Paid at</dt><dd>{new Date(o.paidAt).toLocaleString("en-GB")}</dd></div>}
                        {o.proofNote && <div className="sm:col-span-2"><dt className="font-semibold text-deep">Customer transfer proof note</dt><dd>{o.proofNote}</dd></div>}
                      </dl>
                      <div>
                        <label htmlFor={`note-${o.id}`} className="font-semibold text-deep">Admin note</label>
                        <input id={`note-${o.id}`} className={inputCls} value={note}
                          onChange={e => setNote(e.target.value)} placeholder="Internal note (not shown to customer)" />
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {o.status !== "paid" && o.status !== "COMPLETED" && (
                          <button disabled={busy} className={btnPrimary}
                            onClick={() => void act(o, { status: "paid", adminNote: note },
                              "Order marked paid. The customer's plan is now active.",
                              method === "bank_transfer"
                                ? "Mark this bank transfer as paid? Only do this after the money has arrived in your account."
                                : undefined)}>
                            Mark paid</button>)}
                        {o.status !== "cancelled" && (
                          <button disabled={busy} className={btnGlass}
                            onClick={() => void act(o, { status: "cancelled", adminNote: note }, "Order cancelled.")}>
                            Cancel order</button>)}
                        {(o.status === "paid" || o.status === "COMPLETED") && (
                          <>
                            <button disabled={busy} className={btnGlass}
                              onClick={() => void act(o, { status: "refunded", adminNote: note },
                                "Order marked refunded (record only — make sure the actual refund was sent).",
                                "Mark refunded as a record only? The actual money must be refunded in PayPal/your bank.")}>
                              Mark refunded (record)</button>
                            {method === "paypal" && o.captureId && (
                              <button disabled={busy} className={btnGlass}
                                onClick={() => void act(o, { status: "refunded", refundViaPayPal: true, adminNote: note },
                                  "Refund sent through PayPal and order marked refunded.",
                                  "Send a full refund through PayPal now? This moves real money back to the customer.")}>
                                Refund via PayPal</button>)}
                          </>)}
                        <button disabled={busy} className={btnGlass}
                          onClick={() => void act(o, { adminNote: note }, "Note saved.")}>Save note</button>
                        <button disabled={busy} onClick={() => void remove(o)}
                          className="rounded-full bg-red-50 px-4 py-2 text-sm font-semibold text-red-800 disabled:opacity-50">
                          Delete record</button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
    </div>
  );
}
