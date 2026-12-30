import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: {
    colors: { primary: "#246B59", deep: "#173E35", mint: "#EAF5EF", warm: "#FAF9F6", peach: "#F5D9C9", ink: "#172D28" },
    fontFamily: { heading: ["Manrope", "Plus Jakarta Sans", "system-ui", "sans-serif"], body: ["Inter", "system-ui", "sans-serif"] },
    boxShadow: { soft: "0 18px 50px rgba(23,62,53,.10)" }
  }},
  plugins: []
};
export default config;
