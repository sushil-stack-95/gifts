import type { Metadata } from "next";
import { Suspense } from "react";
import { Flame } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ensurePartnerDealsSeeded } from "@/lib/partner-deals-seed";
import { PartnerDealsShowcase } from "@/components/PartnerDealsShowcase";

export const metadata: Metadata = {
  title: "Curated Partner Gift Deals — Flipkart, Amazon, Myntra & AJIO Picks",
  description:
    "Handpicked gift deals and budget finds from Flipkart, Amazon, Myntra, and AJIO curated by Vibears Gifts.",
  alternates: { canonical: "/deals" },
};

async function DealsLoader() {
  await ensurePartnerDealsSeeded();
  const deals = await prisma.partnerDeal.findMany({
    where: { active: true },
    select: {
      id: true,
      slug: true,
      title: true,
      subtitle: true,
      merchant: true,
      category: true,
      imageUrl: true,
      offerPriceInr: true,
      mrpInr: true,
      badgeText: true,
      clicks: true,
      featured: true,
    },
    orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
  });

  return <PartnerDealsShowcase deals={deals} />;
}

export default function DealsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
      <div className="max-w-3xl space-y-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#C2410C]/10 px-3 py-1 text-xs font-semibold text-[#C2410C]">
          <Flame className="h-3.5 w-3.5" /> Curated Partner Store Finds
        </span>
        <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#1C1917] tracking-tight">
          Trending Gift Deals from Top Stores
        </h1>
        <p className="text-sm sm:text-base text-[#57534E]">
          Verified gift picks across Flipkart, Amazon, Myntra, and AJIO alongside our custom 300 DPI
          personalized studio. Clicking a deal opens the partner store checkout directly.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="rounded-3xl border border-[#E7E0D6] bg-white p-12 text-center text-sm text-[#78716C]">
            Loading partner store deals...
          </div>
        }
      >
        <DealsLoader />
      </Suspense>
    </div>
  );
}
