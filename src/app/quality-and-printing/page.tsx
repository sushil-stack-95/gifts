import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Layers, PackageCheck, ShieldCheck, Sparkles } from "lucide-react";

export const metadata: Metadata = {
  title: "300 DPI Printing Specs & 3-Point QC | Vibears Gifts",
  description:
    "Explore our production standards: 11oz sublimation mugs, 100% cotton DTG & embroidery, monochrome laser engraving, 300 DPI artwork checks, and 3-point QC.",
  alternates: { canonical: "/quality-and-printing" },
  openGraph: {
    title: "300 DPI Printing Specs & 3-Point QC | Vibears Gifts",
    description:
      "Production specs for 11oz sublimation mugs, 100% cotton DTG printing, laser engraving, and 3-point QC.",
    url: "/quality-and-printing",
    type: "website",
  },
};

const PRINT_SPECS = [
  {
    title: "Sublimation Printing (11oz Ceramic Mugs)",
    spec: "2400×1050 px @ 300 DPI",
    details:
      "Full-wrap heat-infused dye sublimation on AAA-grade ceramic mugs. Microwave-safe, vivid edge-to-edge reproduction without peeling or cracking.",
    href: "/gifts/sublimation-memory-mug-11oz",
  },
  {
    title: "DTG & Embroidery (100% Cotton Apparel)",
    spec: "3000×3600 px @ 300 DPI",
    details:
      "Water-based industrial DTG inks and crisp chest monogramming on breathable 180 GSM tees and 320 GSM French terry 100% cotton hoodies.",
    href: "/gifts/couple-illustrated-cotton-tee",
  },
  {
    title: "Precision Laser Engraving (Wood & Metal)",
    spec: "Up to 1800×1200 px @ 300 DPI",
    details:
      "Monochrome vector and high-contrast etching on seasoned walnut plaques and brushed brass keychains for permanent tactile grain depth.",
    href: "/gifts/laser-engraved-walnut-plaque",
  },
];

export default function QualityAndPrintingPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-12">
      <nav aria-label="Breadcrumb" className="text-xs text-[#78716C] flex items-center gap-2">
        <Link href="/" className="hover:text-[#C2410C]">
          Home
        </Link>
        <span>/</span>
        <span className="font-semibold text-[#1C1917]">Quality & 300 DPI Specs</span>
      </nav>

      <header className="space-y-4 max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#C2410C]">
          Production & Fulfillment Blueprint
        </p>
        <h1 className="font-serif text-4xl font-bold text-[#1C1917]">
          300 DPI Print Precision & 3-Point Quality Check
        </h1>
        <p className="text-base leading-relaxed text-[#57534E]">
          Every personalized gift passes automated job-card creation, 300 DPI artwork verification,
          material-specific production, and manual 3-point QC before entering a bubble-wrapped
          branded gift box.
        </p>
      </header>

      <section className="grid gap-6 md:grid-cols-3">
        {PRINT_SPECS.map((item) => (
          <article
            key={item.title}
            className="rounded-3xl border border-[#E7E0D6] bg-white p-6 flex flex-col justify-between space-y-4"
          >
            <div>
              <span className="inline-block rounded-full bg-[#FAF7F2] border border-[#E7E0D6] px-3 py-1 font-mono text-[11px] font-semibold text-[#C2410C]">
                {item.spec}
              </span>
              <h2 className="mt-4 font-serif text-xl font-bold text-[#1C1917]">{item.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#57534E]">{item.details}</p>
            </div>
            <Link
              href={item.href}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2410C] hover:underline"
            >
              Open customizer studio
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </article>
        ))}
      </section>

      <section className="rounded-3xl border border-[#E7E0D6] bg-white p-8 space-y-6">
        <h2 className="font-serif text-2xl font-bold text-[#1C1917]">
          5-Stage Factory Workflow
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 text-xs">
          {[
            { icon: Layers, title: "1. Automatic Job Card", text: "Generated on order receipt with mapped variant SKU." },
            { icon: CheckCircle2, title: "2. Design Verification", text: "Resolution & safe-zone alignment check at 300 DPI." },
            { icon: Sparkles, title: "3. Production", text: "Sublimation, DTG/embroidery, or laser engraving." },
            { icon: ShieldCheck, title: "4. 3-Point QC", text: "Checked for color accuracy, alignment, and finishing." },
            { icon: PackageCheck, title: "5. Gift Packaging", text: "Bubble wrap + branded gift box + AWB webhook sync." },
          ].map((stage) => {
            const Icon = stage.icon;
            return (
              <div key={stage.title} className="rounded-2xl bg-[#FAF7F2] border border-[#EFE9DF] p-4">
                <Icon className="h-5 w-5 text-[#C2410C]" />
                <h3 className="mt-3 font-serif text-sm font-bold text-[#1C1917]">{stage.title}</h3>
                <p className="mt-1 text-[#57534E] leading-relaxed">{stage.text}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
