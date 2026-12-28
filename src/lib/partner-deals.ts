import crypto from "crypto";

export const DEAL_MERCHANTS = [
  "Flipkart",
  "Amazon",
  "Myntra",
  "AJIO",
  "Meesho",
  "Other",
] as const;

export const DEAL_CATEGORIES = [
  "BIRTHDAY",
  "COUPLE",
  "FESTIVAL",
  "CORPORATE",
  "ELECTRONICS",
  "FASHION",
] as const;

export function isSafeAffiliateUrl(raw: string | null | undefined): boolean {
  const value = (raw || "").trim();
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function buildDealSlug(title: string): string {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);

  const suffix = crypto.randomBytes(2).toString("hex");
  return `${base || "partner-deal"}-${suffix}`;
}

export function calcDealDiscountPercent(offerPriceInr: number, mrpInr?: number | null): number {
  if (!mrpInr || mrpInr <= offerPriceInr || mrpInr <= 0) return 0;
  return Math.min(99, Math.round(((mrpInr - offerPriceInr) / mrpInr) * 100));
}
