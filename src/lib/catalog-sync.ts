import "server-only";
import { prisma } from "@/lib/prisma";
import { SEED_PRODUCTS } from "@/lib/catalog-data";

let cleanupPromise: Promise<{ removed: number; archived: number }> | null = null;
let cleanedOnce = false;

/**
 * Ensures dummy prototype seed products are removed from the live catalog
 * (preserving any with historical orders by marking active=false).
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
