import { Resend } from "resend"; import { hasResend } from "./config";
/** Generic, discreet transactional email. NEVER include message or clinical content. */
export const emailTemplates = {
  welcome: { subject: "Welcome to CalmWords", body: "Your account is ready. Sign in to continue where you left off." },
  verify: { subject: "Verify your email", body: "Use the secure link in this email to verify your address." },
  passwordReset: { subject: "Reset your password", body: "Use the secure link in this email to choose a new password." },
  payment: { subject: "Payment confirmed", body: "Your payment was confirmed. Your invoice is available in billing settings." },
  renewal: { subject: "Your plan renews soon", body: "Your plan is set to renew. You can pause or cancel any time in billing settings." },
  paymentFailed: { subject: "We could not process your payment", body: "Please update your payment method in billing settings to keep access." },
  newMessage: { subject: "You have a new message", body: "Sign in to CalmWords to read it. For your privacy, message content is never included in email." },
  assigned: { subject: "Your counselor is ready", body: "Sign in to see your counselor and start writing when you are ready." },
  expiring: { subject: "Your plan ends soon", body: "Your current plan period is ending. Renew, pause or cancel in billing settings." },
  cancelled: { subject: "Cancellation confirmed", body: "Your subscription will not renew. Access continues to the end of the paid period." },
  support: { subject: "Support update", body: "There is an update on your support request. Sign in to view it." }
} as const;
export async function sendEmail(to: string, template: keyof typeof emailTemplates) {
  if (!hasResend()) return { demo: true, template, to };
  const resend = new Resend(process.env.RESEND_API_KEY);
  const t = emailTemplates[template];
  const { data, error } = await resend.emails.send({ from: process.env.EMAIL_FROM || "CalmWords <hello@example.com>", to, subject: t.subject, text: t.body });
  if (error) throw new Error(error.message);
  return { demo: false, id: data?.id };
}
