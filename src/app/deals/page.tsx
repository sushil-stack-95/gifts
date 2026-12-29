import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Flame } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ensurePartnerDealsSeeded } from "@/lib/partner-deals-seed";
import { PartnerDealsShowcase } from "@/components/PartnerDealsShowcase";
import { LeadCaptureBanner } from "@/components/LeadCaptureBanner";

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
        <div className="flex flex-wrap gap-2 pt-1">
          <Link
            href="/gifts-under-299"
            className="rounded-full border border-[#FED7AA] bg-[#FFF7ED] px-4 py-1.5 text-xs font-semibold text-[#C2410C] hover:bg-[#C2410C] hover:text-white transition-colors"
          >
            Gifts Under ₹299
          </Link>
          <Link
            href="/gifts-under-499"
            className="rounded-full border border-[#FED7AA] bg-[#FFF7ED] px-4 py-1.5 text-xs font-semibold text-[#C2410C] hover:bg-[#C2410C] hover:text-white transition-colors"
          >
            Gifts Under ₹499
          </Link>
          <Link
            href="/gifts-under-999"
            className="rounded-full border border-[#FED7AA] bg-[#FFF7ED] px-4 py-1.5 text-xs font-semibold text-[#C2410C] hover:bg-[#C2410C] hover:text-white transition-colors"
          >
            Gifts Under ₹999
          </Link>
        </div>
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

      <LeadCaptureBanner sourcePage="/deals" />
    </div>
  );
}
