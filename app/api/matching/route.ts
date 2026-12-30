import { NextResponse } from "next/server"; import { intakeSchema } from "@/lib/validation"; import { matchCounselors } from "@/lib/matching";
export async function POST(req: Request){
  const parsed = intakeSchema.safeParse(await req.json().catch(()=>null));
  if (!parsed.success) return NextResponse.json({ error:"Invalid questionnaire answers." }, { status:400 });
  const result = matchCounselors(parsed.data);
  // Return slugs/reasons only; intake answers are never sent to analytics or ads.
  return NextResponse.json({ status: result.status,
    matches: result.matches.map(m=>({ slug:m.counselor.slug, name:m.counselor.name, reasons:m.reasons })) });
}
