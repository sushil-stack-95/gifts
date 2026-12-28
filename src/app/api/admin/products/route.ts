import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

interface VariantInput {
  sku: string;
  label: string;
  size: string;
  colorName: string;
  colorHex: string;
  priceInr: number;
  costPriceInr?: number;
  inStock?: boolean;
}

export async function POST(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      name?: string;
      slug?: string;
      tagline?: string;
      description?: string;
      category?: string;
      printMethod?: string;
      materialSpec?: string;
      packagingSpec?: string;
      basePriceInr?: number;
      printWidthPx?: number;
      printHeightPx?: number;
      printDpi?: number;
      featured?: boolean;
      active?: boolean;
      supplier?: string;
      mfProductId?: string;
      variants?: VariantInput[];
    };

    const name = (body.name || "").trim();
    const slug = slugify(body.slug || name);
    const tagline = (body.tagline || "").trim();
    const description = (body.description || tagline).trim();
    const category = (body.category || "BIRTHDAY").toUpperCase();
    const printMethod = (body.printMethod || "SUBLIMATION").toUpperCase();
    const supplier = (body.supplier || "MERCH_FACTORY").toUpperCase() === "QIKINK" ? "QIKINK" : "MERCH_FACTORY";
    const basePriceInr = Math.max(1, Math.round(Number(body.basePriceInr) || 499));
    const variantsInput = Array.isArray(body.variants) ? body.variants : [];

    if (!name || !slug || !tagline || variantsInput.length === 0) {
      return NextResponse.json(
        { error: "Product name, tagline, and at least one variant SKU are required." },
        { status: 400 }
      );
    }

    const existingSlug = await prisma.product.findUnique({ where: { slug } });
    if (existingSlug) {
      return NextResponse.json(
        { error: `A product with slug "${slug}" already exists.` },
        { status: 409 }
      );
    }

    const skus = variantsInput.map((v) => v.sku.trim()).filter(Boolean);
    if (skus.length !== variantsInput.length) {
      return NextResponse.json({ error: "Every variant must have a non-empty SKU." }, { status: 400 });
    }

    const existingSkus = await prisma.productVariant.findMany({
      where: { sku: { in: skus } },
      select: { sku: true },
    });
    if (existingSkus.length > 0) {
      return NextResponse.json(
        { error: `Duplicate SKU already exists: ${existingSkus.map((s) => s.sku).join(", ")}` },
        { status: 409 }
      );
    }

    const product = await prisma.product.create({
      data: {
        slug,
        name,
        tagline,
        description,
        category,
        printMethod,
        materialSpec:
          (body.materialSpec || "").trim() ||
          `${printMethod} • ${body.printWidthPx || 2400}×${body.printHeightPx || 1050} px @ ${body.printDpi || 300} DPI`,
        packagingSpec:
          (body.packagingSpec || "").trim() || "Protective bubble wrap + branded premium gift box",
        basePriceInr,
        printWidthPx: Math.max(300, Math.round(Number(body.printWidthPx) || 2400)),
        printHeightPx: Math.max(300, Math.round(Number(body.printHeightPx) || 1050)),
        printDpi: Math.max(150, Math.round(Number(body.printDpi) || 300)),
        featured: Boolean(body.featured),
        active: body.active ?? true,
        supplier,
        mfProductId: body.mfProductId?.trim() || null,
        variants: {
          create: variantsInput.map((v) => ({
            sku: v.sku.trim(),
            label: v.label.trim() || `${v.colorName} • ${v.size}`,
            size: v.size.trim() || "Standard",
            colorName: v.colorName.trim() || "Classic",
            colorHex: v.colorHex.trim() || "#FFFFFF",
            priceInr: Math.max(1, Math.round(Number(v.priceInr) || basePriceInr)),
            costPriceInr: Math.max(1, Math.round(Number(v.costPriceInr) || basePriceInr * 0.5)),
            inStock: v.inStock ?? true,
          })),
        },
      },
      include: { variants: true },
    });

    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to create product" },
      { status: 500 }
    );
  }
}
