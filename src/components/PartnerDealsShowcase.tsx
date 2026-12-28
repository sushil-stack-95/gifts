"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ExternalLink, Flame, ShoppingBag, Sparkles, Tag } from "lucide-react";
import { calcDealDiscountPercent } from "@/lib/partner-deals";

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

const STORE_FILTERS = ["ALL", "Flipkart", "Amazon", "Myntra", "AJIO", "Meesho"] as const;

const MERCHANT_STYLE: Record<string, string> = {
  Flipkart: "bg-blue-50 text-blue-700 border-blue-200",
  Amazon: "bg-amber-50 text-amber-800 border-amber-200",
  Myntra: "bg-pink-50 text-pink-700 border-pink-200",
  AJIO: "bg-stone-100 text-stone-800 border-stone-300",
  Meesho: "bg-purple-50 text-purple-700 border-purple-200",
};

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

  const filtered = useMemo(() => {
    if (selectedMerchant === "ALL") return deals;
    return deals.filter((d) => d.merchant.toLowerCase() === selectedMerchant.toLowerCase());
  }, [deals, selectedMerchant]);

  if (deals.length === 0) {
    if (compact) return null;
    return (
      <div className="rounded-3xl border border-dashed border-[#D6CFC4] bg-white p-12 text-center space-y-3">
        <Tag className="h-8 w-8 text-[#C2410C] mx-auto" />
        <h2 className="font-serif text-xl font-bold text-[#1C1917]">
          Partner Store Deals Coming Soon
        </h2>
        <p className="max-w-md mx-auto text-sm text-[#57534E]">
          Our curated Flipkart, Amazon, Myntra &amp; AJIO gift picks are being updated. Meanwhile,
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
          {STORE_FILTERS.map((store) => {
            const active = selectedMerchant === store;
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
                {store === "ALL" ? `All Partner Stores (${deals.length})` : store}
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

              <div className="border-t border-[#F2ECE3] px-5 py-4 flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="font-serif text-xl font-bold text-[#1C1917]">
                      ₹{deal.offerPriceInr}
                    </span>
                    {deal.mrpInr && deal.mrpInr > deal.offerPriceInr && (
                      <span className="text-xs text-[#78716C] line-through">₹{deal.mrpInr}</span>
                    )}
                  </div>
                  <p className="text-[10px] text-[#78716C]">Fulfilled via {deal.merchant}</p>
                </div>

                <a
                  href={`/go/${encodeURIComponent(deal.slug)}`}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#C2410C] px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-[#9A3412] transition-colors"
                >
                  Buy on {deal.merchant}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
