import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { ensureCatalogSeeded } from "@/lib/catalog-sync";
import { fetchAllMfProducts, isMerchFactoryDryRun } from "@/lib/merchfactory/client";
import { MerchFactoryError } from "@/lib/merchfactory/types";
import { prisma } from "@/lib/prisma";

export async function POST() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await ensureCatalogSeeded();
    if (isMerchFactoryDryRun()) {
      const count = await prisma.productVariant.count();
      return NextResponse.json({
        dryRun: true,
        synced: 0,
        mappedSkus: count,
        message: "Dry-run mode active: local SKU mappings are ready.",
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
                typeof variant.price_inr === "number"
                  ? Math.round(variant.price_inr)
                  : existing.priceInr,
            },
          });
          updatedVariants++;
        }
      }
    }

    return NextResponse.json({
      dryRun: false,
      synced: mfProducts.length,
      updatedVariants,
    });
  } catch (error) {
    if (error instanceof MerchFactoryError) {
      return NextResponse.json({ error: error.message, code: error.code }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to sync Merch Factory products" }, { status: 500 });
  }
}
