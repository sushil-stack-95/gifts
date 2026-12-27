import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Building2, CheckCircle2, ShieldAlert, Truck } from "lucide-react";

export const metadata: Metadata = {
  title: "Corporate Bulk Gifts (>25 Units) India | Vibears Gifts",
  description:
    "Order custom corporate hoodies, engraved brass keychains, and walnut desk plaques in bulk with priority review (>25 units) and pan-India courier routing.",
  alternates: { canonical: "/bulk-corporate-gifts" },
  openGraph: {
    title: "Corporate Bulk Gifts (>25 Units) India | Vibears Gifts",
    description:
      "Custom employee welcome kits and bulk corporate gifts with priority review (>25 units) and pan-India delivery.",
    url: "/bulk-corporate-gifts",
    type: "website",
  },
};

export default function BulkCorporateGiftsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
      <nav aria-label="Breadcrumb" className="text-xs text-[#78716C] flex items-center gap-2">
        <Link href="/" className="hover:text-[#C2410C]">
          Home
        </Link>
        <span>/</span>
        <span className="font-semibold text-[#1C1917]">Corporate Bulk Gifts</span>
      </nav>

      <header className="rounded-3xl border border-[#E7E0D6] bg-white p-8 sm:p-10 space-y-4">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5EFE6] px-3 py-1 text-xs font-semibold text-[#9A3412]">
          <Building2 className="h-3.5 w-3.5" />
          Corporate & Enterprise Gifting
        </span>
        <h1 className="font-serif text-4xl font-bold text-[#1C1917]">
          Custom Employee Welcome Kits & Bulk Corporate Orders
        </h1>
        <p className="max-w-2xl text-base text-[#57534E] leading-relaxed">
          Customize 320 GSM cotton hoodies, laser-engraved walnut plaques, and brass keychains for
          onboarding, offsites, and festive client hampers.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            href="/occasions/corporate"
            className="inline-flex items-center gap-2 rounded-full bg-[#C2410C] px-6 py-3 text-xs font-semibold text-white hover:bg-[#9A3412]"
          >
            Browse Corporate Gifts
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/gifts/corporate-embroidered-hoodie"
            className="inline-flex items-center gap-2 rounded-full border border-[#D6CFC4] bg-white px-6 py-3 text-xs font-semibold text-[#1C1917] hover:border-[#C2410C]"
          >
            Customize Executive Hoodie
          </Link>
        </div>
      </header>

      <section className="grid gap-6 md:grid-cols-3">
        <div className="rounded-2xl border border-[#E7E0D6] bg-white p-6 space-y-2">
          <CheckCircle2 className="h-5 w-5 text-[#C2410C]" />
          <h2 className="font-serif text-lg font-bold text-[#1C1917]">1–25 Units: Instant Dispatch</h2>
          <p className="text-xs leading-relaxed text-[#57534E]">
            Standard orders up to 25 pieces submit straight to Merch Factory with live GST-inclusive
            courier quotes and instant Job Card creation.
          </p>
        </div>
        <div className="rounded-2xl border border-[#E7E0D6] bg-white p-6 space-y-2">
          <ShieldAlert className="h-5 w-5 text-[#C2410C]" />
          <h2 className="font-serif text-lg font-bold text-[#1C1917]">26+ Units: Priority Bulk Review</h2>
          <p className="text-xs leading-relaxed text-[#57534E]">
            Orders over 25 pieces are safely queued as <code>BULK_REVIEW_REQUIRED</code> before
            payment deduction so stock, embroidery digitization, and batch timelines are verified.
          </p>
        </div>
        <div className="rounded-2xl border border-[#E7E0D6] bg-white p-6 space-y-2">
          <Truck className="h-5 w-5 text-[#C2410C]" />
          <h2 className="font-serif text-lg font-bold text-[#1C1917]">Pan-India Courier Routing</h2>
          <p className="text-xs leading-relaxed text-[#57534E]">
            Route shipments by cheapest, fastest, or best-rated courier across 19,000+ Indian
            pincodes with automated AWB webhook updates.
          </p>
        </div>
      </section>
    </div>
  );
}
