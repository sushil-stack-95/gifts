import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { CatalogProduct } from "@/components/HomeCatalog";

const PRINT_METHOD_LABEL: Record<string, string> = {
  SUBLIMATION: "Sublimation • 11oz",
  DTG_EMBROIDERY: "DTG & Embroidery • 100% Cotton",
  LASER_ENGRAVING: "Laser Engraving",
};

export function ProductCard({ product }: { product: CatalogProduct }) {
  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-[#E7E0D6] bg-white p-6 shadow-xs transition-all hover:-translate-y-1 hover:shadow-lg">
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

        <h2 className="mt-4 font-serif text-xl font-bold text-[#1C1917] group-hover:text-[#C2410C] transition-colors">
          <Link href={`/gifts/${product.slug}`}>{product.name}</Link>
        </h2>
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
    </article>
  );
}
