/** Privacy-preserving aggregate events only. Never send concerns, identifiers or message content. */
export type AnalyticsEvent = "landing_view" | "pricing_view" | "get_started_click" | "registration_complete" | "checkout_complete";
export function track(event: AnalyticsEvent, region?: "us" | "uk") {
  if (typeof window === "undefined") return;
  if (localStorage.getItem("calmwords_consent") !== "granted") return;
  // Wire to a privacy-preserving analytics provider here; payload is aggregate-only by design.
  console.info("[analytics]", event, region ?? "");
}
