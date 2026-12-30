import { NextResponse } from "next/server"; import { contactSchema } from "@/lib/validation";
import { demoStore } from "@/lib/store"; import { config, hasSupabase, hasResend } from "@/lib/config";
export async function POST(req: Request) {
  const parsed = contactSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please complete every field with a valid email." }, { status: 400 });
  if (!config.demoMode && !hasSupabase() && !hasResend()) {
    return NextResponse.json(
      { error: "Our contact form is not connected yet, so your message was not stored. Please try again once accounts open." },
      { status: 503 });
  }
  const ticketId = `CW-${Math.floor(100000 + Math.random() * 900000)}`;
  demoStore.tickets.push({ ticketId, ...parsed.data, createdAt: new Date().toISOString(), status: "open" });
  return NextResponse.json({ ticketId, demo: config.demoMode }, { status: 201 });
}
