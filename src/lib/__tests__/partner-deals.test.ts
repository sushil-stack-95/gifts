import { describe, expect, it } from "vitest";
import {
  buildDealSlug,
  calcDealDiscountPercent,
  isSafeAffiliateUrl,
} from "../partner-deals";

describe("Partner / EarnKaro Deals helpers", () => {
  it("validates only safe http/https affiliate URLs", () => {
    expect(isSafeAffiliateUrl("https://ekaro.in/enkr20261228s12345")).toBe(true);
    expect(isSafeAffiliateUrl("http://amzn.to/3xyz")).toBe(true);
    expect(isSafeAffiliateUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeAffiliateUrl("")).toBe(false);
  });

  it("generates URL-safe deal slugs", () => {
    const slug = buildDealSlug("Boat Rockerz 450 Wireless Gift!");
    expect(slug).toMatch(/^boat-rockerz-450-wireless-gift-[a-f0-9]{4}$/);
  });

  it("calculates percentage discount cleanly", () => {
    expect(calcDealDiscountPercent(999, 1999)).toBe(50);
    expect(calcDealDiscountPercent(500, 500)).toBe(0);
    expect(calcDealDiscountPercent(500, null)).toBe(0);
  });
});
