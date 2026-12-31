import { z } from "zod";
export const intakeSchema = z.object({
  ageConfirmed: z.boolean(), region: z.enum(["us","uk"]), jurisdiction: z.string().min(1),
  language: z.string().min(1), concerns: z.array(z.string()).min(1).max(5),
  genderPreference: z.enum(["female","male","nonbinary","no-preference"]).optional(),
  communicationPreference: z.string().max(200).optional(), responseSchedule: z.string().max(200).optional(),
  budget: z.string().max(100).optional(), consent: z.boolean()
});
export const messageSchema = z.object({ conversationId: z.string().min(1).max(100), body: z.string().trim().min(1).max(8000) });
export const contactSchema = z.object({ name: z.string().min(1).max(120), email: z.string().email(), topic: z.string().min(1).max(120), message: z.string().min(1).max(4000) });
export const checkoutSchema = z.object({ region: z.enum(["us","uk"]), planId: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100), counselorSlug: z.string().max(100).optional() });
export const paypalCaptureSchema = z.object({ orderId: z.string().min(5).max(64) });
export const credentialsSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(254),
  password: z.string().min(8, "Password must be at least 8 characters").max(200)
});
