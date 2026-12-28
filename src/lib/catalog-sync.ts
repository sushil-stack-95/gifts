import "server-only";
import { prisma } from "@/lib/prisma";
import { SEED_PRODUCTS } from "@/lib/catalog-data";

let seedPromise: Promise<{ seeded: boolean; count: number }> | null = null;

/**
 * Ensures the local SQLite/PostgreSQL catalog has initial products and variant SKUs
 * mapped safely even under concurrent Next.js build/request workers.
 */
export async function ensureCatalogSeeded() {
  const existingCount = await prisma.product.count();
  if (existingCount >= SEED_PRODUCTS.length) {
    return { seeded: false, count: existingCount };
  }

  if (!seedPromise) {
    seedPromise = (async () => {
      try {
        for (const item of SEED_PRODUCTS) {
          await prisma.product.upsert({
            where: { slug: item.slug },
            update: {},
            create: {
              slug: item.slug,
              name: item.name,
              tagline: item.tagline,
              description: item.description,
              category: item.category,
              printMethod: item.printMethod,
              materialSpec: item.materialSpec,
              packagingSpec: item.packagingSpec,
              basePriceInr: item.basePriceInr,
              printWidthPx: item.printWidthPx,
              printHeightPx: item.printHeightPx,
              printDpi: item.printDpi,
              featured: item.featured,
              mfProductId: item.mfProductId,
              variants: {
                create: item.variants.map((v) => ({
                  sku: v.sku,
                  label: v.label,
                  size: v.size,
                  colorName: v.colorName,
                  colorHex: v.colorHex,
                  priceInr: v.priceInr,
                  costPriceInr: v.costPriceInr ?? Math.round(v.priceInr * 0.5),
                  inStock: v.inStock,
                })),
              },
            },
          });
        }
        return { seeded: true, count: SEED_PRODUCTS.length };
      } finally {
        seedPromise = null;
      }
    })();
  }

  return seedPromise;
}
