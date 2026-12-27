import type { Metadata } from "next";
import Link from "next/link";
import { Camera, RefreshCw, Truck } from "lucide-react";

export const metadata: Metadata = {
  title: "Pan-India Shipping & Damage Returns | Vibears Gifts",
  description:
    "Live pincode courier quotes (Prepaid & COD), AWB tracking via WhatsApp and Email, pre-print order cancellation, and damage-photo replacement claims.",
  alternates: { canonical: "/shipping-and-returns" },
  openGraph: {
    title: "Pan-India Shipping & Damage Returns | Vibears Gifts",
    description:
      "Live pincode courier quotes, AWB tracking via WhatsApp & Email, and damage-photo replacement claims.",
    url: "/shipping-and-returns",
    type: "website",
  },
};

export default function ShippingAndReturnsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
      <nav aria-label="Breadcrumb" className="text-xs text-[#78716C] flex items-center gap-2">
        <Link href="/" className="hover:text-[#C2410C]">
          Home
        </Link>
        <span>/</span>
        <span className="font-semibold text-[#1C1917]">Shipping & Returns</span>
      </nav>

      <header className="space-y-3">
        <h1 className="font-serif text-4xl font-bold text-[#1C1917]">
          Pan-India Shipping, AWB Tracking & Damage Returns
        </h1>
        <p className="text-sm leading-relaxed text-[#57534E]">
          Transparent GST-inclusive shipping quotes and fast damage replacement protection for every
          custom gift.
        </p>
      </header>

      <div className="space-y-6">
        <section className="rounded-2xl border border-[#E7E0D6] bg-white p-6 space-y-2">
          <h2 className="font-serif text-xl font-bold text-[#1C1917] flex items-center gap-2">
            <Truck className="h-5 w-5 text-[#C2410C]" />
            Live Pincode Courier Quotes (Prepaid & COD)
          </h2>
          <p className="text-sm leading-relaxed text-[#57534E]">
            In the cart, enter any 6-digit Indian pincode to compare live GST-inclusive quotes
            across Air and Surface couriers (including Delhivery, BlueDart, and Xpressbees), or
            choose automatic routing by <strong>Cheapest</strong>, <strong>Fastest</strong>, or{" "}
            <strong>Best Rated</strong>.
          </p>
        </section>

        <section className="rounded-2xl border border-[#E7E0D6] bg-white p-6 space-y-2">
          <h2 className="font-serif text-xl font-bold text-[#1C1917] flex items-center gap-2">
            <RefreshCw className="h-5 w-5 text-[#C2410C]" />
            Pre-Print Cancellation & Automated AWB Sync
          </h2>
          <p className="text-sm leading-relaxed text-[#57534E]">
            Orders can be cancelled directly from your order tracking page before printing begins.
            Once dispatched, your courier Airway Bill (AWB) and live tracking link sync back
            automatically with WhatsApp and Email notifications.
          </p>
        </section>

        <section className="rounded-2xl border border-[#E7E0D6] bg-white p-6 space-y-2">
          <h2 className="font-serif text-xl font-bold text-[#1C1917] flex items-center gap-2">
            <Camera className="h-5 w-5 text-[#C2410C]" />
            Damage-Photo Upload Flow for Replacements
          </h2>
          <p className="text-sm leading-relaxed text-[#57534E]">
            If an item arrives chipped, cracked, or misprinted, open your order page (
            <code className="font-mono">/orders/[ref]</code>) and upload photos of the damaged item
            and gift box to trigger an immediate replacement review.
          </p>
        </section>
      </div>
    </div>
  );
}
