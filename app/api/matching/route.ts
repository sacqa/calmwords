import { NextResponse } from "next/server";
import { intakeSchema } from "@/lib/validation";
import { matchCounselors } from "@/lib/matching";
import { listPublicCounselors } from "@/lib/site-data";
export const dynamic = "force-dynamic";
export async function POST(req: Request){
  const parsed = intakeSchema.safeParse(await req.json().catch(()=>null));
  if (!parsed.success) return NextResponse.json({ error:"Invalid questionnaire answers." }, { status:400 });
  // Only verified + active counselors from the admin-managed pool can match.
  const pool = await listPublicCounselors();
  const result = matchCounselors(parsed.data, pool);
  // Intake answers are never sent to analytics or ads.
  return NextResponse.json({ status: result.status,
    matches: result.matches.map(m=>({ counselor: m.counselor, reasons: m.reasons })) });
}
