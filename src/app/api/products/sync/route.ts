import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureCatalogSeeded } from "@/lib/catalog-sync";
import { fetchAllMfProducts, isMerchFactoryDryRun } from "@/lib/merchfactory/client";
import { MerchFactoryError } from "@/lib/merchfactory/types";

export async function POST() {
  try {
    await ensureCatalogSeeded();

    if (isMerchFactoryDryRun()) {
      const count = await prisma.productVariant.count();
      return NextResponse.json({
        synced: 0,
        mappedSkus: count,
        dryRun: true,
        message: "Dry-run active: using seeded Merch Factory SKU mappings.",
      });
    }

    const mfProducts = await fetchAllMfProducts();
    let updatedVariants = 0;

    for (const mfProduct of mfProducts) {
      for (const variant of mfProduct.variants || []) {
        const existing = await prisma.productVariant.findUnique({
          where: { sku: variant.sku },
        });
        if (existing) {
          await prisma.productVariant.update({
            where: { sku: variant.sku },
            data: {
              inStock:
                mfProduct.status !== undefined
                  ? mfProduct.status === "active"
                  : (variant.in_stock ?? existing.inStock),
              priceInr:
                typeof variant.price_inr === "number" ? Math.round(variant.price_inr) : existing.priceInr,
            },
          });
          updatedVariants++;
        }
      }
    }

    return NextResponse.json({
      synced: mfProducts.length,
      updatedVariants,
      dryRun: false,
    });
  } catch (error) {
    if (error instanceof MerchFactoryError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status }
      );
    }
    return NextResponse.json({ error: "Failed to sync Merch Factory products" }, { status: 500 });
  }
}
