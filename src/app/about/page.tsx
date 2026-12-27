import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About Vibears Gifts — 300 DPI Personalized Gifting",
  description:
    "Learn how Vibears Gifts (gifts.vibears.in) pairs an interactive live canvas gift customizer with automated Merch Factory production and 3-point quality checks.",
  alternates: { canonical: "/about" },
  openGraph: {
    title: "About Vibears Gifts — 300 DPI Personalized Gifting",
    description:
      "Live canvas gift customizer paired with 300 DPI print verification and 3-point quality checks.",
    url: "/about",
    type: "website",
  },
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <nav aria-label="Breadcrumb" className="text-xs text-[#78716C] flex items-center gap-2">
        <Link href="/" className="hover:text-[#C2410C]">
          Home
        </Link>
        <span>/</span>
        <span className="font-semibold text-[#1C1917]">About Us</span>
      </nav>

      <h1 className="font-serif text-4xl font-bold text-[#1C1917]">About Vibears Gifts</h1>
      <div className="rounded-3xl border border-[#E7E0D6] bg-white p-8 space-y-4 text-sm leading-relaxed text-[#57534E]">
        <p>
          Vibears Gifts (gifts.vibears.in) is a personalized gifting storefront designed around print accuracy and
          effortless customization. Instead of guessing how a name, quote, or photo will look after
          printing, customers preview their artwork live on curved ceramic mugs, 100% cotton
          apparel, and laser-engraved walnut plaques before checking out.
        </p>
        <p>
          Every order connects directly to our print-on-demand fulfillment pipeline with idempotent
          order references, 300 DPI resolution verification, 3-point manual QC (color, alignment,
          and finishing), bubble-wrapped branded gift boxes, and real-time AWB tracking.
        </p>
      </div>
    </div>
  );
}
