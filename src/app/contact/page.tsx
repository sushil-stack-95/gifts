import type { Metadata } from "next";
import Link from "next/link";
import { Mail, MapPin, Truck } from "lucide-react";

export const metadata: Metadata = {
  title: "Contact & Corporate Gifting Support | Vibears Gifts",
  description:
    "Reach Vibears Gifts (gifts.vibears.in) for corporate bulk gift inquiries (>25 units), order tracking assistance, or replacement support.",
  alternates: { canonical: "/contact" },
  openGraph: {
    title: "Contact & Corporate Gifting Support | Vibears Gifts",
    description:
      "Contact Vibears Gifts for corporate gifting inquiries, AWB tracking help, or replacement claims.",
    url: "/contact",
    type: "website",
  },
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <nav aria-label="Breadcrumb" className="text-xs text-[#78716C] flex items-center gap-2">
        <Link href="/" className="hover:text-[#C2410C]">
          Home
        </Link>
        <span>/</span>
        <span className="font-semibold text-[#1C1917]">Contact</span>
      </nav>

      <h1 className="font-serif text-4xl font-bold text-[#1C1917]">Contact & Support</h1>
      <div className="grid gap-6 md:grid-cols-3 text-sm">
        <div className="rounded-2xl border border-[#E7E0D6] bg-white p-6 space-y-2">
          <Mail className="h-5 w-5 text-[#C2410C]" />
          <h2 className="font-serif text-lg font-bold text-[#1C1917]">Email Support</h2>
          <p className="text-xs text-[#57534E]">
            For bulk corporate hampers, custom artwork help, or order queries:
          </p>
          <p className="font-mono text-xs font-semibold text-[#1C1917]">support@vibears.in</p>
        </div>
        <div className="rounded-2xl border border-[#E7E0D6] bg-white p-6 space-y-2">
          <Truck className="h-5 w-5 text-[#C2410C]" />
          <h2 className="font-serif text-lg font-bold text-[#1C1917]">Track or Claim</h2>
          <p className="text-xs text-[#57534E]">
            Already have an order reference? Track AWB status or upload transit damage photos.
          </p>
          <Link href="/#track" className="inline-block text-xs font-semibold text-[#C2410C] hover:underline">
            Go to Order Lookup →
          </Link>
        </div>
        <div className="rounded-2xl border border-[#E7E0D6] bg-white p-6 space-y-2">
          <MapPin className="h-5 w-5 text-[#C2410C]" />
          <h2 className="font-serif text-lg font-bold text-[#1C1917]">Fulfillment Network</h2>
          <p className="text-xs text-[#57534E]">
            Pan-India print-on-demand dispatch across 19,000+ serviceable pincodes.
          </p>
        </div>
      </div>
    </div>
  );
}
