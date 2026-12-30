import { describe, it, expect } from "vitest";
import { formatPrice, planPrice, isEntitled } from "@/lib/pricing";
describe("pricing & entitlement", () => {
  it("regional prices match the brief", () => {
    expect(planPrice("us","starter")).toBe(39); expect(planPrice("us","standard")).toBe(129);
    expect(planPrice("us","premium")).toBe(199); expect(planPrice("uk","starter")).toBe(29);
    expect(planPrice("uk","standard")).toBe(99); expect(planPrice("uk","premium")).toBe(159);
  });
  it("formats currency per region", () => {
    expect(formatPrice("us",129)).toContain("129"); expect(formatPrice("uk",99)).toContain("99");
  });
  it("entitlement requires active status and future period end", () => {
    const future = new Date(Date.now()+86400000).toISOString();
    const past = new Date(Date.now()-86400000).toISOString();
    expect(isEntitled({status:"active",currentPeriodEnd:future})).toBe(true);
    expect(isEntitled({status:"active",currentPeriodEnd:past})).toBe(false);
    expect(isEntitled({status:"canceled",currentPeriodEnd:future})).toBe(false);
    expect(isEntitled(null)).toBe(false);
  });
});
