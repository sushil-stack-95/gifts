import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Flame } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ensureCatalogSeeded } from "@/lib/catalog-sync";
import { ensurePartnerDealsSeeded } from "@/lib/partner-deals-seed";
import { HomeCatalog } from "@/components/HomeCatalog";
import { PartnerDealsShowcase } from "@/components/PartnerDealsShowcase";
import { LeadCaptureBanner } from "@/components/LeadCaptureBanner";

export const metadata: Metadata = {
  title: "Vibears Gifts — Custom Gifts & 300 DPI Personalized Gifting India",
  description:
    "Create personalized 11oz sublimation mugs, 100% cotton DTG tees and hoodies, and laser-engraved plaques with live canvas preview and pan-India courier tracking.",
  alternates: { canonical: "/" },
};

async function CatalogLoader() {
  await Promise.all([ensureCatalogSeeded(), ensurePartnerDealsSeeded()]);
  const [products, partnerDeals] = await Promise.all([
    prisma.product.findMany({
      where: { active: true },
      include: {
        variants: {
          orderBy: { priceInr: "asc" },
        },
      },
      orderBy: [{ featured: "desc" }, { createdAt: "asc" }],
    }),
    prisma.partnerDeal.findMany({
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
      take: 6,
    }),
  ]);

  return (
    <>
      <HomeCatalog products={products} />
      {partnerDeals.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-[#C2410C]">
                <Flame className="h-3.5 w-3.5" /> Partner Store Deals
              </span>
              <h2 className="mt-1 font-serif text-3xl font-bold text-[#1C1917]">
                Curated Flipkart, Amazon &amp; Myntra Finds
              </h2>
            </div>
            <Link
              href="/deals"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2410C] hover:underline"
            >
              View All Partner Deals <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <PartnerDealsShowcase deals={partnerDeals} compact showFilters={false} />
        </section>
      )}
      <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <LeadCaptureBanner sourcePage="/" />
      </div>
    </>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-24 text-center text-sm text-[#78716C]">
          Loading bespoke gift catalog...
        </div>
      }
    >
      <CatalogLoader />
    </Suspense>
  );
}
