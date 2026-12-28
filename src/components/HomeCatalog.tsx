"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Gift,
  Layers,
  Package,
  Search,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";

export interface CatalogVariant {
  id: string;
  sku: string;
  label: string;
  size: string;
  colorName: string;
  colorHex: string;
  priceInr: number;
  inStock: boolean;
}

export interface CatalogProduct {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  category: string;
  printMethod: string;
  materialSpec: string;
  packagingSpec: string;
  basePriceInr: number;
  printWidthPx: number;
  printHeightPx: number;
  printDpi: number;
  featured: boolean;
  supplier?: string;
  variants: CatalogVariant[];
}

const CATEGORIES = [
  { id: "ALL", label: "All Occasions" },
  { id: "BIRTHDAY", label: "Birthday" },
  { id: "CORPORATE", label: "Corporate" },
  { id: "FESTIVAL", label: "Festival" },
  { id: "COUPLE", label: "Couple" },
] as const;

const PRINT_METHOD_LABEL: Record<string, string> = {
  SUBLIMATION: "Sublimation • 11oz",
  DTG_EMBROIDERY: "DTG Cotton Print",
  LASER_ENGRAVING: "Laser Engraving",
};

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Automatic Job Card",
    desc: "Generated instantly after payment confirmation via idempotent order_ref submission.",
    icon: Layers,
  },
  {
    step: "02",
    title: "Design Verification",
    desc: "300 DPI PNG/SVG print file resolution and safe-zone alignment check.",
    icon: CheckCircle2,
  },
  {
    step: "03",
    title: "Printing & Engraving",
    desc: "Sublimation for 11oz mugs, DTG/embroidery on 100% cotton, or precision laser etching.",
    icon: Sparkles,
  },
  {
    step: "04",
    title: "3-Point Quality Check",
    desc: "Strict manual inspection for color fidelity, alignment, and surface finishing.",
    icon: ShieldCheck,
  },
  {
    step: "05",
    title: "Premium Gift Box",
    desc: "Protective bubble wrap, branded keepsake box, and courier AWB webhook sync.",
    icon: Package,
  },
];

export function HomeCatalog({ products }: { products: CatalogProduct[] }) {
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [orderRefInput, setOrderRefInput] = useState("");
  const router = useRouter();

  const primaryGiftHref = products[0] ? `/gifts/${products[0].slug}` : "/catalog";

  const filtered =
    selectedCategory === "ALL"
      ? products
      : products.filter((p) => p.category === selectedCategory);

  const handleTrackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = orderRefInput.trim();
    if (cleaned) {
      router.push(`/orders/${encodeURIComponent(cleaned)}`);
    }
  };

  return (
    <div className="pb-20">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[#E7E0D6] bg-gradient-to-br from-[#FAF7F2] via-[#F7EFE4] to-[#EFE2D0]">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-24 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-[#DFCBB2] bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-[#9A3412] shadow-2xs">
              <Sparkles className="h-3.5 w-3.5" />
              Live Canvas &amp; SVG Customizer • Pan-India Express Delivery
            </div>
            <h1 className="font-serif text-4xl font-bold tracking-tight text-[#1C1917] sm:text-5xl lg:text-6xl leading-[1.08]">
              Bespoke gifts crafted in 300 DPI, delivered across India.
            </h1>
            <p className="max-w-2xl text-base sm:text-lg leading-relaxed text-[#57534E]">
              Personalize sublimation mugs, 100% cotton apparel, and laser-engraved plaques with
              instant live mockups, real-time courier quotes, and automated AWB tracking.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href={primaryGiftHref}
                className="inline-flex items-center gap-2 rounded-full bg-[#C2410C] px-7 py-3.5 text-sm font-semibold text-white shadow-md hover:bg-[#9A3412] transition-all hover:-translate-y-0.5"
              >
                Customize Now
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#catalog"
                className="inline-flex items-center gap-2 rounded-full border border-[#D6CFC4] bg-white px-6 py-3.5 text-sm font-semibold text-[#1C1917] hover:border-[#C2410C] transition-colors"
              >
                Explore Occasions
              </a>
            </div>
            <div className="grid grid-cols-3 gap-4 pt-4 max-w-lg text-xs text-[#57534E]">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-[#C2410C] shrink-0" />
                <span>300 DPI Verified</span>
              </div>
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-[#C2410C] shrink-0" />
                <span>Live Pincode Quotes</span>
              </div>
              <div className="flex items-center gap-2">
                <Gift className="h-4 w-4 text-[#C2410C] shrink-0" />
                <span>Branded Gift Boxes</span>
              </div>
            </div>
          </motion.div>

          {/* Hero Visual Studio Preview Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55, delay: 0.1 }}
            className="lg:col-span-5"
          >
            <div className="rounded-3xl border border-[#E2D8CA] bg-white p-6 shadow-xl">
              <div className="flex items-center justify-between border-b border-[#F1ECE4] pb-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C2410C]">
                    Interactive Studio Preview
                  </p>
                  <p className="font-serif text-lg font-bold text-[#1C1917]">
                    {products.find((p) => p.printMethod === "SUBLIMATION")?.name ||
                      products[0]?.name ||
                      "Custom 11oz Memory Mug"}
                  </p>
                </div>
                <span className="rounded-full bg-[#ECFDF5] px-2.5 py-1 font-mono text-[11px] font-medium text-[#047857]">
                  300 DPI READY
                </span>
              </div>
              <div className="my-5 flex items-center justify-center rounded-2xl bg-[#FAF7F2] p-6 border border-dashed border-[#D6CFC4]">
                <svg viewBox="0 0 260 190" className="w-56 h-40">
                  <defs>
                    <linearGradient id="heroMugBody" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#FFFFFF" />
                      <stop offset="70%" stopColor="#F5F2EC" />
                      <stop offset="100%" stopColor="#E6DFD5" />
                    </linearGradient>
                  </defs>
                  {/* Handle */}
                  <path
                    d="M175 56 C215 56, 215 134, 175 134"
                    fill="none"
                    stroke="#E2D8CA"
                    strokeWidth="16"
                    strokeLinecap="round"
                  />
                  {/* Mug Cylinder */}
                  <rect
                    x="55"
                    y="34"
                    width="124"
                    height="122"
                    rx="14"
                    fill="url(#heroMugBody)"
                    stroke="#D6CFC4"
                    strokeWidth="2"
                  />
                  <ellipse cx="117" cy="34" rx="62" ry="10" fill="#F3EDE3" stroke="#D6CFC4" strokeWidth="2" />
                  {/* Safe print area */}
                  <rect
                    x="69"
                    y="54"
                    width="96"
                    height="82"
                    rx="8"
                    fill="#FFF7ED"
                    stroke="#C2410C"
                    strokeDasharray="4 3"
                    strokeWidth="1.5"
                  />
                  <text
                    x="117"
                    y="88"
                    textAnchor="middle"
                    className="fill-[#1C1917] font-serif text-[13px] font-bold"
                  >
                    Aarav &amp; Diya
                  </text>
                  <text
                    x="117"
                    y="108"
                    textAnchor="middle"
                    className="fill-[#9A3412] text-[9px] font-medium"
                  >
                    &ldquo;Forever Begins Today&rdquo;
                  </text>
                  <text
                    x="117"
                    y="124"
                    textAnchor="middle"
                    className="fill-[#78716C] font-mono text-[7px]"
                  >
                    2400×1050 • SUBLIMATION
                  </text>
                </svg>
              </div>
              <div className="flex items-center justify-between text-xs text-[#57534E]">
                <span>Includes custom greeting card + gift box option</span>
                <Link
                  href={
                    products.find((p) => p.printMethod === "SUBLIMATION")
                      ? `/gifts/${products.find((p) => p.printMethod === "SUBLIMATION")!.slug}`
                      : primaryGiftHref
                  }
                  className="font-semibold text-[#C2410C] hover:underline"
                >
                  Open Studio →
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Catalog & Occasion Filters */}
      <section id="catalog" className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#C2410C]">
              Curated Personalized Catalog
            </p>
            <h2 className="mt-1 font-serif text-3xl font-bold text-[#1C1917]">
              Choose a Gift Canvas
            </h2>
          </div>

          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Gift occasion filters">
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`rounded-full px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? "bg-[#1C1917] text-white shadow-sm"
                      : "border border-[#D6CFC4] bg-white text-[#44403C] hover:border-[#C2410C]"
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-[#E7E0D6] bg-white p-10 text-center text-sm text-[#57534E]">
            No products listed under this occasion yet.{" "}
            <Link href="/catalog" className="font-semibold text-[#C2410C] hover:underline">
              View all custom gifts →
            </Link>
          </div>
        ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((product, index) => (
            <motion.article
              key={product.id}
              layout
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: index * 0.04 }}
              className="group flex flex-col justify-between rounded-2xl border border-[#E7E0D6] bg-white p-6 shadow-xs transition-all hover:-translate-y-1 hover:shadow-lg"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Link
                    href={`/occasions/${product.category.toLowerCase()}`}
                    className="rounded-full bg-[#F5EFE6] px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-[#9A3412] hover:bg-[#EFE2D0]"
                  >
                    {product.category}
                  </Link>
                  <span className="font-mono text-[11px] text-[#78716C]">
                    {PRINT_METHOD_LABEL[product.printMethod] || product.printMethod}
                  </span>
                </div>

                {/* Tactile Preview Thumbnail */}
                <div className="mt-4 flex h-36 items-center justify-center rounded-xl bg-[#FAF7F2] border border-[#EFE9DF] p-4">
                  <div className="text-center space-y-1.5">
                    <div className="mx-auto flex items-center justify-center gap-1.5">
                      {product.variants.slice(0, 4).map((v) => (
                        <span
                          key={v.sku}
                          title={v.colorName}
                          className="h-5 w-5 rounded-full border border-black/15 shadow-2xs"
                          style={{ backgroundColor: v.colorHex }}
                        />
                      ))}
                    </div>
                    <p className="font-serif text-sm font-semibold text-[#1C1917] px-2">
                      {product.name}
                    </p>
                    <p className="font-mono text-[11px] text-[#78716C]">
                      {product.printWidthPx}×{product.printHeightPx} px @ {product.printDpi} DPI
                    </p>
                  </div>
                </div>

                <h3 className="mt-4 font-serif text-xl font-bold text-[#1C1917] group-hover:text-[#C2410C] transition-colors">
                  {product.name}
                </h3>
                <p className="mt-1.5 text-sm text-[#57534E] line-clamp-2">{product.tagline}</p>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-[#F2ECE3] pt-4">
                <div>
                  <span className="block text-[11px] text-[#78716C]">Starting at</span>
                  <span className="font-serif text-xl font-bold text-[#1C1917]">
                    ₹{product.basePriceInr}
                  </span>
                </div>
                <Link
                  href={`/gifts/${product.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#1C1917] px-4 py-2 text-xs font-semibold text-white group-hover:bg-[#C2410C] transition-colors"
                >
                  Customize
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </motion.article>
          ))}
        </div>
        )}
      </section>

      {/* Production & 3-Point QC Workflow */}
      <section id="workflow" className="mx-auto max-w-7xl px-4 pt-20 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-[#E7E0D6] bg-white p-8 sm:p-10 shadow-xs">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#C2410C]">
                Factory Floor Precision
              </p>
              <h2 className="mt-1 font-serif text-3xl font-bold text-[#1C1917]">
                From Live Mockup to Branded Gift Box
              </h2>
              <p className="mt-2 text-sm text-[#57534E]">
                Every order triggers automated 300 DPI artwork verification and a
                3-point quality inspection before dispatch.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 text-xs font-semibold">
              <Link
                href="/quality-and-printing"
                className="rounded-full border border-[#D6CFC4] px-4 py-2 text-[#1C1917] hover:border-[#C2410C]"
              >
                Read 300 DPI Specs →
              </Link>
              <Link
                href="/blog"
                className="rounded-full border border-[#D6CFC4] px-4 py-2 text-[#1C1917] hover:border-[#C2410C]"
              >
                Browse Gift Guides →
              </Link>
            </div>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {WORKFLOW_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="rounded-2xl border border-[#EFE9DF] bg-[#FAF7F2] p-5 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-[#C2410C]">
                        STEP {item.step}
                      </span>
                      <Icon className="h-4 w-4 text-[#78716C]" />
                    </div>
                    <h3 className="mt-3 font-serif text-base font-bold text-[#1C1917]">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#57534E]">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Order Tracking Lookup */}
      <section id="track" className="mx-auto max-w-4xl px-4 pt-16 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-[#1C1917] p-8 text-white shadow-lg sm:flex sm:items-center sm:justify-between sm:gap-8">
          <div className="max-w-md">
            <h2 className="font-serif text-2xl font-bold">Track Order or Report Damage</h2>
            <p className="mt-1.5 text-sm text-[#D6CFC4]">
              Enter your order reference (e.g. <code className="font-mono">GC-20261227-...</code>)
              to view live courier AWB sync, WhatsApp/Email logs, or upload damage photos.{" "}
              <Link href="/track" className="underline text-[#FDBA74] hover:text-white">
                Forgot Ref? Lookup by phone &amp; email →
              </Link>
            </p>
          </div>
          <form onSubmit={handleTrackSubmit} className="mt-5 flex w-full max-w-sm gap-2 sm:mt-0">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A8A29E]" />
              <input
                type="text"
                value={orderRefInput}
                onChange={(e) => setOrderRefInput(e.target.value)}
                placeholder="Enter Order Ref (GC-...)"
                className="w-full rounded-full border border-[#44403C] bg-[#292524] py-2.5 pl-9 pr-4 text-sm text-white placeholder:text-[#A8A29E] focus:border-[#C2410C] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-full bg-[#C2410C] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#EA580C] transition-colors cursor-pointer"
            >
              Track
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
