import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { ensureCatalogSeeded } from "@/lib/catalog-sync";
import { BUDGET_PAGES, OCCASION_PAGES, getSiteUrl } from "@/lib/seo-data";
import { ProductCard } from "@/components/ProductCard";

export const metadata: Metadata = {
  title: "Custom Gifts Catalog — Mugs, Tees & Plaques | Vibears Gifts",
  description:
    "Browse customizable gifts at Vibears Gifts: 11oz sublimation mugs, 100% cotton DTG tees and hoodies, and laser-engraved wooden plaques.",
  alternates: { canonical: "/catalog" },
  openGraph: {
    title: "All Custom Gifts Catalog | Vibears Gifts",
    description:
      "Browse customizable 300 DPI mugs, 100% cotton apparel, and laser-engraved keepsakes delivered pan-India.",
    url: "/catalog",
    type: "website",
  },
};

async function CatalogList() {
  await ensureCatalogSeeded();
  const products = await prisma.product.findMany({
    where: { active: true },
    include: { variants: { orderBy: { priceInr: "asc" } } },
    orderBy: [{ featured: "desc" }, { createdAt: "asc" }],
  });

  const siteUrl = getSiteUrl();
  const itemListSchema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Custom Gifts Catalog",
    url: `${siteUrl}/catalog`,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: products.map((product, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: `${siteUrl}/gifts/${product.slug}`,
        name: product.name,
      })),
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListSchema) }}
      />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </>
  );
}

export default function CatalogPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
      <nav aria-label="Breadcrumb" className="text-xs text-[#78716C] flex items-center gap-2">
        <Link href="/" className="hover:text-[#C2410C]">
          Home
        </Link>
        <span>/</span>
        <span className="font-semibold text-[#1C1917]">Catalog</span>
      </nav>

      <div className="space-y-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#C2410C]">
          Complete Bespoke Catalog
        </p>
        <h1 className="font-serif text-4xl font-bold text-[#1C1917]">
          Customizable Gifts for Every Occasion
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-[#57534E]">
          Select an occasion below or customize any 300 DPI canvas directly with your name, quote,
          and photo upload.
        </p>

        <div className="flex flex-wrap gap-2 pt-2">
          {Object.values(OCCASION_PAGES).map((occ) => (
            <Link
              key={occ.slug}
              href={`/occasions/${occ.slug}`}
              className="rounded-full border border-[#D6CFC4] bg-white px-4 py-2 text-xs font-semibold text-[#1C1917] hover:border-[#C2410C] hover:text-[#C2410C] transition-colors"
            >
              {occ.title}
            </Link>
          ))}
          {Object.values(BUDGET_PAGES).map((b) => (
            <Link
              key={b.slug}
              href={`/${b.slug}`}
              className="rounded-full border border-[#FED7AA] bg-[#FFF7ED] px-4 py-2 text-xs font-semibold text-[#C2410C] hover:bg-[#C2410C] hover:text-white transition-colors"
            >
              {b.title}
            </Link>
          ))}
        </div>
      </div>

      <Suspense
        fallback={
          <div className="py-12 text-center text-sm text-[#78716C]">
            Loading catalog products...
          </div>
        }
      >
        <CatalogList />
      </Suspense>
    </div>
  );
}
