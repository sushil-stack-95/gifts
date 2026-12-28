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
    name: "Qikink Classic White Ceramic Mug (11oz)",
    category: "BIRTHDAY",
    printMethod: "SUBLIMATION",
    description: "Budget-friendly 11oz sublimation ceramic mug (~₹121 base incl. 5% GST) supporting live dynamic customizer artwork.",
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
    name: "Qikink Inner-Color Handle Mug (11oz)",
    category: "COUPLE",
    printMethod: "SUBLIMATION",
    description: "Vibrant colored inside & handle 11oz ceramic mug (~₹158 base incl. GST) for anniversaries and birthdays.",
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
    name: "Qikink Magic Color-Changing Mug (11oz)",
    category: "BIRTHDAY",
    printMethod: "SUBLIMATION",
    description: "Heat-sensitive black mug (~₹210 base incl. GST) that reveals your custom 300 DPI photo when hot coffee is poured.",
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
    name: "Qikink 180 GSM 100% Cotton Custom Tee",
    category: "COUPLE",
    printMethod: "DTG_EMBROIDERY",
    description: "Soft 180 GSM combed cotton T-shirt (~₹245 base) supporting dynamic 300 DPI DTG customizer prints.",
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
    name: "Qikink 320 GSM Cotton Fleece Custom Hoodie",
    category: "CORPORATE",
    printMethod: "DTG_EMBROIDERY",
    description: "Heavyweight winter fleece hoodie (~₹590 base) tailored for corporate kits and personalized gifting.",
    costPriceInr: 590,
    defaultSku: "QK-HOOD-NVY-L",
    size: "L",
    colorName: "Midnight Navy",
    colorHex: "#1E293B",
    printWidthPx: 3000,
    printHeightPx: 3600,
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
      materialSpec: `Qikink POD • ${tpl.printMethod} • ${tpl.printWidthPx}×${tpl.printHeightPx} px @ 300 DPI`,
      packagingSpec: "Protective packaging + Vibears Gifts quality check",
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
