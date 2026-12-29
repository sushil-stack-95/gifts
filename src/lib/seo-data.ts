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
    ctaSlug: "/occasions/birthday",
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
  {
    slug: "best-gifts-under-500-rupees-india",
    title: "15+ Best Personalized Gifts & Branded Finds Under ₹499 in India",
    metaDescription:
      "Shop personalized 11oz photo mugs, fragrance sets, skincare kits, and birthday surprises under ₹499 across India with live preview and courier tracking.",
    categoryLabel: "Budget Picks",
    readTime: "4 min read",
    publishedAt: "2026-12-27",
    excerpt:
      "Thoughtful gifting does not need a massive budget—combine 300 DPI customized mugs under ₹299 with curated Myntra and storewide steals under ₹499.",
    sections: [
      {
        heading: "1. Personalized 11oz Photo Mugs Starting Under ₹299",
        body: "Custom ceramic mugs remain India's highest-value birthday and farewell gift because they deliver daily utility alongside personal photos, names, and custom greeting cards.",
      },
      {
        heading: "2. Partner Store Beauty & Grooming Combos Under ₹499",
        body: "Paired with curated deals from top Indian stores on perfume gift sets, coffee body butters, and tripod selfie kits, you can build a multi-item gift hamper well under ₹499.",
      },
    ],
    ctaSlug: "/gifts-under-499",
    ctaLabel: "Shop Gifts Under ₹499",
  },
  {
    slug: "return-gift-ideas-under-299-birthday-wedding-india",
    title: "Return Gift Ideas Under ₹299 for Birthdays, Weddings & Baby Showers",
    metaDescription:
      "Discover memorable return gifts under ₹299 in India—custom printed mugs, travel selfie sticks, body care minis, and bulk discounts for 25+ guests.",
    categoryLabel: "Return Gifts",
    readTime: "3 min read",
    publishedAt: "2026-12-27",
    excerpt:
      "Upgrade party return favors from disposable plastic trinkets to personalized keepsakes and verified brand minis under ₹299.",
    sections: [
      {
        heading: "Order Individual or Bulk Batches Effortlessly",
        body: "Whether ordering 10 personalized mugs for a family celebration or 25+ hampers via Corporate & Event Bulk Review, Vibears Gifts matches consistent 300 DPI quality with GST-inclusive courier quotes.",
      },
      {
        heading: "Mix Custom Keepsakes with Curated Partner Steals",
        body: "Explore our Under ₹299 collection combining customizable gifts with daily high-discount partner store deals.",
      },
    ],
    ctaSlug: "/gifts-under-299",
    ctaLabel: "Explore Picks Under ₹299",
  },
  {
    slug: "best-cashback-credit-cards-flipkart-myntra-shopping-india",
    title: "Best Cashback & Reward Credit Cards for Flipkart, Myntra & Gift Shopping (2026)",
    metaDescription:
      "Compare Axis Flipkart, HDFC Pixel Play, Yes Bank Pop-Club, HSBC Platinum, and lifetime-free Rupay cards to maximize cashback on Indian online shopping.",
    categoryLabel: "Smart Savings",
    readTime: "5 min read",
    publishedAt: "2026-12-28",
    excerpt:
      "Save an extra 5% to lifetime-free reward points whenever you shop festive sales on Flipkart, Myntra, and partner gift stores.",
    sections: [
      {
        heading: "Stack Storewide Sales with Cashback Cards",
        body: "Combining 50–80% sale offers on Myntra and Flipkart with dedicated cashback credit cards like Axis Flipkart or all-digital HDFC Pixel Play multiplies overall festive savings.",
      },
      {
        heading: "Lifetime-Free UPI & Everyday Cards",
        body: "Cards with zero joining fees like DCB Novio and Axis Neo RuPay earn everyday reward points across UPI merchant scans and dining without annual fee stress.",
      },
    ],
    ctaSlug: "/deals",
    ctaLabel: "View Top Card & Store Offers",
  },
  {
    slug: "valentine-anniversary-personalized-gift-guide-india",
    title: "Valentine's Day & Anniversary Personalized Gift Ideas Couples Actually Love",
    metaDescription:
      "Create personalized couple photo mugs, matched cotton T-shirts, jewellery deals, and walnut engraved plaques delivered pan-India.",
    categoryLabel: "Couple & Romance",
    readTime: "4 min read",
    publishedAt: "2026-12-28",
    excerpt:
      "Move beyond last-minute chocolates with custom name-and-date apparel, twin coffee mugs, and luxury perfume hampers.",
    sections: [
      {
        heading: "Pair a Custom Printed Keepsake with Fine Jewellery or Fragrance",
        body: "Customize a matched mug duo or 180 GSM couple tee inside our studio, then complement it with deeply discounted fine jewellery and EDP gift sets on our Partner Deals page.",
      },
    ],
    ctaSlug: "/occasions/couple",
    ctaLabel: "Customize Couple Gifts",
  },
];

export interface BudgetSeoConfig {
  slug: "gifts-under-299" | "gifts-under-499" | "gifts-under-999";
  maxPriceInr: number;
  title: string;
  metaTitle: string;
  metaDescription: string;
  headline: string;
  subheadline: string;
  keywords: string[];
  faqs: Array<{ question: string; answer: string }>;
}

export const BUDGET_PAGES: Record<string, BudgetSeoConfig> = {
  "gifts-under-299": {
    slug: "gifts-under-299",
    maxPriceInr: 299,
    title: "Gifts Under ₹299",
    metaTitle: "Best Gifts Under ₹299 in India — Custom Mugs & Deals | Vibears Gifts",
    metaDescription:
      "Shop customized 300 DPI mugs and curated Flipkart & Myntra gift deals under ₹299 in India with pan-India delivery and instant offers.",
    headline: "Thoughtful Custom Gifts & Brand Steals Under ₹299",
    subheadline:
      "Auto-curated personalized gifts and verified partner store deals priced at ₹299 or less — ideal for return favors, Secret Santa, and quick surprises.",
    keywords: [
      "gifts under 299 india",
      "birthday return gifts under 300",
      "custom photo mug under 299",
    ],
    faqs: [
      {
        question: "Are personalized gifts really available under ₹299?",
        answer:
          "Yes! Our classic white 11oz sublimation ceramic mug starts below ₹299 alongside curated beauty, self-care, and gadget partner deals under ₹299.",
      },
      {
        question: "Can I add a custom gift message under ₹299?",
        answer:
          "Every customizable product includes live text & photo personalization inside our 300 DPI studio before checkout.",
      },
    ],
  },
  "gifts-under-499": {
    slug: "gifts-under-499",
    maxPriceInr: 499,
    title: "Gifts Under ₹499",
    metaTitle: "Best Personalized Gifts Under ₹499 in India | Vibears Gifts",
    metaDescription:
      "Discover the best personalized mugs, cotton tees, perfume sets, and birthday gifts under ₹499 in India with live preview & fast courier delivery.",
    headline: "Most-Loved Custom Gifts & Partner Deals Under ₹499",
    subheadline:
      "Every custom gift product and verified Flipkart/Myntra partner find priced at ₹499 or below, updated automatically from our catalog.",
    keywords: [
      "best gifts under 500 india",
      "personalized gifts under 499",
      "birthday gifts under 500 for friends",
    ],
    faqs: [
      {
        question: "How quickly do gifts under ₹499 ship across India?",
        answer:
          "Choose air or surface courier partners at checkout after checking live GST-inclusive rates and ETA for your 6-digit Indian pincode.",
      },
      {
        question: "Do partner store deals under ₹499 open on the merchant store?",
        answer:
          "Yes, clicking Buy / Grab Offer on a Partner Deal redirects cleanly to Flipkart, Myntra, or the partner brand store checkout.",
      },
    ],
  },
  "gifts-under-999": {
    slug: "gifts-under-999",
    maxPriceInr: 999,
    title: "Gifts Under ₹999",
    metaTitle: "Premium Custom Gifts & Hampers Under ₹999 India | Vibears Gifts",
    metaDescription:
      "Shop custom 180 GSM apparel, engraved plaques, wellness gadgets, and festive hampers under ₹999 across India with 3-point QC protection.",
    headline: "Signature Personalized Gifts & Gadgets Under ₹999",
    subheadline:
      "From laser-engraved desk plaques and customized apparel to wellness massage guns and luxury perfume gift sets under ₹999.",
    keywords: [
      "gifts under 999 india",
      "anniversary gifts under 1000",
      "personalized couple gifts under 999",
    ],
    faqs: [
      {
        question: "Is Cash on Delivery available for gifts under ₹999?",
        answer:
          "Yes! Select COD in the cart and verify your phone number via 4-digit OTP to place your customized gift order.",
      },
      {
        question: "Are all custom prints checked before shipping?",
        answer:
          "Yes, every customized item passes our 3-Point Quality Check inspecting print alignment, color richness, and protective packaging.",
      },
    ],
  },
};
