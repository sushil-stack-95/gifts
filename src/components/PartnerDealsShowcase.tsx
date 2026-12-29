"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Check, Copy, ExternalLink, Flame, Share2, ShoppingBag, Sparkles, Tag } from "lucide-react";
import { calcDealDiscountPercent } from "@/lib/partner-deals";
import { trackEvent } from "@/lib/analytics";

export interface PublicPartnerDeal {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  merchant: string;
  category: string;
  imageUrl: string | null;
  offerPriceInr: number;
  mrpInr: number | null;
  badgeText: string | null;
  clicks: number;
  featured: boolean;
}

const MERCHANT_STYLE: Record<string, string> = {
  Flipkart: "bg-blue-50 text-blue-700 border-blue-200",
  Amazon: "bg-amber-50 text-amber-800 border-amber-200",
  Myntra: "bg-pink-50 text-pink-700 border-pink-200",
  AJIO: "bg-stone-100 text-stone-800 border-stone-300",
  Meesho: "bg-purple-50 text-purple-700 border-purple-200",
  "Brand Store": "bg-teal-50 text-teal-800 border-teal-200",
  "Credit Cards": "bg-indigo-50 text-indigo-800 border-indigo-200",
};

function formatDealShareText(deal: PublicPartnerDeal, origin: string): string {
  const link = `${origin}/go/${encodeURIComponent(deal.slug)}`;
  const priceLine =
    deal.offerPriceInr > 0
      ? ` @ Rs.${deal.offerPriceInr}${deal.mrpInr ? ` (MRP Rs.${deal.mrpInr})` : ""}`
      : deal.badgeText
        ? ` — ${deal.badgeText}`
        : "";
  return `🔥 ${deal.title}${priceLine} on ${deal.merchant}\n👉 Grab Deal: ${link}`;
}

export function PartnerDealsShowcase({
  deals,
  compact = false,
  showFilters = true,
}: {
  deals: PublicPartnerDeal[];
  compact?: boolean;
  showFilters?: boolean;
}) {
  const [selectedMerchant, setSelectedMerchant] = useState<string>("ALL");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const merchantOptions = useMemo(() => {
    const unique = Array.from(new Set(deals.map((d) => d.merchant)));
    return ["ALL", ...unique];
  }, [deals]);

  const filtered = useMemo(() => {
    if (selectedMerchant === "ALL") return deals;
    return deals.filter((d) => d.merchant.toLowerCase() === selectedMerchant.toLowerCase());
  }, [deals, selectedMerchant]);

  const handleCopyDeal = async (deal: PublicPartnerDeal) => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://gifts.vibears.in";
    const text = formatDealShareText(deal, origin);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(deal.id);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleShareWhatsApp = (deal: PublicPartnerDeal) => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://gifts.vibears.in";
    const text = formatDealShareText(deal, origin);
    trackEvent("share_gift", { dealSlug: deal.slug, merchant: deal.merchant, channel: "whatsapp" });
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  };

  if (deals.length === 0) {
    if (compact) return null;
    return (
      <div className="rounded-3xl border border-dashed border-[#D6CFC4] bg-white p-12 text-center space-y-3">
        <Tag className="h-8 w-8 text-[#C2410C] mx-auto" />
        <h2 className="font-serif text-xl font-bold text-[#1C1917]">
          Partner Store Deals Coming Soon
        </h2>
        <p className="max-w-md mx-auto text-sm text-[#57534E]">
          Our curated Flipkart, Amazon, Myntra &amp; brand gift picks are being updated. Meanwhile,
          design custom 300 DPI mugs, tees, and plaques in our catalog!
        </p>
        <Link
          href="/catalog"
          className="inline-flex items-center gap-2 rounded-full bg-[#C2410C] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#9A3412]"
        >
          <Sparkles className="h-3.5 w-3.5" /> Browse Custom Gifts
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {showFilters && (
        <div className="flex flex-wrap gap-2">
          {merchantOptions.map((store) => {
            const active = selectedMerchant === store;
            const count =
              store === "ALL" ? deals.length : deals.filter((d) => d.merchant === store).length;
            return (
              <button
                key={store}
                type="button"
                onClick={() => setSelectedMerchant(store)}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-[#1C1917] text-white"
                    : "border border-[#D6CFC4] bg-white text-[#44403C] hover:border-[#C2410C]"
                }`}
              >
                {store === "ALL" ? `All Partner Deals (${count})` : `${store} (${count})`}
              </button>
            );
          })}
        </div>
      )}

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((deal) => {
          const discountPct = calcDealDiscountPercent(deal.offerPriceInr, deal.mrpInr);
          const merchantCls =
            MERCHANT_STYLE[deal.merchant] || "bg-[#FAF7F2] text-[#44403C] border-[#D6CFC4]";
          const isCardDeal = deal.category === "FINANCE" || deal.merchant === "Credit Cards";

          return (
            <article
              key={deal.id}
              className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-[#E7E0D6] bg-white shadow-xs transition-all hover:border-[#C2410C]/40 hover:shadow-md"
            >
              <div>
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#FAF7F2] border-b border-[#F2ECE3]">
                  {deal.imageUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={deal.imageUrl}
                      alt={deal.title}
                      className="h-full w-full object-contain p-4 transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-[#A8A29E]">
                      <ShoppingBag className="h-10 w-10 text-[#C2410C]/60" />
                      <span className="text-xs font-medium">{deal.merchant} Partner Pick</span>
                    </div>
                  )}

                  <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${merchantCls}`}
                    >
                      {deal.merchant}
                    </span>
                    {discountPct > 0 && (
                      <span className="rounded-full bg-[#059669] px-2.5 py-0.5 text-[11px] font-bold text-white">
                        {discountPct}% OFF
                      </span>
                    )}
                  </div>

                  {deal.badgeText && (
                    <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-[#1C1917]/85 px-2.5 py-0.5 text-[10px] font-semibold text-white">
                      <Flame className="h-3 w-3 text-amber-400" />
                      {deal.badgeText}
                    </span>
                  )}
                </div>

                <div className="p-5 space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-[#78716C]">
                    <span className="font-semibold uppercase tracking-wider">{deal.category}</span>
                    {deal.clicks > 0 && <span>{deal.clicks} clicks</span>}
                  </div>
                  <h3 className="font-serif text-lg font-bold text-[#1C1917] line-clamp-2">
                    {deal.title}
                  </h3>
                  {deal.subtitle && (
                    <p className="text-xs text-[#57534E] line-clamp-2">{deal.subtitle}</p>
                  )}
                </div>
              </div>

              <div className="border-t border-[#F2ECE3] px-5 py-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    {deal.offerPriceInr > 0 ? (
                      <div className="flex items-baseline gap-2">
                        <span className="font-serif text-xl font-bold text-[#1C1917]">
                          ₹{deal.offerPriceInr}
                        </span>
                        {deal.mrpInr && deal.mrpInr > deal.offerPriceInr && (
                          <span className="text-xs text-[#78716C] line-through">₹{deal.mrpInr}</span>
                        )}
                      </div>
                    ) : (
                      <span className="font-serif text-base font-bold text-[#059669]">
                        {deal.badgeText || "Exclusive Offer"}
                      </span>
                    )}
                    <p className="text-[10px] text-[#78716C]">Verified Partner Link</p>
                  </div>

                  <a
                    href={`/go/${encodeURIComponent(deal.slug)}`}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    onClick={() =>
                      trackEvent("deal_click", {
                        dealSlug: deal.slug,
                        merchant: deal.merchant,
                        value: deal.offerPriceInr,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#C2410C] px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-[#9A3412] transition-colors shrink-0"
                  >
                    {isCardDeal
                      ? "Apply Now"
                      : deal.offerPriceInr > 0
                        ? `Buy on ${deal.merchant}`
                        : "Grab Offer"}
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>

                <div className="flex items-center gap-2 pt-1 border-t border-[#F7F3EC]">
                  <button
                    type="button"
                    onClick={() => handleShareWhatsApp(deal)}
                    className="flex-1 inline-flex items-center justify-center gap-1 rounded-full border border-emerald-200 bg-emerald-50/70 py-1.5 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                  >
                    <Share2 className="h-3 w-3" /> Share on WhatsApp
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopyDeal(deal)}
                    className="inline-flex items-center justify-center gap-1 rounded-full border border-[#E7E0D6] bg-[#FAF7F2] px-3 py-1.5 text-[11px] font-semibold text-[#57534E] hover:border-[#C2410C] cursor-pointer"
                  >
                    {copiedId === deal.id ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-600" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" /> Copy
                      </>
                    )}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
