import { counselors, type Counselor } from "./data";
import type { Region } from "./regions";
export interface Intake {
  ageConfirmed: boolean; region: Region; jurisdiction: string; language: string;
  concerns: string[]; genderPreference?: "female" | "male" | "nonbinary" | "no-preference";
  communicationPreference?: string; responseSchedule?: string; budget?: string; consent: boolean;
}
export interface Match { counselor: Counselor; score: number; reasons: string[]; }
export type MatchResult =
  | { status: "under-18"; matches: [] }
  | { status: "waitlist"; matches: [] }
  | { status: "matched"; matches: Match[] };
export function matchCounselors(intake: Intake, pool: Counselor[] = counselors): MatchResult {
  if (!intake.ageConfirmed) return { status: "under-18", matches: [] };
  if (!intake.consent) return { status: "waitlist", matches: [] };
  const eligible = pool.filter(c =>
    c.region === intake.region &&
    c.jurisdictions.includes(intake.jurisdiction) &&
    c.languages.includes(intake.language) &&
    c.activeClients < c.capacity &&
    (!c.credentialExpires || new Date(c.credentialExpires) > new Date())
  );
  if (!eligible.length) return { status: "waitlist", matches: [] };
  const scored = eligible.map(c => {
    let score = 0; const reasons: string[] = [`Eligible in ${intake.jurisdiction}`, `Speaks ${intake.language}`];
    for (const concern of intake.concerns) if (c.specialties.includes(concern)) { score += 10; reasons.push(`Specialises in ${concern.toLowerCase()}`); }
    if (intake.genderPreference && intake.genderPreference !== "no-preference" && c.gender === intake.genderPreference) { score += 4; reasons.push("Matches your counselor preference"); }
    const headroom = c.capacity - c.activeClients; score += Math.min(headroom, 10) / 2;
    if (headroom >= 8) reasons.push("Good current availability");
    return { counselor: c, score, reasons };
  }).sort((a,b)=>b.score-a.score).slice(0,3);
  return { status: "matched", matches: scored };
}
