import { describe, it, expect } from "vitest";
import { matchCounselors } from "@/lib/matching";
const base = { ageConfirmed:true, region:"uk" as const, jurisdiction:"England", language:"English",
  concerns:["Anxiety"], consent:true };
describe("matching", () => {
  it("matches eligible counselors with reasons, max 3", () => {
    const r = matchCounselors(base);
    expect(r.status).toBe("matched");
    if (r.status==="matched") {
      expect(r.matches.length).toBeGreaterThan(0); expect(r.matches.length).toBeLessThanOrEqual(3);
      expect(r.matches[0].reasons.join(" ")).toContain("England");
      expect(r.matches.every(m=>m.counselor.jurisdictions.includes("England"))).toBe(true);
    }
  });
  it("under-18 gets no match", () => {
    expect(matchCounselors({ ...base, ageConfirmed:false }).status).toBe("under-18");
  });
  it("no consent means no match", () => {
    expect(matchCounselors({ ...base, consent:false }).status).toBe("waitlist");
  });
  it("ineligible jurisdiction/language waitlists instead of charging", () => {
    expect(matchCounselors({ ...base, language:"Spanish" }).status).toBe("waitlist");
    expect(matchCounselors({ ...base, region:"us", jurisdiction:"California", language:"Punjabi" }).status).toBe("waitlist");
  });
  it("ranks specialty fit first", () => {
    const r = matchCounselors({ ...base, concerns:["Social anxiety"] });
    if (r.status==="matched") expect(r.matches[0].counselor.slug).toBe("eleanor-h");
  });
});
