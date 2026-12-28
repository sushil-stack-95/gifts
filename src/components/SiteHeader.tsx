"use client";

import Link from "next/link";
import { Gift, ShoppingBag, Sparkles, Truck } from "lucide-react";
import { useCart } from "@/lib/cart-context";

export function SiteHeader() {
  const { totalCount } = useCart();

  return (
    <header className="sticky top-0 z-40 border-b border-[#E7E0D6] bg-[#FAF7F2]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5 group">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#C2410C] text-white shadow-sm transition-transform group-hover:scale-105">
            <Gift className="h-5 w-5" />
          </span>
          <div>
            <span className="block font-serif text-lg font-bold tracking-tight text-[#1C1917]">
              Vibears Gifts
            </span>
            <span className="block text-[11px] font-medium uppercase tracking-wider text-[#78716C]">
              gifts.vibears.in • 300 DPI
            </span>
          </div>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-6 text-sm font-medium text-[#44403C] lg:flex"
        >
          <Link href="/catalog" className="hover:text-[#C2410C] transition-colors">
            Catalog
          </Link>
          <Link href="/deals" className="hover:text-[#C2410C] transition-colors">
            Partner Deals
          </Link>
          <Link href="/occasions/birthday" className="hover:text-[#C2410C] transition-colors">
            Birthday
          </Link>
          <Link href="/occasions/couple" className="hover:text-[#C2410C] transition-colors">
            Couple
          </Link>
          <Link href="/bulk-corporate-gifts" className="hover:text-[#C2410C] transition-colors">
            Corporate Bulk
          </Link>
          <Link href="/quality-and-printing" className="hover:text-[#C2410C] transition-colors">
            3-Point QC
          </Link>
          <Link href="/blog" className="hover:text-[#C2410C] transition-colors">
            Guides
          </Link>
          <Link href="/track" className="flex items-center gap-1.5 hover:text-[#C2410C] transition-colors">
            <Truck className="h-4 w-4" />
            Track
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          <Link
            href="/catalog"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#C2410C] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#9A3412] transition-colors"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Customize Now
          </Link>
          <Link
            href="/cart"
            className="relative inline-flex items-center gap-2 rounded-full border border-[#D6CFC4] bg-white px-4 py-2 text-xs font-semibold text-[#1C1917] shadow-xs hover:border-[#C2410C] transition-colors"
          >
            <ShoppingBag className="h-4 w-4 text-[#C2410C]" />
            <span>Cart</span>
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#1C1917] px-1.5 text-[11px] font-bold text-white">
              {totalCount}
            </span>
          </Link>
        </div>
      </div>
    </header>
  );
}
