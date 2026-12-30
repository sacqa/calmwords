import Link from "next/link";
export const metadata = { title: "Checkout cancelled", robots: { index: false, follow: false } };
export default function Page() {
  return (
    <main className="paper grid min-h-screen place-items-center px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-deep/10 bg-white p-8 shadow-soft">
        <Link href="/" className="font-heading text-xl font-bold text-deep">CalmWords</Link>
        <h1 className="mt-4 text-3xl font-extrabold text-deep">Checkout cancelled</h1>
        <p className="mt-3 text-ink/75">You cancelled at PayPal, so no payment was taken. You are welcome back whenever writing feels easier than talking.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/us/get-started" className="rounded-full bg-primary px-5 py-2.5 font-semibold text-white">Try again (US)</Link>
          <Link href="/uk/get-started" className="rounded-full border border-deep/25 px-5 py-2.5 font-semibold">Try again (UK)</Link>
        </div>
      </div>
    </main>
  );
}
