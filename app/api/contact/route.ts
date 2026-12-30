import { NextResponse } from "next/server";
import { Resend } from "resend";
import { contactSchema } from "@/lib/validation";
import { hasResend } from "@/lib/config";
import { serviceClient } from "@/lib/supabase-server";

/**
 * Contact form: stored as a support_tickets row when Supabase is configured,
 * otherwise emailed via Resend when that is configured. If neither is
 * connected the form honestly says so (503) and nothing is kept.
 */
export async function POST(req: Request) {
  const parsed = contactSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please complete every field with a valid email." }, { status: 400 });
  const { name, email, topic, message } = parsed.data;

  const service = serviceClient();
  if (service) {
    const { data, error } = await service.from("support_tickets")
      .insert({ email, topic, body: message })
      .select("id").single();
    if (!error && data) {
      return NextResponse.json({ ticketId: String(data.id).slice(0, 8).toUpperCase() }, { status: 201 });
    }
  }
  if (hasResend()) {
    const from = process.env.EMAIL_FROM || "CalmWords <hello@example.com>";
    const inbox = (from.match(/<([^>]+)>/)?.[1] || from).trim();
    const resend = new Resend(process.env.RESEND_API_KEY);
    const { error } = await resend.emails.send({
      from, to: inbox, replyTo: email,
      subject: `CalmWords contact: ${topic}`,
      text: `From: ${name} <${email}>\nTopic: ${topic}\n\n${message}`
    });
    if (!error) return NextResponse.json({ ticketId: "EMAIL" }, { status: 201 });
  }
  return NextResponse.json(
    { error: "Our contact form is not connected yet, so your message was not stored. Please try again once accounts open." },
    { status: 503 });
}
