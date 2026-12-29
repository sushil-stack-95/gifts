import Link from "next/link";
import { ShieldCheck, PackageCheck, Sparkles } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="border-t border-[#E7E0D6] bg-[#F3EDE3] text-[#44403C]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="font-serif text-lg font-bold text-[#1C1917]">Vibears Gifts</p>
            <p className="mt-2 text-sm leading-relaxed text-[#57534E]">
              Personalized mugs, 100% cotton apparel, and laser-engraved wooden keepsakes—printed at
              300 DPI and fulfilled across India.
            </p>
            <div className="mt-4 space-y-1.5 text-xs text-[#57534E]">
              <p className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-[#C2410C]" />
                11oz Sublimation • DTG Cotton • Laser
              </p>
              <p className="flex items-center gap-2">
                <ShieldCheck className="h-3.5 w-3.5 text-[#C2410C]" />
                3-Point QC: Color, Alignment & Finishing
              </p>
              <p className="flex items-center gap-2">
                <PackageCheck className="h-3.5 w-3.5 text-[#C2410C]" />
                Bubble Wrap + Branded Gift Boxes
              </p>
            </div>
          </div>

          <div className="space-y-2 text-sm">
            <p className="font-semibold text-[#1C1917]">Shop by Occasion</p>
            <div className="flex flex-col gap-1.5 text-xs">
              <Link href="/catalog" className="hover:text-[#C2410C]">
                All Custom Gifts
              </Link>
              <Link href="/occasions/birthday" className="hover:text-[#C2410C]">
                Personalized Birthday Gifts
              </Link>
              <Link href="/occasions/corporate" className="hover:text-[#C2410C]">
                Custom Corporate Gifts
              </Link>
              <Link href="/occasions/festival" className="hover:text-[#C2410C]">
                Festive &amp; Diwali Gifts
              </Link>
              <Link href="/occasions/couple" className="hover:text-[#C2410C]">
                Couple &amp; Anniversary Gifts
              </Link>
            </div>
          </div>

          <div className="space-y-2 text-sm">
            <p className="font-semibold text-[#1C1917]">Studio &amp; Guides</p>
            <div className="flex flex-col gap-1.5 text-xs">
              <Link href="/quality-and-printing" className="hover:text-[#C2410C]">
                300 DPI Specs &amp; 3-Point QC
              </Link>
              <Link href="/bulk-corporate-gifts" className="hover:text-[#C2410C]">
                Corporate Bulk Orders (&gt;25)
              </Link>
              <Link href="/blog" className="hover:text-[#C2410C]">
                Gifting Journal &amp; Guides
              </Link>
              <Link href="/cart" className="hover:text-[#C2410C]">
                Cart &amp; Live Courier Quotes
              </Link>
            </div>
          </div>

          <div className="space-y-2 text-sm">
            <p className="font-semibold text-[#1C1917]">Support &amp; Trust</p>
            <div className="flex flex-col gap-1.5 text-xs">
              <Link href="/shipping-and-returns" className="hover:text-[#C2410C]">
                Shipping, AWB &amp; Damage Returns
              </Link>
              <Link href="/track" className="hover:text-[#C2410C]">
                Track Order / Recover Ref
              </Link>
              <Link href="/affiliates" className="hover:text-[#C2410C]">
                Affiliate Program (Earn 10%)
              </Link>
              <Link href="/deals" className="hover:text-[#C2410C]">
                Partner Deals (Flipkart &amp; Amazon)
              </Link>
              <Link href="/gifts-under-299" className="hover:text-[#C2410C]">
                Gifts Under ₹299
              </Link>
              <Link href="/gifts-under-499" className="hover:text-[#C2410C]">
                Gifts Under ₹499
              </Link>
              <Link href="/gifts-under-999" className="hover:text-[#C2410C]">
                Gifts Under ₹999
              </Link>
              <Link href="/about" className="hover:text-[#C2410C]">
                About Vibears Gifts
              </Link>
              <Link href="/contact" className="hover:text-[#C2410C]">
                Contact Support
              </Link>
            </div>
          </div>
        </div>
        <div className="mt-8 border-t border-[#DFD6C9] pt-6 text-xs text-[#78716C] flex flex-col sm:flex-row justify-between gap-2">
          <span>300 DPI Quality Verified • Encrypted Checkout • Pan-India Tracking</span>
          <span>Vibears Gifts • gifts.vibears.in</span>
        </div>
      </div>
    </footer>
  );
}
