import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export interface QikinkStarterTemplate {
  id: string;
  name: string;
  category: string;
  printMethod: string;
  description: string;
  costPriceInr: number;
  defaultSku: string;
  size: string;
  colorName: string;
  colorHex: string;
  printWidthPx: number;
  printHeightPx: number;
}

const QIKINK_TEMPLATES: QikinkStarterTemplate[] = [
  {
    id: "qk_mug_white_11oz",
    name: "Classic White Ceramic Photo Mug (11oz)",
    category: "BIRTHDAY",
    printMethod: "SUBLIMATION",
    description:
      "Glossy 11oz ceramic mug printed edge-to-edge in 300 DPI sublimation. Dishwasher-friendly and crafted for birthdays & daily keepsakes.",
    costPriceInr: 121,
    defaultSku: "QK-MUG-WHT-11OZ",
    size: "11oz",
    colorName: "Snow White",
    colorHex: "#FFFFFF",
    printWidthPx: 2400,
    printHeightPx: 1050,
  },
  {
    id: "qk_mug_inner_color",
    name: "Ruby Accent Ceramic Photo Mug (11oz)",
    category: "COUPLE",
    printMethod: "SUBLIMATION",
    description:
      "Vibrant colored rim & handle 11oz ceramic mug with crisp 300 DPI wraparound photo & quote printing for anniversaries and couples.",
    costPriceInr: 158,
    defaultSku: "QK-MUG-RED-11OZ",
    size: "11oz",
    colorName: "Ruby Red",
    colorHex: "#B91C1C",
    printWidthPx: 2400,
    printHeightPx: 1050,
  },
  {
    id: "qk_mug_magic_black",
    name: "Heat-Reveal Magic Photo Mug (11oz)",
    category: "BIRTHDAY",
    printMethod: "SUBLIMATION",
    description:
      "Matte black heat-sensitive ceramic mug that reveals your custom 300 DPI photo and message when hot coffee or tea is poured.",
    costPriceInr: 210,
    defaultSku: "QK-MUG-MAGIC-11OZ",
    size: "11oz",
    colorName: "Matte Black",
    colorHex: "#18181B",
    printWidthPx: 2400,
    printHeightPx: 1050,
  },
  {
    id: "qk_tee_cotton_unisex",
    name: "Custom 180 GSM 100% Cotton Graphic Tee",
    category: "COUPLE",
    printMethod: "DTG_EMBROIDERY",
    description:
      "Soft 180 GSM combed ring-spun cotton T-shirt printed with breathable 300 DPI DTG inks for custom portraits, dates, and quotes.",
    costPriceInr: 245,
    defaultSku: "QK-TEE-BLK-M",
    size: "M",
    colorName: "Obsidian Black",
    colorHex: "#111827",
    printWidthPx: 3000,
    printHeightPx: 3600,
  },
  {
    id: "qk_hoodie_fleece",
    name: "Heavyweight 320 GSM Cotton Fleece Hoodie",
    category: "CORPORATE",
    printMethod: "DTG_EMBROIDERY",
    description:
      "Warm 320 GSM 100% cotton French terry hoodie tailored for corporate welcome kits, team offsites, and personalized gifting.",
    costPriceInr: 590,
    defaultSku: "QK-HOOD-NVY-L",
    size: "L",
    colorName: "Midnight Navy",
    colorHex: "#1E293B",
    printWidthPx: 3000,
    printHeightPx: 3600,
  },
  {
    id: "qk_mug_festive_enamel",
    name: "Festive Heritage Enamel Gift Mug",
    category: "FESTIVAL",
    printMethod: "SUBLIMATION",
    description:
      "Lightweight rimmed enamel keepsake mug personalized with festive wishes, names, and photos at 300 DPI.",
    costPriceInr: 175,
    defaultSku: "QK-MUG-FEST-ENAMEL",
    size: "11oz",
    colorName: "Classic Cream",
    colorHex: "#FAF5EE",
    printWidthPx: 2400,
    printHeightPx: 1050,
  },
];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const existingSkus = new Set(
    (await prisma.productVariant.findMany({ select: { sku: true } })).map((v) => v.sku)
  );

  const templates = QIKINK_TEMPLATES.map((t) => ({
    ...t,
    alreadyMapped: existingSkus.has(t.defaultSku),
  }));

  return NextResponse.json({ templates });
}

export async function POST(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    templateId?: string;
    sku?: string;
    markupPercent?: number;
  };

  const tpl = QIKINK_TEMPLATES.find((t) => t.id === body.templateId);
  if (!tpl) {
    return NextResponse.json({ error: "Qikink template not found." }, { status: 404 });
  }

  const sku = (body.sku || tpl.defaultSku).trim();
  const markupPercent = Math.max(10, Math.min(400, Number(body.markupPercent ?? 120)));
  const sellingInr = Math.round(tpl.costPriceInr * (1 + markupPercent / 100));

  const dupSku = await prisma.productVariant.findUnique({ where: { sku } });
  if (dupSku) {
    return NextResponse.json({ error: `SKU ${sku} is already in catalog.` }, { status: 409 });
  }

  let slug = slugify(tpl.name);
  if (await prisma.product.findUnique({ where: { slug } })) {
    slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
  }

  const product = await prisma.product.create({
    data: {
      slug,
      name: tpl.name,
      tagline: tpl.description.slice(0, 110),
      description: tpl.description,
      category: tpl.category,
      printMethod: tpl.printMethod,
      materialSpec: `${tpl.printMethod} • ${tpl.printWidthPx}×${tpl.printHeightPx} px @ 300 DPI`,
      packagingSpec: "Protective bubble wrap + branded Vibears Gifts box",
      basePriceInr: sellingInr,
      printWidthPx: tpl.printWidthPx,
      printHeightPx: tpl.printHeightPx,
      printDpi: 300,
      featured: true,
      active: true,
      supplier: "QIKINK",
      variants: {
        create: [
          {
            sku,
            label: `${tpl.colorName} • ${tpl.size}`,
            size: tpl.size,
            colorName: tpl.colorName,
            colorHex: tpl.colorHex,
            priceInr: sellingInr,
            costPriceInr: tpl.costPriceInr,
            inStock: true,
          },
        ],
      },
    },
    include: { variants: true },
  });

  return NextResponse.json({ product }, { status: 201 });
}
