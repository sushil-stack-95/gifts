import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { ensureCatalogSeeded } from "@/lib/catalog-sync";
import { getSiteUrl } from "@/lib/seo-data";
import { GiftCustomizer } from "@/components/GiftCustomizer";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  await ensureCatalogSeeded();
  const product = await prisma.product.findUnique({ where: { slug } });

  if (!product) {
    return { title: "Gift Not Found | Vibears Gifts" };
  }

  const shortDesc = `${product.tagline}. Starting at ₹${product.basePriceInr} with 300 DPI preview & pan-India delivery.`.slice(0, 158);
  return {
    title: `${product.name} | Vibears Gifts`,
    description: shortDesc,
    alternates: { canonical: `/gifts/${product.slug}` },
    openGraph: {
      title: `${product.name} | Vibears Gifts`,
      description: product.description,
      url: `/gifts/${product.slug}`,
      type: "website",
    },
  };
}

async function GiftDetailLoader({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  await ensureCatalogSeeded();

  const product = await prisma.product.findUnique({
    where: { slug },
    include: {
      variants: {
        orderBy: { priceInr: "asc" },
      },
    },
  });

  if (!product) {
    notFound();
  }

  const siteUrl = getSiteUrl();
  const prices = product.variants.map((v) => v.priceInr);
  const lowPrice = prices.length ? Math.min(...prices) : product.basePriceInr;
  const highPrice = prices.length ? Math.max(...prices) : product.basePriceInr;
  const inStock = product.variants.some((v) => v.inStock);

  const productJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${siteUrl}/` },
          { "@type": "ListItem", position: 2, name: "Catalog", item: `${siteUrl}/catalog` },
          {
            "@type": "ListItem",
            position: 3,
            name: product.category,
            item: `${siteUrl}/occasions/${product.category.toLowerCase()}`,
          },
          {
            "@type": "ListItem",
            position: 4,
            name: product.name,
            item: `${siteUrl}/gifts/${product.slug}`,
          },
        ],
      },
      {
        "@type": "Product",
        name: product.name,
        description: product.description,
        sku: product.variants[0]?.sku || product.slug,
        category: product.category,
        brand: { "@type": "Brand", name: "Vibears Gifts" },
        offers: {
          "@type": "AggregateOffer",
          priceCurrency: "INR",
          lowPrice,
          highPrice,
          offerCount: product.variants.length,
          availability: inStock
            ? "https://schema.org/InStock"
            : "https://schema.org/OutOfStock",
        },
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="text-xs text-[#78716C] flex flex-wrap items-center gap-2">
          <Link href="/" className="hover:text-[#C2410C]">
            Home
          </Link>
          <span>/</span>
          <Link href="/catalog" className="hover:text-[#C2410C]">
            Catalog
          </Link>
          <span>/</span>
          <Link
            href={`/occasions/${product.category.toLowerCase()}`}
            className="hover:text-[#C2410C]"
          >
            {product.category}
          </Link>
          <span>/</span>
          <span className="font-semibold text-[#1C1917]">{product.name}</span>
        </nav>
      </div>
      <GiftCustomizer product={product} />
    </>
  );
}

export default function GiftPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-20 text-center text-sm text-[#78716C]">
          Loading interactive customizer studio...
        </div>
      }
    >
      <GiftDetailLoader params={params} />
    </Suspense>
  );
}
