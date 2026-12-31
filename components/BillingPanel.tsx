"use client";
/** Customer billing: their own orders, bank-transfer instructions for
 *  pending orders, and a transfer proof-note field. */
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

interface Bank { [k: string]: string }
interface Order {
  id: string; method: string; reference: string; planName: string; region: string;
  amount: string; currency: string; status: string; createdAt: string;
  expiresAt: string | null; paidAt: string | null; proofNote: string; bank: Bank | null;
}

const STATUS_LABEL: Record<string, string> = {
  pending: "Pending", pending_payment: "Pending payment — waiting for your transfer",
  paid: "Paid — plan active", COMPLETED: "Paid — plan active",
  cancelled: "Cancelled", refunded: "Refunded", failed: "Failed"
};

export default function BillingPanel() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState("");
  const [proof, setProof] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/orders/mine");
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(String(data.error || "Could not load your orders."));
      setOrders((data.orders as Order[]) || []);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not load your orders."); setOrders([]); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function saveProof(order: Order) {
    setBusy(true); setMsg(""); setError("");
    try {
      const res = await fetch(`/api/orders/${order.id}/proof`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ proofNote: proof[order.id] || "" })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(String(data.error || "Could not save your note."));
      setMsg("Transfer note saved. We will confirm your plan once the money arrives.");
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save your note."); }
    finally { setBusy(false); }
  }

  if (orders === null) return <p className="glass rounded-3xl p-6 text-deep">Loading your orders…</p>;

  return (
    <div className="space-y-5">
      {msg && <p role="status" className="glass-mint rounded-2xl p-3 text-sm font-medium text-deep">{msg}</p>}
      {error && <p role="alert" className="glass-peach rounded-2xl p-3 text-sm font-medium text-deep">{error}</p>}
      {orders.length === 0 ? (
        <section className="glass-strong rounded-[2rem] p-5 sm:p-6">
          <h2 className="text-xl font-bold text-deep">No orders yet</h2>
          <p className="mt-2 text-ink/75">You have no active plan and nothing has been charged. Checkout
            opens only when a verified counselor can be matched to you — then you can pay by PayPal or
            bank transfer, whichever you prefer, and your orders will appear here.</p>
        </section>
      ) : orders.map(o => (
        <article key={o.id} className="glass-strong rounded-[2rem] p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <h2 className="font-heading text-lg font-bold text-deep">
                {o.planName} — {o.currency} {o.amount}</h2>
              <p className="text-sm text-ink/70">
                {o.method === "bank_transfer" ? "Bank transfer" : "PayPal"} ·{" "}
                {STATUS_LABEL[o.status] || o.status} ·{" "}
                {new Date(o.createdAt).toLocaleDateString("en-GB")}
                {o.reference ? <> · ref <span className="font-mono font-semibold">{o.reference}</span></> : null}
              </p>
            </div>
          </div>
          {o.bank && (
            <div className="mt-4 glass-mint rounded-3xl p-5 text-deep">
              <h3 className="font-heading font-bold">Transfer details</h3>
              <p className="mt-1 text-sm">Please transfer exactly <strong>{o.currency} {o.amount}</strong> and
                quote reference <strong className="font-mono">{o.reference}</strong>
                {o.expiresAt ? <> by {new Date(o.expiresAt).toLocaleDateString("en-GB")}</> : null}.
                Your plan starts once we confirm the money arrived.</p>
              <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                {[["Bank", o.bank.bankName], ["Account title", o.bank.accountTitle],
                  ["IBAN", o.bank.iban], ["Account number", o.bank.accountNumber],
                  ["SWIFT / BIC", o.bank.swift], ["Routing / sort code", o.bank.routingCode],
                  ["Currency note", o.bank.currencyNote]].filter(([, v]) => v).map(([k, v]) => (
                  <div key={k}><dt className="font-semibold">{k}</dt><dd className="break-all">{v}</dd></div>))}
              </dl>
              {o.bank.instructions && <p className="mt-3 text-sm">{o.bank.instructions}</p>}
              <div className="mt-4">
                <label htmlFor={`proof-${o.id}`} className="font-semibold">
                  Already transferred? Add your receipt / transaction reference</label>
                <div className="mt-2 flex flex-wrap gap-2">
                  <input id={`proof-${o.id}`} className="glass-input min-w-56 flex-1 rounded-2xl px-4 py-3"
                    placeholder={o.proofNote || "e.g. transaction ID from your bank"}
                    value={proof[o.id] ?? o.proofNote}
                    onChange={e => setProof(prev => ({ ...prev, [o.id]: e.target.value }))} />
                  <button disabled={busy} onClick={() => void saveProof(o)}
                    className="btn-primary rounded-full px-5 py-2.5 font-semibold disabled:opacity-50">
                    Save note</button>
                </div>
              </div>
            </div>
          )}
        </article>
      ))}
      <p className="text-sm text-ink/65">Payments run through PayPal or bank transfer — your choice at
        checkout. No health, intake or message data is sent to any payment provider, only plan and region.
        Questions about a payment? <Link href="/us/contact" className="font-semibold text-primary underline">Contact support</Link>.</p>
    </div>
  );
}
