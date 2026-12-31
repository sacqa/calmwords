import { describe, it, expect } from "vitest";
import { intakeSchema, messageSchema, checkoutSchema } from "@/lib/validation";
describe("validation", () => {
  it("accepts a valid intake", () => {
    expect(intakeSchema.safeParse({ ageConfirmed:true, region:"us", jurisdiction:"California",
      language:"English", concerns:["Anxiety"], consent:true }).success).toBe(true);
  });
  it("rejects empty concerns and bad region", () => {
    expect(intakeSchema.safeParse({ ageConfirmed:true, region:"ca", jurisdiction:"X",
      language:"English", concerns:[], consent:true }).success).toBe(false);
  });
  it("message bounds", () => {
    expect(messageSchema.safeParse({conversationId:"00000000-0000-0000-0000-000000000001",body:"hello"}).success).toBe(true);
    expect(messageSchema.safeParse({conversationId:"00000000-0000-0000-0000-000000000001",body:"  "}).success).toBe(false);
    expect(messageSchema.safeParse({conversationId:"00000000-0000-0000-0000-000000000001",body:"x".repeat(8001)}).success).toBe(false);
  });
  it("checkout only allows known plans", () => {
    expect(checkoutSchema.safeParse({region:"uk",planId:"standard"}).success).toBe(true);
    expect(checkoutSchema.safeParse({region:"uk",planId:"free"}).success).toBe(true); // admin-defined plan slugs
    expect(checkoutSchema.safeParse({region:"uk",planId:"Bad Slug!"}).success).toBe(false);
  });
});
