import { NextResponse } from "next/server";
import { z } from "zod";
import { addWaitlistEntry } from "@/lib/site-data";
import { checkRateLimit, clientIp, AuthError } from "@/lib/builtin-auth";
const schema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  region: z.enum(["us", "uk"]),
  note: z.string().trim().max(300).optional()
});
export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  try {
    checkRateLimit(`waitlist:${clientIp(req)}:${parsed.data.email}`);
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  }
  await addWaitlistEntry(parsed.data.email, parsed.data.region, parsed.data.note || "");
  return NextResponse.json({ ok: true }, { status: 201 });
}
