import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: {
    colors: { primary: "#246B59", deep: "#173E35", mint: "#EAF5EF", warm: "#FAF9F6", peach: "#F5D9C9", ink: "#172D28" },
    fontFamily: { heading: ["Manrope", "Plus Jakarta Sans", "system-ui", "sans-serif"], body: ["Inter", "system-ui", "sans-serif"] },
    boxShadow: { soft: "0 24px 60px -28px rgba(23,62,53,.35)", glass: "inset 0 1px 0 rgba(255,255,255,.85), 0 24px 60px -28px rgba(23,62,53,.35)" }
  }},
  plugins: []
};
export default config;
