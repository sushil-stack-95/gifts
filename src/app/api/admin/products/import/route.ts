import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { fetchAllMfProducts, isMerchFactoryDryRun } from "@/lib/merchfactory/client";
import { MfProduct } from "@/lib/merchfactory/types";
import { prisma } from "@/lib/prisma";

const DRY_RUN_MF_TEMPLATES: MfProduct[] = [
  {
    id: "mf_tpl_sipper_01",
    name: "Insulated Stainless Steel Sipper Bottle (750ml)",
    description: "Double-wall insulated steel sipper bottle ready for 300 DPI wrap sublimation.",
    status: "active",
    color: "White",
    variants: [
      { sku: "MF-SIP-WHT-750", title: "Pearl White • 750ml", size: "750ml", color: "Pearl White", price_inr: 320, in_stock: true },
      { sku: "MF-SIP-BLK-750", title: "Matte Black • 750ml", size: "750ml", color: "Matte Black", price_inr: 340, in_stock: true },
    ],
  },
  {
    id: "mf_tpl_cushion_01",
    name: "Satin Photo Cushion Cover with Filler (16x16 in)",
    description: "Soft micro-satin cushion printed edge-to-edge at 300 DPI.",
    status: "active",
    color: "Ivory",
    variants: [
      { sku: "MF-CSH-IVR-16", title: "Ivory Satin • 16×16", size: "16×16 in", color: "Ivory", price_inr: 245, in_stock: true },
    ],
  },
  {
    id: "mf_tpl_tote_01",
    name: "Heavy Canvas Cotton Tote Bag",
    description: "100% cotton canvas tote ideal for corporate welcome kits and festive gifting.",
    status: "active",
    color: "Natural Beige",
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

function resolveColorHex(colorName: string): string {
  const c = colorName.toLowerCase();
  if (c.includes("black") || c.includes("obsidian")) return "#18181B";
  if (c.includes("navy")) return "#1E293B";
  if (c.includes("red") || c.includes("maroon") || c.includes("ruby")) return "#B91C1C";
  if (c.includes("blue") || c.includes("royal")) return "#1D4ED8";
  if (c.includes("green") || c.includes("sage") || c.includes("olive")) return "#3F6212";
  if (c.includes("yellow") || c.includes("gold")) return "#D97706";
  if (c.includes("pink") || c.includes("rose")) return "#DB2777";
  if (c.includes("grey") || c.includes("gray") || c.includes("charcoal")) return "#4B5563";
  if (c.includes("white")) return "#FFFFFF";
  return "#FAF5EE";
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

  const candidates = mfProducts.map((p) => {
    const resolvedName = (p.name || p.title || p.base_product || "Custom Merch Product").trim();
    const resolvedColor = (p.color || "").trim();
    return {
      ...p,
      name: resolvedName,
      title: resolvedName,
      color: resolvedColor || undefined,
      alreadyMapped: (p.variants || []).some((v) => existingSkus.has(v.sku)),
    };
  });

  return NextResponse.json({ dryRun, candidates });
}

export async function POST(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    mfProductId?: string;
    name?: string;
    title?: string;
    color?: string;
    description?: string;
    category?: string;
    printMethod?: string;
    baseCostInr?: number;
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

  const title = (body.name || body.title || "").trim();
  const category = (body.category || "BIRTHDAY").toUpperCase();
  const printMethod = (body.printMethod || "SUBLIMATION").toUpperCase();
  const fallbackCost = Math.max(50, Math.round(Number(body.baseCostInr) || 350));
  const markupPercent = Math.max(0, Math.min(400, Number(body.markupPercent ?? 85)));
  const variants = Array.isArray(body.variants) ? body.variants : [];

  if (!title || variants.length === 0) {
    return NextResponse.json(
      { error: "Product name and at least one Merch Factory variant SKU are required." },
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
  const parentColor = (body.color || "Classic").trim();

  const mappedVariants = variants.map((v) => {
    const colorName = (v.color || parentColor || "Classic").trim();
    const sizeLabel = (v.size || "Standard").trim();
    const costInr = Math.max(50, Math.round(Number(v.price_inr) || fallbackCost));
    const sellingInr = Math.round(costInr * (1 + markupPercent / 100));

    return {
      sku: v.sku,
      label: v.title || `${colorName} • ${sizeLabel}`,
      size: sizeLabel,
      colorName,
      colorHex: resolveColorHex(colorName),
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
      tagline:
        body.description?.slice(0, 110) ||
        `Custom ${title} (${parentColor}) with 300 DPI live preview`,
      description:
        body.description ||
        `Personalized ${title} printed at 300 DPI with 3-point QC and premium gift packaging.`,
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
