import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.product.findUnique({
    where: { id },
    include: { variants: true },
  });
  if (!existing) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  const body = (await request.json()) as {
    name?: string;
    tagline?: string;
    description?: string;
    category?: string;
    printMethod?: string;
    supplier?: string;
    basePriceInr?: number;
    active?: boolean;
    featured?: boolean;
    variantUpdate?: {
      id: string;
      sku?: string;
      priceInr?: number;
      costPriceInr?: number;
      inStock?: boolean;
      label?: string;
    };
    addVariant?: {
      sku: string;
      label: string;
      size: string;
      colorName: string;
      colorHex: string;
      priceInr: number;
      costPriceInr?: number;
    };
  };

  if (body.variantUpdate) {
    const v = body.variantUpdate;
    const nextSku = typeof v.sku === "string" ? v.sku.trim() : undefined;
    if (nextSku) {
      const conflict = await prisma.productVariant.findFirst({
        where: { sku: nextSku, id: { not: v.id } },
      });
      if (conflict) {
        return NextResponse.json({ error: `SKU ${nextSku} already exists.` }, { status: 409 });
      }
    }
    await prisma.productVariant.update({
      where: { id: v.id },
      data: {
        ...(nextSku ? { sku: nextSku } : {}),
        ...(typeof v.priceInr === "number" ? { priceInr: Math.max(1, Math.round(v.priceInr)) } : {}),
        ...(typeof v.costPriceInr === "number"
          ? { costPriceInr: Math.max(1, Math.round(v.costPriceInr)) }
          : {}),
        ...(typeof v.inStock === "boolean" ? { inStock: v.inStock } : {}),
        ...(typeof v.label === "string" && v.label.trim() ? { label: v.label.trim() } : {}),
      },
    });
  }

  if (body.addVariant) {
    const av = body.addVariant;
    const sku = av.sku.trim();
    if (!sku) {
      return NextResponse.json({ error: "SKU is required for new variant." }, { status: 400 });
    }
    const dup = await prisma.productVariant.findUnique({ where: { sku } });
    if (dup) {
      return NextResponse.json({ error: `SKU ${sku} already exists.` }, { status: 409 });
    }
    await prisma.productVariant.create({
      data: {
        productId: existing.id,
        sku,
        label: av.label.trim() || `${av.colorName} • ${av.size}`,
        size: av.size.trim() || "Standard",
        colorName: av.colorName.trim() || "Classic",
        colorHex: av.colorHex.trim() || "#FFFFFF",
        priceInr: Math.max(1, Math.round(Number(av.priceInr) || existing.basePriceInr)),
        costPriceInr: Math.max(
          1,
          Math.round(Number(av.costPriceInr) || (Number(av.priceInr) || existing.basePriceInr) * 0.5)
        ),
        inStock: true,
      },
    });
  }

  const updated = await prisma.product.update({
    where: { id: existing.id },
    data: {
      ...(typeof body.name === "string" && body.name.trim() ? { name: body.name.trim() } : {}),
      ...(typeof body.tagline === "string" && body.tagline.trim()
        ? { tagline: body.tagline.trim() }
        : {}),
      ...(typeof body.description === "string" && body.description.trim()
        ? { description: body.description.trim() }
        : {}),
      ...(typeof body.category === "string" ? { category: body.category.toUpperCase() } : {}),
      ...(typeof body.printMethod === "string"
        ? { printMethod: body.printMethod.toUpperCase() }
        : {}),
      ...(typeof body.supplier === "string"
        ? { supplier: body.supplier.toUpperCase() === "QIKINK" ? "QIKINK" : "MERCH_FACTORY" }
        : {}),
      ...(typeof body.basePriceInr === "number"
        ? { basePriceInr: Math.max(1, Math.round(body.basePriceInr)) }
        : {}),
      ...(typeof body.active === "boolean" ? { active: body.active } : {}),
      ...(typeof body.featured === "boolean" ? { featured: body.featured } : {}),
    },
    include: { variants: { orderBy: { priceInr: "asc" } } },
  });

  return NextResponse.json({ product: updated });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const product = await prisma.product.findUnique({
    where: { id },
    include: { variants: { select: { id: true } } },
  });
  if (!product) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  const variantIds = product.variants.map((v) => v.id);
  const referencedCount = await prisma.orderItem.count({
    where: { variantId: { in: variantIds } },
  });

  if (referencedCount > 0) {
    const archived = await prisma.product.update({
      where: { id },
      data: { active: false },
    });
    return NextResponse.json({ archived: true, product: archived });
  }

  await prisma.product.delete({ where: { id } });
  return NextResponse.json({ deleted: true });
}
