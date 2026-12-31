import { NextResponse } from "next/server";
import { Resend } from "resend";
import { contactSchema } from "@/lib/validation";
import { hasResend } from "@/lib/config";
import { serviceClient } from "@/lib/supabase-server";
import { addTicket, addWaitlistEntry } from "@/lib/site-data";

/**
 * Contact form: stored as a support_tickets row when Supabase is configured;
 * otherwise saved to the admin-managed site store so it appears in the
 * admin panel Tickets section (and emailed via Resend too when configured).
 * Waitlist-topic messages also join the waitlist.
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
  // Built-in store: admin sees every ticket in the panel.
  const ticket = await addTicket({ name, email, topic, message });
  if (/waitlist/i.test(topic)) await addWaitlistEntry(email, "us", message.slice(0, 300)).catch(() => {});
  if (hasResend()) {
    const from = process.env.EMAIL_FROM || "CalmWords <hello@example.com>";
    const inbox = (from.match(/<([^>]+)>/)?.[1] || from).trim();
    const resend = new Resend(process.env.RESEND_API_KEY);
    const { error } = await resend.emails.send({
      from, to: inbox, replyTo: email,
      subject: `CalmWords contact: ${topic}`,
      text: `From: ${name} <${email}>\nTopic: ${topic}\n\n${message}`
    });
    void error;
  }
  return NextResponse.json({ ticketId: ticket.id.slice(0, 8).toUpperCase() }, { status: 201 });
}
