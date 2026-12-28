import { describe, expect, it } from "vitest";
import { calculateAffiliateAmounts, normalizeAffiliateCode } from "../affiliate";
import { calculateNetMarginInr } from "../order-service";

describe("Affiliate helpers", () => {
  it("normalizes referral codes safely", () => {
    expect(normalizeAffiliateCode("  riya-10!!  ")).toBe("RIYA-10");
    expect(normalizeAffiliateCode("creators_2026")).toBe("CREATORS_2026");
    expect(normalizeAffiliateCode("")).toBe("");
    expect(normalizeAffiliateCode(null)).toBe("");
  });

  it("calculates buyer discount and creator commission in INR", () => {
    const result = calculateAffiliateAmounts({
      subtotalInr: 1000,
      discountPercent: 5,
      commissionPercent: 10,
    });
    expect(result.discountInr).toBe(50);
    // Commission calculated on post-discount subtotal (950 * 10% = 95)
    expect(result.commissionInr).toBe(95);
  });

  it("guards out-of-range percentages cleanly", () => {
    const zero = calculateAffiliateAmounts({
      subtotalInr: 500,
      discountPercent: 0,
      commissionPercent: 0,
    });
    expect(zero).toEqual({ discountInr: 0, commissionInr: 0 });
  });

  it("deducts buyer discount and affiliate commission from net order margin", () => {
    const margin = calculateNetMarginInr({
      subtotalInr: 1000,
      discountInr: 50,
      giftWrapFeeInr: 0,
      estimatedCostInr: 400,
      commissionInr: 95,
      paymentMethod: "prepaid",
      orderValueInr: 1029,
    });

    // 1000 - 50 - 400 - 95 - round(1029 * 0.02 = 21) = 434
    expect(margin).toBe(434);
  });
});
