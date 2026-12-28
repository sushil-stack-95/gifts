import crypto from "crypto";

export const DEAL_MERCHANTS = [
  "Flipkart",
  "Amazon",
  "Myntra",
  "AJIO",
  "Meesho",
  "Brand Store",
  "Credit Cards",
  "Other",
] as const;

export const DEAL_CATEGORIES = [
  "BIRTHDAY",
  "COUPLE",
  "FESTIVAL",
  "CORPORATE",
  "ELECTRONICS",
  "BEAUTY",
  "HOME",
  "FASHION",
  "FINANCE",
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
  if (!mrpInr || offerPriceInr <= 0 || mrpInr <= offerPriceInr || mrpInr <= 0) return 0;
  return Math.min(99, Math.round(((mrpInr - offerPriceInr) / mrpInr) * 100));
}

function cleanEarnKaroDescription(rawDesc: string): string {
  return rawDesc
    .replace(/\s*(Shop Now|Apply Now)!\s*$/i, "")
    .replace(/Use Code:\s*([A-Z0-9]+)\s*to avail the offer/i, "Code: $1")
    .trim();
}

export interface ParsedEarnKaroDeal {
  title: string;
  subtitle: string;
  merchant: string;
  category: string;
  imageUrl: string | null;
  offerPriceInr: number;
  mrpInr: number | null;
  badgeText: string | null;
}

export function parseEarnKaroMetadata(html: string, shortUrl: string): ParsedEarnKaroDeal {
  const ogTitle =
    html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i)?.[1] ||
    html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:title["']/i)?.[1] ||
    "Partner Store Deal";
  const ogDesc =
    html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i)?.[1] ||
    html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:description["']/i)?.[1] ||
    "";
  const ogImage =
    html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)?.[1] ||
    html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i)?.[1] ||
    null;

  const cleanedDesc = cleanEarnKaroDescription(ogDesc);
  const combined = `${ogTitle} ${cleanedDesc}`.toLowerCase();

  let merchant = "Brand Store";
  if (ogTitle.toLowerCase().includes("flipkart") && !combined.includes("credit card")) {
    merchant = "Flipkart";
  } else if (ogTitle.toLowerCase().includes("myntra")) {
    merchant = "Myntra";
  } else if (ogTitle.toLowerCase().includes("amazon")) {
    merchant = "Amazon";
  } else if (ogTitle.toLowerCase().includes("ajio")) {
    merchant = "AJIO";
  } else if (combined.includes("credit card")) {
    merchant = "Credit Cards";
  }

  let category = "BIRTHDAY";
  if (merchant === "Credit Cards" || combined.includes("credit card")) {
    category = "FINANCE";
  } else if (
    combined.includes("skincare") ||
    combined.includes("perfume") ||
    combined.includes("edp") ||
    combined.includes("body butter") ||
    combined.includes("brillare") ||
    combined.includes("grooming")
  ) {
    category = "BEAUTY";
  } else if (
    combined.includes("handbag") ||
    combined.includes("jewellery") ||
    combined.includes("mango") ||
    combined.includes("myntra")
  ) {
    category = "FASHION";
  } else if (
    combined.includes("milton") ||
    combined.includes("heater") ||
    combined.includes("kettle") ||
    combined.includes("koala")
  ) {
    category = "HOME";
  } else if (
    combined.includes("massage") ||
    combined.includes("selfie") ||
    combined.includes("bp monitor")
  ) {
    category = "ELECTRONICS";
  }

  const priceMatch = cleanedDesc.match(/@\s*Rs\.?\s*(\d{2,6})/i);
  const mrpMatch = cleanedDesc.match(/Worth\s*Rs\.?\s*(\d{2,6})/i);
  const offerPriceInr = priceMatch ? Number(priceMatch[1]) : 0;
  const parsedMrp = mrpMatch ? Number(mrpMatch[1]) : null;
  const mrpInr = parsedMrp && parsedMrp > offerPriceInr ? parsedMrp : null;

  const pctMatch = cleanedDesc.match(/((?:Upto|Up to|Min|Flat)?\s*\d+(?:-\d+)?%\s*Off)/i);
  const codeMatch = cleanedDesc.match(/Code:\s*([A-Z0-9]+)/i);
  let badgeText: string | null = pctMatch ? pctMatch[1].trim() : null;
  if (codeMatch) {
    badgeText = badgeText ? `${badgeText} • Code ${codeMatch[1]}` : `Code: ${codeMatch[1]}`;
  } else if (!badgeText && merchant === "Credit Cards") {
    badgeText = combined.includes("lifetime free")
      ? "Lifetime Free Card"
      : combined.includes("cashback")
        ? "Unlimited Cashback"
        : "Partner Card Offer";
  }

  // Derive concise customer-friendly title
  let title = ogTitle.replace(/\s+New$/i, "").replace(/\s+store\s*\d*$/i, "").trim();
  const productInDesc = cleanedDesc.match(
    /(?:BLACK FRIDAY SALE IS LIVE!)?(?:Get\s+)?(.+?)(?:\s*@\s*Rs|\s+only on|\s+Only on|$)/i
  )?.[1];
  if (
    merchant === "Myntra" &&
    productInDesc &&
    productInDesc.length >= 6 &&
    !productInDesc.toLowerCase().includes("top brands")
  ) {
    title = productInDesc.trim();
  } else if (
    merchant === "Brand Store" &&
    productInDesc &&
    productInDesc.length >= 8 &&
    !productInDesc.toLowerCase().includes("award-winning")
  ) {
    title = `${ogTitle.replace(/\s+Store$/i, "")} — ${productInDesc.trim()}`.slice(0, 90);
  } else if (!title) {
    title = `Partner Deal (${shortUrl.split("/").pop() || "offer"})`;
  }

  return {
    title: title.slice(0, 110),
    subtitle: cleanedDesc.slice(0, 200) || `Verified ${merchant} partner offer`,
    merchant,
    category,
    imageUrl: ogImage,
    offerPriceInr,
    mrpInr,
    badgeText,
  };
}
