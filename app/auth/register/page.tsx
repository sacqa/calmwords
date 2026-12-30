import Link from "next/link"; import AuthForm from "@/components/AuthForm"; import { config, hasSupabase } from "@/lib/config";
export const metadata = { title: "Create your account", robots: { index:false, follow:false } };
export default function Page() {
  return <main className="paper grid min-h-screen place-items-center px-4 py-12"><div className="w-full max-w-md">
    <Link href="/" className="font-heading text-xl font-bold text-deep">CalmWords</Link>
    <h1 className="mt-4 text-3xl font-extrabold text-deep">Create your account</h1>
    {config.demoMode && <p className="mb-6 mt-2 text-ink/70">Demo mode is enabled for this preview.</p>}
    {!config.demoMode && hasSupabase() && <p className="mb-6 mt-2 text-ink/70">Sign in securely with your CalmWords account.</p>}
    <AuthForm mode="register" />
    <p className="mt-5 text-sm text-ink/70">
      <Link className="font-semibold text-primary" href="/auth/login">Login</Link> · 
      <Link className="font-semibold text-primary" href="/auth/register">Register</Link> · 
      <Link className="font-semibold text-primary" href="/auth/forgot-password">Forgot password</Link>
    </p>
  </div></main>;
}
