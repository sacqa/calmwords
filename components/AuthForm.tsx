"use client";
import { useState } from "react"; import { useRouter } from "next/navigation"; import { useForm } from "react-hook-form";
import { signIn, signUp, resetPassword, ACCOUNTS_NOT_OPEN } from "@/lib/auth";
import { hasSupabase } from "@/lib/config";
export default function AuthForm({ mode }: { mode: "login"|"register"|"forgot" }) {
  const router = useRouter(); const [msg, setMsg] = useState("");
  const { register, handleSubmit, formState:{ errors, isSubmitting } } = useForm<{email:string;password:string}>();
  async function onSubmit(v:{email:string;password:string}) {
    try {
      if (mode==="forgot") { await resetPassword(v.email); setMsg("Reset link sent — check your email."); return; }
      if (mode==="register") {
        const r = await signUp(v.email, v.password);
        if (r.needsConfirmation) { setMsg("Account created. Check your email to confirm your address, then sign in."); return; }
        router.push(r.redirect); return;
      }
      const r = await signIn(v.email, v.password);
      router.push(r.redirect);
    } catch (e) { setMsg(e instanceof Error ? e.message : "Something went wrong. Please try again."); }
  }
  if (!hasSupabase()) return (
    <div className="rounded-3xl border border-deep/10 bg-white p-6 shadow-soft" role="status">
      <h2 className="font-heading text-xl font-bold text-deep">Accounts are not open yet</h2>
      <p className="mt-2 text-ink/75">{ACCOUNTS_NOT_OPEN} You can still read about how CalmWords works,
      see pricing, and check counselor eligibility — no account or payment is needed for that.</p>
    </div>
  );
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 rounded-3xl border border-deep/10 bg-white p-6 shadow-soft">
      <div><label htmlFor="email" className="font-semibold">Email</label>
        <input id="email" type="email" autoComplete="email" className="mt-1 w-full rounded-2xl border border-deep/25 p-3"
          {...register("email",{required:"Email is required"})} />
        {errors.email && <p className="text-sm text-red-700">{errors.email.message}</p>}</div>
      {mode!=="forgot" && <div><label htmlFor="password" className="font-semibold">Password</label>
        <input id="password" type="password" autoComplete={mode==="register"?"new-password":"current-password"}
          className="mt-1 w-full rounded-2xl border border-deep/25 p-3" {...register("password",{required:"Password is required",minLength:{value:8,message:"At least 8 characters"}})} />
        {errors.password && <p className="text-sm text-red-700">{errors.password.message}</p>}</div>}
      <button disabled={isSubmitting} className="w-full rounded-full bg-primary py-3 font-semibold text-white disabled:opacity-50">
        {mode==="login"?"Sign in":mode==="register"?"Create account":"Send reset link"}</button>
      {msg && <p role="status" className="rounded-2xl bg-mint p-3 text-sm">{msg}</p>}
    </form>
  );
}
