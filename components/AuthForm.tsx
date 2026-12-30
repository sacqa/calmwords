"use client";
import { useState } from "react"; import { useRouter } from "next/navigation"; import { useForm } from "react-hook-form";
import { signIn, signUp, resetPassword } from "@/lib/auth";
export default function AuthForm({ mode }: { mode: "login"|"register"|"forgot" }) {
  const router = useRouter(); const [msg, setMsg] = useState(""); const [isError, setIsError] = useState(false);
  const { register, handleSubmit, formState:{ errors, isSubmitting } } = useForm<{email:string;password:string}>();
  async function onSubmit(v:{email:string;password:string}) {
    setMsg(""); setIsError(false);
    try {
      if (mode==="forgot") { await resetPassword(v.email); setMsg("Reset link sent — check your email."); return; }
      if (mode==="register") {
        const r = await signUp(v.email, v.password);
        if (r.needsConfirmation) { setMsg("Account created. Check your email to confirm your address, then sign in."); return; }
        router.push(r.redirect); return;
      }
      const r = await signIn(v.email, v.password);
      router.push(r.redirect);
    } catch (e) { setIsError(true); setMsg(e instanceof Error ? e.message : "Something went wrong. Please try again."); }
  }
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 glass-strong rounded-3xl p-5 sm:p-6">
      <div><label htmlFor="email" className="font-semibold">Email</label>
        <input id="email" type="email" autoComplete="email" className="mt-1 w-full glass-input rounded-2xl px-4 py-3"
          {...register("email",{required:"Email is required",pattern:{value:/^[^\s@]+@[^\s@]+\.[^\s@]+$/,message:"Enter a valid email address"}})} />
        {errors.email && <p className="text-sm text-red-700">{errors.email.message}</p>}</div>
      {mode!=="forgot" && <div><label htmlFor="password" className="font-semibold">Password</label>
        <input id="password" type="password" autoComplete={mode==="register"?"new-password":"current-password"}
          className="mt-1 w-full glass-input rounded-2xl px-4 py-3" {...register("password",{required:"Password is required",minLength:{value:8,message:"At least 8 characters"}})} />
        {errors.password && <p className="text-sm text-red-700">{errors.password.message}</p>}</div>}
      <button disabled={isSubmitting} className="w-full btn-primary rounded-full py-3 font-semibold disabled:opacity-50">
        {isSubmitting?"Please wait…":mode==="login"?"Sign in":mode==="register"?"Create account":"Send reset link"}</button>
      {msg && <p role={isError?"alert":"status"} className={`rounded-2xl p-3 text-sm ${isError?"bg-red-50 text-red-800":"glass-mint"}`}>{msg}</p>}
    </form>
  );
}
