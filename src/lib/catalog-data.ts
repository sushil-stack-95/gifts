export type GiftCategory = "BIRTHDAY" | "CORPORATE" | "FESTIVAL" | "COUPLE";
export type PrintMethod = "SUBLIMATION" | "DTG_EMBROIDERY" | "LASER_ENGRAVING";

export interface SeedVariant {
  sku: string;
  label: string;
  size: string;
  colorName: string;
  colorHex: string;
  priceInr: number;
  costPriceInr?: number;
  inStock: boolean;
}

export interface SeedProduct {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  category: GiftCategory;
  printMethod: PrintMethod;
  materialSpec: string;
  packagingSpec: string;
  basePriceInr: number;
  printWidthPx: number;
  printHeightPx: number;
  printDpi: number;
  featured: boolean;
  mfProductId: string;
  variants: SeedVariant[];
}

export const SEED_PRODUCTS: SeedProduct[] = [
  {
    slug: "sublimation-memory-mug-11oz",
    name: "Signature Photo & Quote Ceramic Mug (11oz)",
    tagline: "Vibrant edge-to-edge sublimation print in a branded keepsake box",
    description:
      "Crafted from AAA-grade glossy ceramic for 300 DPI full-wrap sublimation printing. Microwave-safe, fade-resistant colors, bubble-wrapped and boxed for gifting.",
    category: "BIRTHDAY",
    printMethod: "SUBLIMATION",
    materialSpec: "11oz Ceramic • Sublimation Coating • 300 DPI Print Area (2400×1050 px)",
    packagingSpec: "Protective bubble wrap + branded premium gift box",
    basePriceInr: 449,
    printWidthPx: 2400,
    printHeightPx: 1050,
    printDpi: 300,
    featured: true,
    mfProductId: "MF-MUG11-SUB",
    variants: [
      {
        sku: "MF-MUG11-WHT-STD",
        label: "Classic Snow White (11oz)",
        size: "11oz",
        colorName: "Snow White",
        colorHex: "#FFFFFF",
        priceInr: 449,
        costPriceInr: 185,
        inStock: true,
      },
      {
        sku: "MF-MUG11-RED-STD",
        label: "Ruby Inside Handle (11oz)",
        size: "11oz",
        colorName: "Ruby Rim",
        colorHex: "#B91C1C",
        priceInr: 499,
        costPriceInr: 210,
        inStock: true,
      },
      {
        sku: "MF-MUG11-BLK-MAGIC",
        label: "Heat-Reveal Matte Black (11oz)",
        size: "11oz",
        colorName: "Matte Black",
        colorHex: "#18181B",
        priceInr: 599,
        costPriceInr: 265,
        inStock: true,
      },
    ],
  },
  {
    slug: "couple-illustrated-cotton-tee",
    name: "Custom Couple Portrait Cotton T-Shirt",
    tagline: "100% combed cotton with high-definition DTG & embroidery detailing",
    description:
      "Breathable 180 GSM 100% ring-spun cotton printed via industrial DTG inks at 300 DPI. Add names, anniversary dates, custom quotes, and couple photos with a live front-chest preview.",
    category: "COUPLE",
    printMethod: "DTG_EMBROIDERY",
    materialSpec: "100% Cotton (180 GSM) • DTG & Embroidery • 300 DPI (3000×3600 px)",
    packagingSpec: "Tissue fold + branded premium gift box",
    basePriceInr: 799,
    printWidthPx: 3000,
    printHeightPx: 3600,
    printDpi: 300,
    featured: true,
    mfProductId: "MF-TEE-COUPLE",
    variants: [
      {
        sku: "MF-TEE-BLK-M",
        label: "Obsidian Black • M",
        size: "M",
        colorName: "Obsidian Black",
        colorHex: "#111827",
        priceInr: 799,
        costPriceInr: 390,
        inStock: true,
      },
      {
        sku: "MF-TEE-BLK-L",
        label: "Obsidian Black • L",
        size: "L",
        colorName: "Obsidian Black",
        colorHex: "#111827",
        priceInr: 799,
        costPriceInr: 390,
        inStock: true,
      },
      {
        sku: "MF-TEE-CRM-M",
        label: "Warm Ivory • M",
        size: "M",
        colorName: "Warm Ivory",
        colorHex: "#FAF5EE",
        priceInr: 799,
        costPriceInr: 390,
        inStock: true,
      },
      {
        sku: "MF-TEE-SGE-L",
        label: "Sage Mist • L",
        size: "L",
        colorName: "Sage Mist",
        colorHex: "#4D7C6F",
        priceInr: 829,
        costPriceInr: 410,
        inStock: true,
      },
    ],
  },
  {
    slug: "corporate-embroidered-hoodie",
    name: "Executive Monogram Fleece Hoodie",
    tagline: "Heavyweight 100% cotton hoodie tailored for onboarding & milestone gifting",
    description:
      "320 GSM 100% cotton French terry fleece featuring crisp DTG graphics or chest monogramming. Ideal for team milestones, client gifting, and festive hampers (bulk >25 units supported via review queue).",
    category: "CORPORATE",
    printMethod: "DTG_EMBROIDERY",
    materialSpec: "100% Cotton (320 GSM) • DTG & Chest Embroidery • 300 DPI (3000×3600 px)",
    packagingSpec: "Dust sleeve + branded corporate gift box",
    basePriceInr: 1499,
    printWidthPx: 3000,
    printHeightPx: 3600,
    printDpi: 300,
    featured: true,
    mfProductId: "MF-HOOD-CORP",
    variants: [
      {
        sku: "MF-HOOD-NVY-M",
        label: "Midnight Navy • M",
        size: "M",
        colorName: "Midnight Navy",
        colorHex: "#1E293B",
        priceInr: 1499,
        costPriceInr: 760,
        inStock: true,
      },
      {
        sku: "MF-HOOD-NVY-L",
        label: "Midnight Navy • L",
        size: "L",
        colorName: "Midnight Navy",
        colorHex: "#1E293B",
        priceInr: 1499,
        costPriceInr: 760,
        inStock: true,
      },
      {
        sku: "MF-HOOD-CHR-XL",
        label: "Charcoal Slate • XL",
        size: "XL",
        colorName: "Charcoal Slate",
        colorHex: "#374151",
        priceInr: 1549,
        costPriceInr: 790,
        inStock: true,
      },
    ],
  },
  {
    slug: "laser-engraved-walnut-plaque",
    name: "Laser-Engraved Festive Walnut Desk Plaque",
    tagline: "Precision monochrome laser engraving on seasoned natural hardwood",
    description:
      "Custom engraved keepsake plaque for Diwali, Rakhi, corporate awards, and anniversaries. Artwork is rendered in high-contrast monochrome vector simulation for crisp grain depth.",
    category: "FESTIVAL",
    printMethod: "LASER_ENGRAVING",
    materialSpec: "Seasoned Hardwood • Precision Laser Engraving • 300 DPI Vector/Mono (1800×1200 px)",
    packagingSpec: "Velvet pouch + foam-lined gift box",
    basePriceInr: 899,
    printWidthPx: 1800,
    printHeightPx: 1200,
    printDpi: 300,
    featured: true,
    mfProductId: "MF-PLQ-LASER",
    variants: [
      {
        sku: "MF-PLQ-WLN-6X4",
        label: "Smoked Walnut (6×4 in)",
        size: "6×4 in",
        colorName: "Smoked Walnut",
        colorHex: "#5C3A21",
        priceInr: 899,
        costPriceInr: 410,
        inStock: true,
      },
      {
        sku: "MF-PLQ-OAK-8X6",
        label: "Honey Oak (8×6 in)",
        size: "8×6 in",
        colorName: "Honey Oak",
        colorHex: "#B68450",
        priceInr: 1149,
        costPriceInr: 520,
        inStock: true,
      },
    ],
  },
  {
    slug: "laser-engraved-metal-keychain",
    name: "Engraved Heritage Keychain Gift Set",
    tagline: "Precision laser-etched tag in walnut & brushed brass finish",
    description:
      "Compact yet memorable personalized gift for corporate welcome kits, birthdays, and festive return favors. Supports custom initials, dates, and short quotes.",
    category: "CORPORATE",
    printMethod: "LASER_ENGRAVING",
    materialSpec: "Brushed Brass & Walnut • Laser Engraving • 300 DPI (900×900 px)",
    packagingSpec: "Velvet insert + branded mini gift box",
    basePriceInr: 349,
    printWidthPx: 900,
    printHeightPx: 900,
    printDpi: 300,
    featured: false,
    mfProductId: "MF-KEY-LASER",
    variants: [
      {
        sku: "MF-KEY-WLN-STD",
        label: "Walnut & Brass",
        size: "Standard",
        colorName: "Walnut Brass",
        colorHex: "#6B4423",
        priceInr: 349,
        costPriceInr: 140,
        inStock: true,
      },
      {
        sku: "MF-KEY-BLK-STD",
        label: "Matte Anodized Black",
        size: "Standard",
        colorName: "Anodized Black",
        colorHex: "#1F2937",
        priceInr: 379,
        costPriceInr: 155,
        inStock: true,
      },
    ],
  },
  {
    slug: "festive-couple-mug-duo",
    name: "Festive & Couple Ceramic Mug Duo (Set of 2)",
    tagline: "Matched 11oz sublimation mugs with custom greeting card & wrap",
    description:
      "Pair two 11oz sublimation mugs with shared quotes, wedding or Diwali dates, and photo portraits. Checked through our 3-point color, alignment, and finishing QC.",
    category: "FESTIVAL",
    printMethod: "SUBLIMATION",
    materialSpec: "Twin 11oz Ceramic • Sublimation Printing • 300 DPI (2400×1050 px)",
    packagingSpec: "Dual-slot bubble insert + ribbon gift box",
    basePriceInr: 849,
    printWidthPx: 2400,
    printHeightPx: 1050,
    printDpi: 300,
    featured: false,
    mfProductId: "MF-MUGDUO-SUB",
    variants: [
      {
        sku: "MF-MUGDUO-WHT-2PK",
        label: "Twin Snow White (2×11oz)",
        size: "2×11oz",
        colorName: "Snow White",
        colorHex: "#FFFFFF",
        priceInr: 849,
        costPriceInr: 370,
        inStock: true,
      },
      {
        sku: "MF-MUGDUO-GLD-2PK",
        label: "Festive Gold Rim (2×11oz)",
        size: "2×11oz",
        colorName: "Gold Rim",
        colorHex: "#D97706",
        priceInr: 949,
        costPriceInr: 420,
        inStock: true,
      },
    ],
  },
];
