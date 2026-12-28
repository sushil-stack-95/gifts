import "server-only";
import { prisma } from "@/lib/prisma";
import { SEED_PRODUCTS } from "@/lib/catalog-data";

let cleanupPromise: Promise<{ removed: number; archived: number }> | null = null;
let cleanedOnce = false;

function scrubSupplierLeakage(text: string): string {
  return text
    .replace(/^Qikink\s+/i, "")
    .replace(/\bQikink POD\s*•\s*/gi, "")
    .replace(/\s*\(~?₹\d+[^)]*\)/g, "")
    .replace(/\bQikink\b/gi, "Vibears Studio")
    .trim();
}

/**
 * Removes dummy prototype seed products and scrubs any supplier/wholesale-cost
 * strings from public-facing product fields.
 */
export async function ensureCatalogSeeded() {
  if (cleanedOnce) {
    return { seeded: false, count: 0 };
  }

  if (!cleanupPromise) {
    cleanupPromise = (async () => {
      let removed = 0;
      let archived = 0;
      try {
        const dummySlugs = SEED_PRODUCTS.map((p) => p.slug);
        const dummyProducts = await prisma.product.findMany({
          where: { slug: { in: dummySlugs } },
          include: { variants: { select: { id: true } } },
        });

        for (const prod of dummyProducts) {
          const variantIds = prod.variants.map((v) => v.id);
          const orderItemRefs =
            variantIds.length > 0
              ? await prisma.orderItem.count({ where: { variantId: { in: variantIds } } })
              : 0;

          if (orderItemRefs > 0) {
            if (prod.active) {
              await prisma.product.update({
                where: { id: prod.id },
                data: { active: false },
              });
              archived++;
            }
          } else {
            await prisma.product.delete({ where: { id: prod.id } });
            removed++;
          }
        }

        // Clean up any leaked supplier/wholesale cost copy on live public products
        const allProducts = await prisma.product.findMany();
        for (const p of allProducts) {
          const nextName = scrubSupplierLeakage(p.name);
          const nextTagline = scrubSupplierLeakage(p.tagline);
          const nextDesc = scrubSupplierLeakage(p.description);
          const nextMat = scrubSupplierLeakage(p.materialSpec);
          if (
            nextName !== p.name ||
            nextTagline !== p.tagline ||
            nextDesc !== p.description ||
            nextMat !== p.materialSpec
          ) {
            await prisma.product.update({
              where: { id: p.id },
              data: {
                name: nextName,
                tagline: nextTagline,
                description: nextDesc,
                materialSpec: nextMat,
              },
            });
          }
        }

        cleanedOnce = true;
        return { removed, archived };
      } finally {
        cleanupPromise = null;
      }
    })();
  }

  await cleanupPromise;
  return { seeded: false, count: 0 };
}
