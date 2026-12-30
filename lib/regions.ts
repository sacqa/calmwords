export type Region = "us" | "uk";
export const REGIONS: Region[] = ["us", "uk"];
export function isRegion(v: string): v is Region { return v === "us" || v === "uk"; }
export interface RegionConfig {
  code: Region; country: string; locale: string; currency: "USD" | "GBP"; symbol: string;
  counseling: string; counselor: string; counselors: string; personalized: string; behavior: string;
  jurisdictions: string[]; crisis: { name: string; detail: string }[];
}
export const regionConfig: Record<Region, RegionConfig> = {
  us: {
    code: "us", country: "United States", locale: "en-US", currency: "USD", symbol: "$",
    counseling: "counseling", counselor: "counselor", counselors: "counselors",
    personalized: "personalized", behavior: "behavior",
    jurisdictions: ["California","New York","Texas","Florida","Washington","Illinois","Colorado","Other US state"],
    crisis: [
      { name: "988 Suicide and Crisis Lifeline", detail: "Call or text 988 in the US, 24/7." },
      { name: "Emergency", detail: "Call 911 if you or someone else is in immediate danger." },
      { name: "Crisis Text Line", detail: "Text HOME to 741741 to reach a live crisis counselor." }
    ]
  },
  uk: {
    code: "uk", country: "United Kingdom", locale: "en-GB", currency: "GBP", symbol: "£",
    counseling: "counselling", counselor: "counsellor", counselors: "counsellors",
    personalized: "personalised", behavior: "behaviour",
    jurisdictions: ["England","Scotland","Wales","Northern Ireland"],
    crisis: [
      { name: "Samaritans", detail: "Call 116 123 free in the UK and Ireland, 24/7." },
      { name: "Emergency", detail: "Call 999 if you or someone else is in immediate danger." },
      { name: "Shout", detail: "Text SHOUT to 85258 for 24/7 text support in the UK." }
    ]
  }
};
export function otherRegion(r: Region): Region { return r === "us" ? "uk" : "us"; }
export function regionPath(r: Region, path = "") { return `/${r}${path}`; }
