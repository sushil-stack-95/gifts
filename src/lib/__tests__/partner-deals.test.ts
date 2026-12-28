import { describe, expect, it } from "vitest";
import {
  buildDealSlug,
  calcDealDiscountPercent,
  isSafeAffiliateUrl,
  parseEarnKaroMetadata,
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
    expect(calcDealDiscountPercent(0, 1000)).toBe(0);
    expect(calcDealDiscountPercent(500, null)).toBe(0);
  });

  it("parses EarnKaro redirect HTML metadata cleanly", () => {
    const html = `
      <meta property="og:title" content="Myntra New" />
      <meta property="og:image" content="https://asset21.ckassets.com/resources/image/stores/myntra-new.png" />
      <meta property="og:description" content="Get Minara Luxury Woman EDP Gift Set (Set of 4) @ Rs 220 Worth Rs 1299 Only on MyntraShop Now!" />
    `;
    const parsed = parseEarnKaroMetadata(html, "https://myntr.it/X6uj98y");
    expect(parsed.merchant).toBe("Myntra");
    expect(parsed.category).toBe("BEAUTY");
    expect(parsed.offerPriceInr).toBe(220);
    expect(parsed.mrpInr).toBe(1299);
    expect(parsed.title).toContain("Minara Luxury Woman EDP Gift Set");
    expect(parsed.imageUrl).toContain("myntra-new.png");
  });
});
