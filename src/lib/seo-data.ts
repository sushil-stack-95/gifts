import { GiftCategory } from "@/lib/catalog-data";

export function getSiteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "https://gifts.vibears.in").replace(/\/+$/, "");
}

export interface OccasionSeoConfig {
  slug: "birthday" | "corporate" | "festival" | "couple";
  category: GiftCategory;
  title: string;
  metaTitle: string;
  metaDescription: string;
  heroEyebrow: string;
  heroHeadline: string;
  heroSubheading: string;
  keywords: string[];
  faqs: Array<{ question: string; answer: string }>;
}

export const OCCASION_PAGES: Record<string, OccasionSeoConfig> = {
  birthday: {
    slug: "birthday",
    category: "BIRTHDAY",
    title: "Personalized Birthday Gifts",
    metaTitle: "Personalized Birthday Gifts India | Vibears Gifts",
    metaDescription:
      "Design personalized birthday gifts online in India with 300 DPI live preview: custom 11oz photo mugs, cotton tees, gift wrapping & pan-India courier delivery.",
    heroEyebrow: "Birthday Gift Collection",
    heroHeadline: "Personalized Birthday Gifts Made to Be Remembered",
    heroSubheading:
      "Add their name, favorite photo, and birthday quote with instant 300 DPI live preview, luxury gift wrapping, and custom greeting cards.",
    keywords: [
      "personalized birthday gifts india",
      "custom photo mug birthday",
      "customized birthday gift with name",
      "300 dpi sublimation mug india",
    ],
    faqs: [
      {
        question: "How fast are personalized birthday gifts delivered in India?",
        answer:
          "At checkout you can choose fastest air couriers (1–3 days in metros via BlueDart or Xpressbees Air) or economical surface shipping (4–6 days) with live pincode quotes.",
      },
      {
        question: "Can I preview my photo and birthday message before ordering?",
        answer:
          "Yes. Our interactive Canvas & SVG customizer renders your photo, font, color, and quote live and verifies 300 DPI resolution before you add to cart.",
      },
      {
        question: "Do birthday gifts include gift wrapping and a greeting card?",
        answer:
          "Every item ships in a protective bubble-wrapped branded gift box, and you can add premium gift wrapping plus a custom printed greeting-card message inside the studio.",
      },
    ],
  },
  corporate: {
    slug: "corporate",
    category: "CORPORATE",
    title: "Custom Corporate Gifts",
    metaTitle: "Custom Corporate Gifts & Welcome Kits | Vibears Gifts",
    metaDescription:
      "Order custom corporate gifts, 320 GSM embroidered cotton hoodies, and laser-engraved keychains in India with bulk review (>25 units) & GST courier quotes.",
    heroEyebrow: "Corporate & Team Gifting",
    heroHeadline: "Executive Corporate Gifts & Branded Welcome Kits",
    heroSubheading:
      "Monogrammed 100% cotton hoodies, laser-engraved desk plaques, and precision brass keychains built for employee onboarding, client appreciation, and milestone hampers.",
    keywords: [
      "custom corporate gifts india",
      "personalized employee welcome kit",
      "embroidered corporate hoodies india",
      "laser engraved corporate gifts",
    ],
    faqs: [
      {
        question: "How do bulk corporate orders over 25 pieces work?",
        answer:
          "Orders above 25 pieces are automatically routed to our priority Corporate Bulk Review queue so our production team verifies artwork, stock, and batch dispatch before charging.",
      },
      {
        question: "Are courier quotes GST-inclusive?",
        answer:
          "Yes. All live pincode courier rates returned at checkout are GST-inclusive and let you route by cheapest, fastest, or best-rated partner.",
      },
      {
        question: "What printing methods are used for corporate apparel and plaques?",
        answer:
          "Apparel uses 300 DPI DTG printing and chest embroidery on 100% cotton, while keychains and wooden plaques use precision monochrome laser engraving.",
      },
    ],
  },
  festival: {
    slug: "festival",
    category: "FESTIVAL",
    title: "Personalized Festival Gifts",
    metaTitle: "Personalized Diwali & Festival Gifts | Vibears Gifts",
    metaDescription:
      "Celebrate Diwali, Rakhi, and festivals with custom laser-engraved walnut plaques and twin 11oz sublimation mug duos delivered across India.",
    heroEyebrow: "Festive Gifting Collection",
    heroHeadline: "Artisanal Festive Gifts for Diwali, Rakhi & Celebrations",
    heroSubheading:
      "Pair seasoned walnut laser-engraved keepsakes with matched ceramic mug duos, inspected through our 3-point quality check and packed in branded gift boxes.",
    keywords: [
      "personalized diwali gifts india",
      "custom laser engraved wooden plaque",
      "festive gift hampers personalized",
      "custom mug gift set india",
    ],
    faqs: [
      {
        question: "How does laser engraving preview work for wooden plaques?",
        answer:
          "Our studio automatically simulates monochrome wood-burnt engraving contrast so you can inspect text legibility and photo etching before production.",
      },
      {
        question: "Is Cash on Delivery (COD) available for festive gifts?",
        answer:
          "Yes. Select COD in the cart to fetch live serviceable couriers and COD-inclusive shipping charges for your 6-digit Indian pincode.",
      },
    ],
  },
  couple: {
    slug: "couple",
    category: "COUPLE",
    title: "Custom Couple & Anniversary Gifts",
    metaTitle: "Personalized Couple & Anniversary Gifts India | Vibears Gifts",
    metaDescription:
      "Create custom couple portrait 100% cotton T-shirts, twin anniversary mugs, and engraved keepsakes with live preview and pan-India tracking.",
    heroEyebrow: "Couple & Anniversary Studio",
    heroHeadline: "Personalized Couple Gifts Crafted Around Your Story",
    heroSubheading:
      "Celebrate anniversaries, weddings, and milestones with 180 GSM 100% cotton couple tees and matched ceramic mugs featuring your names, dates, and portraits.",
    keywords: [
      "personalized couple gifts india",
      "custom anniversary t-shirts couple",
      "couple photo mug india",
      "customized anniversary gift with date",
    ],
    faqs: [
      {
        question: "What fabric quality is used for custom couple T-shirts?",
        answer:
          "We print on 180 GSM 100% combed ring-spun cotton using industrial 300 DPI DTG inks designed for soft hand-feel and wash durability.",
      },
      {
        question: "What happens if a ceramic mug arrives damaged in transit?",
        answer:
          "Every order page includes a built-in damage-photo upload flow so you can submit transit damage photos directly for a fast QC replacement review.",
      },
    ],
  },
};

export interface GiftGuideArticle {
  slug: string;
  title: string;
  metaDescription: string;
  categoryLabel: string;
  readTime: string;
  publishedAt: string;
  excerpt: string;
  sections: Array<{ heading: string; body: string }>;
  ctaSlug: string;
  ctaLabel: string;
}

export const GIFT_GUIDES: GiftGuideArticle[] = [
  {
    slug: "best-personalized-birthday-gift-ideas-india",
    title: "Best Personalized Birthday Gift Ideas in India (2026 Guide)",
    metaDescription:
      "Discover thoughtful personalized birthday gifts in India—from 11oz 300 DPI sublimation photo mugs to 100% cotton tees and custom greeting cards.",
    categoryLabel: "Birthday Guide",
    readTime: "4 min read",
    publishedAt: "2026-12-20",
    excerpt:
      "Why customized gifts with real photos, milestone dates, and handwritten-style greeting cards outperform generic gift vouchers.",
    sections: [
      {
        heading: "1. Start with a Keepsake They Use Every Morning",
        body: "An 11oz AAA-grade ceramic mug printed with edge-to-edge 300 DPI sublimation keeps colors vibrant through daily coffee runs and microwave use. Adding a personal inside joke or birthday date turns an everyday object into a lasting memory.",
      },
      {
        heading: "2. Always Check Photo Resolution Before Printing",
        body: "Compressed WhatsApp forwards often look soft when blown up for print. Using a live customizer that checks natural pixel dimensions against 300 DPI print-area specs prevents blurry prints before production ever starts.",
      },
      {
        heading: "3. Presentation Matters as Much as the Print",
        body: "Bubble-wrap cushioning paired with a branded gift box and a custom greeting-card message ensures the gift arrives safely across Indian pin codes and feels ready to unbox immediately.",
      },
    ],
    ctaSlug: "/gifts/sublimation-memory-mug-11oz",
    ctaLabel: "Customize a Birthday Mug",
  },
  {
    slug: "300-dpi-sublimation-vs-dtg-vs-laser-engraving",
    title: "Sublimation vs. DTG Cotton Printing vs. Laser Engraving: Choosing the Right Finish",
    metaDescription:
      "Learn when to choose 300 DPI sublimation, 100% cotton DTG & embroidery, or monochrome laser engraving for your custom gifts.",
    categoryLabel: "Production Specs",
    readTime: "5 min read",
    publishedAt: "2026-12-22",
    excerpt:
      "A practical breakdown of Vibears Gifts' three production methods and how our 3-point QC protects color, alignment, and finishing.",
    sections: [
      {
        heading: "Sublimation Printing (11oz Ceramic Mugs)",
        body: "Sublimation infuses dye directly into a polymer-coated ceramic surface under heat and pressure, producing photographic gradients with zero peeling.",
      },
      {
        heading: "DTG & Embroidery (100% Cotton Apparel)",
        body: "Direct-to-Garment (DTG) printing bonds water-based pigment inks onto 180–320 GSM combed cotton fibers, preserving breathability while rendering full-color portraits and crisp typography.",
      },
      {
        heading: "Laser Engraving (Walnut Plaques & Brass Keychains)",
        body: "Precision laser beams etch monochrome vectors and names directly into seasoned hardwood or anodized metal—ideal for timeless corporate awards and festive desk keepsakes.",
      },
    ],
    ctaSlug: "/quality-and-printing",
    ctaLabel: "Explore 3-Point QC Standards",
  },
  {
    slug: "corporate-welcome-kit-ideas-for-indian-teams",
    title: "Corporate Welcome Kit & Client Gifting Ideas for Modern Indian Teams",
    metaDescription:
      "Plan memorable employee onboarding kits and client hampers with custom embroidered hoodies, engraved keychains, and pan-India courier routing.",
    categoryLabel: "Corporate Gifting",
    readTime: "4 min read",
    publishedAt: "2026-12-24",
    excerpt:
      "How startups and enterprises design cohesive onboarding kits without inventory headaches using print-on-demand fulfillment.",
    sections: [
      {
        heading: "Pair Wearable Comfort with Desk Utility",
        body: "Combining a 320 GSM 100% cotton monogrammed hoodie with a laser-engraved brass keychain or walnut desk plaque creates a tactile welcome kit remote employees actually use.",
      },
      {
        heading: "Smart Pan-India Dispatch & Bulk Protection",
        body: "Smaller batches (1–25 units) ship directly with live pincode courier quotes (cheapest, fastest, or best-rated), while larger corporate orders over 25 pieces route through priority bulk review.",
      },
    ],
    ctaSlug: "/bulk-corporate-gifts",
    ctaLabel: "View Corporate Bulk Options",
  },
  {
    slug: "unique-festive-and-anniversary-keepsake-ideas",
    title: "Unique Diwali, Festive & Anniversary Keepsake Ideas Worth Keeping",
    metaDescription:
      "Go beyond generic sweets and gift cards with custom laser-engraved walnut plaques and matched couple ceramic mug duos.",
    categoryLabel: "Festive & Couple",
    readTime: "3 min read",
    publishedAt: "2026-12-26",
    excerpt:
      "How thoughtful personalization and 3-point quality checks turn festive hampers and anniversary surprises into lifelong desk pieces.",
    sections: [
      {
        heading: "Warm Hardwood & Monochrome Precision",
        body: "Laser-engraved walnut plaques bring understated elegance to Diwali gifting and milestone anniversaries—featuring family names, blessings, or meaningful dates.",
      },
      {
        heading: "Matched Mug Duos with Custom Greeting Cards",
        body: "Twin 11oz ceramic mugs paired with a personalized card create an instant ritual for couples and newlyweds.",
      },
    ],
    ctaSlug: "/occasions/festival",
    ctaLabel: "Browse Festive Gifts",
  },
];
