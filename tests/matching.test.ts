import { describe, it, expect } from "vitest";
import { matchCounselors } from "@/lib/matching";
import type { Counselor } from "@/lib/data";
const base = { ageConfirmed:true, region:"uk" as const, jurisdiction:"England", language:"English",
  concerns:["Anxiety"], consent:true };
function counselor(over: Partial<Counselor>): Counselor {
  return { slug:"counselor-one", name:"Counselor One", region:"uk", title:"Counsellor",
    credentials:"Verified registration", specialties:["Anxiety"], languages:["English"],
    jurisdictions:["England"], replyWindow:"Mon–Fri", workingDays:"Mon–Fri",
    approach:"Plain language.", gender:"female", capacity:20, activeClients:5,
    credentialExpires:"2099-01-01", verifiedOn:"2026-01-01", ...over };
}
const pool = [
  counselor({}),
  counselor({ slug:"counselor-two", name:"Counselor Two", specialties:["Social anxiety"], activeClients:18 }),
  counselor({ slug:"counselor-three", name:"Counselor Three", jurisdictions:["Scotland"] })
];
describe("matching", () => {
  it("live pool is empty until verified counselors are onboarded, so matching waitlists", () => {
    expect(matchCounselors(base).status).toBe("waitlist");
  });
  it("matches eligible counselors with reasons, max 3", () => {
    const r = matchCounselors(base, pool);
    expect(r.status).toBe("matched");
    if (r.status==="matched") {
      expect(r.matches.length).toBeGreaterThan(0); expect(r.matches.length).toBeLessThanOrEqual(3);
      expect(r.matches[0].reasons.join(" ")).toContain("England");
      expect(r.matches.every(m=>m.counselor.jurisdictions.includes("England"))).toBe(true);
    }
  });
  it("under-18 gets no match", () => {
    expect(matchCounselors({ ...base, ageConfirmed:false }, pool).status).toBe("under-18");
  });
  it("no consent means no match", () => {
    expect(matchCounselors({ ...base, consent:false }, pool).status).toBe("waitlist");
  });
  it("ineligible jurisdiction/language waitlists instead of charging", () => {
    expect(matchCounselors({ ...base, language:"Spanish" }, pool).status).toBe("waitlist");
    expect(matchCounselors({ ...base, region:"us", jurisdiction:"California", language:"Punjabi" }, pool).status).toBe("waitlist");
  });
  it("ranks specialty fit first", () => {
    const r = matchCounselors({ ...base, concerns:["Social anxiety"] }, pool);
    if (r.status==="matched") expect(r.matches[0].counselor.slug).toBe("counselor-two");
  });
  it("full or expired-credential counselors are ineligible", () => {
    const full = [counselor({ activeClients:20 })];
    const expired = [counselor({ credentialExpires:"2020-01-01" })];
    expect(matchCounselors(base, full).status).toBe("waitlist");
    expect(matchCounselors(base, expired).status).toBe("waitlist");
  });
});
