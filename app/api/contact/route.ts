import { NextResponse } from "next/server"; import { contactSchema } from "@/lib/validation"; import { demoStore } from "@/lib/store";
export async function POST(req: Request){
  const parsed = contactSchema.safeParse(await req.json().catch(()=>null));
  if (!parsed.success) return NextResponse.json({ error:"Please complete every field with a valid email." }, { status:400 });
  const ticketId = `CW-${Math.floor(100000 + Math.random()*900000)}`;
  demoStore.tickets.push({ ticketId, ...parsed.data, createdAt:new Date().toISOString(), status:"open" });
  return NextResponse.json({ ticketId, demo:true }, { status:201 });
}
