export const config = {
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  // Demo system is OFF by default. It only runs when explicitly enabled.
  demoMode: process.env.NEXT_PUBLIC_DEMO_MODE === "true",
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "",
  liveTextSessions: process.env.NEXT_PUBLIC_LIVE_TEXT_SESSIONS === "true"
};
export const hasSupabase = () => Boolean(config.supabaseUrl && config.supabaseAnonKey);
export const hasStripe = () => Boolean(process.env.STRIPE_SECRET_KEY);
export const hasResend = () => Boolean(process.env.RESEND_API_KEY);
/** Server-side check (secret is undefined in the browser bundle). */
export const hasPayPal = () => Boolean(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET);
