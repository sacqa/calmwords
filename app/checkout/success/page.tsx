"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link"; import { useSearchParams } from "next/navigation";

function SuccessInner() {
  const params = useSearchParams();
  const orderId = params.get("token") || "";
  const [state, setState] = useState<"working" | "ok" | "error">("working");
  const [message, setMessage] = useState("Confirming your PayPal payment…");
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return; started.current = true;
    if (!orderId) { setState("error"); setMessage("No PayPal order id was returned, so we cannot confirm a payment. If PayPal charged you, contact support — do not pay again."); return; }
    fetch("/api/paypal/capture-order", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId }) })
      .then(async res => {
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.ok) {
          setState("ok");
          setMessage(data.duplicate
            ? "This payment was already confirmed — you have not been charged twice."
            : "Payment confirmed through PayPal. Thank you.");
        } else {
          setState("error");
          setMessage(data.error || "We could not confirm your payment. If PayPal shows a completed payment, contact support with your order id — do not pay again.");
        }
      })
      .catch(() => { setState("error"); setMessage("We could not reach the server to confirm your payment. If PayPal shows a completed payment, contact support with your order id — do not pay again."); });
  }, [orderId]);
  return (
    <main className="paper grid min-h-screen place-items-center px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-deep/10 bg-white p-8 shadow-soft">
        <Link href="/" className="font-heading text-xl font-bold text-deep">CalmWords</Link>
        <h1 className="mt-4 text-3xl font-extrabold text-deep">
          {state === "working" ? "Confirming payment" : state === "ok" ? "Payment confirmed" : "Payment not confirmed"}
        </h1>
        <p role="status" className="mt-3 text-ink/75">{message}</p>
        {orderId && <p className="mt-3 text-sm text-ink/60">PayPal order: <span className="font-mono">{orderId}</span></p>}
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/auth/login" className="rounded-full bg-primary px-5 py-2.5 font-semibold text-white">Sign in</Link>
          <Link href="/us" className="rounded-full border border-deep/25 px-5 py-2.5 font-semibold">Back to CalmWords</Link>
        </div>
        <p className="mt-4 text-xs text-ink/60">CalmWords is not an emergency service and messages are not continuously monitored.</p>
      </div>
    </main>
  );
}
export default function Page() {
  return <Suspense fallback={<main className="paper grid min-h-screen place-items-center px-4"><p>Confirming your PayPal payment…</p></main>}><SuccessInner /></Suspense>;
}
