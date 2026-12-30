export const config = {
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  demoMode: process.env.NEXT_PUBLIC_DEMO_MODE !== "false",
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "",
  liveTextSessions: process.env.NEXT_PUBLIC_LIVE_TEXT_SESSIONS === "true"
};
export const hasSupabase = () => Boolean(config.supabaseUrl && config.supabaseAnonKey);
export const hasStripe = () => Boolean(process.env.STRIPE_SECRET_KEY);
export const hasResend = () => Boolean(process.env.RESEND_API_KEY);
