export function normalizeAffiliateCode(raw: string | null | undefined): string {
  return (raw || "")
    .toUpperCase()
    .trim()
    .replace(/[^A-Z0-9_-]/g, "")
    .slice(0, 24);
}

export function calculateAffiliateAmounts(params: {
  subtotalInr: number;
  discountPercent: number;
  commissionPercent: number;
}): { discountInr: number; commissionInr: number } {
  const subtotal = Math.max(0, Math.round(params.subtotalInr));
  const discPct = Math.max(0, Math.min(50, params.discountPercent));
  const commPct = Math.max(0, Math.min(50, params.commissionPercent));

  const discountInr = Math.round((subtotal * discPct) / 100);
  const netMerchandise = Math.max(0, subtotal - discountInr);
  const commissionInr = Math.round((netMerchandise * commPct) / 100);

  return { discountInr, commissionInr };
}
