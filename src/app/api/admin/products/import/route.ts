import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { fetchAllMfProducts, isMerchFactoryDryRun } from "@/lib/merchfactory/client";
import { MfProduct } from "@/lib/merchfactory/types";
import { prisma } from "@/lib/prisma";

const DRY_RUN_MF_TEMPLATES: MfProduct[] = [
  {
    id: "mf_tpl_sipper_01",
    title: "Insulated Stainless Steel Sipper Bottle (750ml)",
    description: "Double-wall insulated steel sipper bottle ready for 300 DPI wrap sublimation.",
    active: true,
    variants: [
      { sku: "MF-SIP-WHT-750", title: "Pearl White • 750ml", size: "750ml", color: "Pearl White", price_inr: 320, in_stock: true },
      { sku: "MF-SIP-BLK-750", title: "Matte Black • 750ml", size: "750ml", color: "Matte Black", price_inr: 340, in_stock: true },
    ],
  },
  {
    id: "mf_tpl_cushion_01",
    title: "Satin Photo Cushion Cover with Filler (16x16 in)",
    description: "Soft micro-satin cushion printed edge-to-edge at 300 DPI.",
    active: true,
    variants: [
      { sku: "MF-CSH-IVR-16", title: "Ivory Satin • 16×16", size: "16×16 in", color: "Ivory", price_inr: 245, in_stock: true },
    ],
  },
  {
    id: "mf_tpl_tote_01",
    title: "Heavy Canvas Cotton Tote Bag",
    description: "100% cotton canvas tote ideal for corporate welcome kits and festive gifting.",
    active: true,
    variants: [
      { sku: "MF-TOT-NAT-STD", title: "Natural Beige • Standard", size: "Standard", color: "Natural Beige", price_inr: 165, in_stock: true },
    ],
  },
];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const PRINT_PRESETS: Record<string, { width: number; height: number }> = {
  SUBLIMATION: { width: 2400, height: 1050 },
  DTG_EMBROIDERY: { width: 3000, height: 3600 },
  LASER_ENGRAVING: { width: 1800, height: 1200 },
};

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const dryRun = isMerchFactoryDryRun();
  const mfProducts = dryRun ? DRY_RUN_MF_TEMPLATES : await fetchAllMfProducts();
  const existingSkus = new Set(
    (await prisma.productVariant.findMany({ select: { sku: true } })).map((v) => v.sku)
  );

  const candidates = mfProducts.map((p) => ({
    ...p,
    alreadyMapped: (p.variants || []).some((v) => existingSkus.has(v.sku)),
  }));

  return NextResponse.json({ dryRun, candidates });
}

export async function POST(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    mfProductId?: string;
    title?: string;
    description?: string;
    category?: string;
    printMethod?: string;
    markupPercent?: number;
    variants?: Array<{
      sku: string;
      title?: string;
      size?: string;
      color?: string;
      price_inr?: number;
      in_stock?: boolean;
    }>;
  };

  const title = (body.title || "").trim();
  const category = (body.category || "BIRTHDAY").toUpperCase();
  const printMethod = (body.printMethod || "SUBLIMATION").toUpperCase();
  const markupPercent = Math.max(0, Math.min(400, Number(body.markupPercent ?? 80)));
  const variants = Array.isArray(body.variants) ? body.variants : [];

  if (!title || variants.length === 0) {
    return NextResponse.json(
      { error: "Product title and at least one Merch Factory variant SKU are required." },
      { status: 400 }
    );
  }

  let slug = slugify(title);
  const existingSlug = await prisma.product.findUnique({ where: { slug } });
  if (existingSlug) {
    slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
  }

  const skus = variants.map((v) => v.sku);
  const dupSkus = await prisma.productVariant.findMany({
    where: { sku: { in: skus } },
    select: { sku: true },
  });
  if (dupSkus.length > 0) {
    return NextResponse.json(
      { error: `SKU(s) already mapped: ${dupSkus.map((d) => d.sku).join(", ")}` },
      { status: 409 }
    );
  }

  const preset = PRINT_PRESETS[printMethod] || PRINT_PRESETS.SUBLIMATION;
  const mappedVariants = variants.map((v) => {
    const costInr = Math.max(50, Math.round(Number(v.price_inr) || 250));
    const sellingInr = Math.round(costInr * (1 + markupPercent / 100));
    return {
      sku: v.sku,
      label: v.title || `${v.color || "Classic"} • ${v.size || "Standard"}`,
      size: v.size || "Standard",
      colorName: v.color || "Classic",
      colorHex: (v.color || "").toLowerCase().includes("black") ? "#18181B" : "#FAF5EE",
      costPriceInr: costInr,
      priceInr: sellingInr,
      inStock: v.in_stock ?? true,
    };
  });

  const basePriceInr = Math.min(...mappedVariants.map((v) => v.priceInr));

  const product = await prisma.product.create({
    data: {
      slug,
      name: title,
      tagline: body.description?.slice(0, 110) || `Custom ${title} with 300 DPI live preview`,
      description:
        body.description || `Personalized ${title} printed at 300 DPI with 3-point QC and gift packaging.`,
      category,
      printMethod,
      materialSpec: `${printMethod} • ${preset.width}×${preset.height} px @ 300 DPI`,
      packagingSpec: "Protective bubble wrap + branded premium gift box",
      basePriceInr,
      printWidthPx: preset.width,
      printHeightPx: preset.height,
      printDpi: 300,
      featured: true,
      active: true,
      mfProductId: body.mfProductId || null,
      variants: { create: mappedVariants },
    },
    include: { variants: true },
  });

  return NextResponse.json({ product }, { status: 201 });
}
