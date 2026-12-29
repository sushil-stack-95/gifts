import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/catalog-sync", () => ({
  ensureCatalogSeeded: vi.fn().mockResolvedValue({ seeded: false, count: 0 }),
}));

vi.mock("@/lib/partner-deals-seed", () => ({
  ensurePartnerDealsSeeded: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    product: {
      findMany: vi.fn().mockResolvedValue([
        {
          slug: "custom-11oz-mug",
          name: "Custom 11oz Mug",
          description: "300 DPI personalized ceramic mug",
          category: "BIRTHDAY",
          basePriceInr: 299,
          updatedAt: new Date("2026-12-28T10:00:00.000Z"),
          variants: [{ sku: "QK-MUG-WHT", priceInr: 266, inStock: true }],
        },
      ]),
    },
    partnerDeal: {
      findMany: vi.fn().mockResolvedValue([
        { updatedAt: new Date("2026-12-28T12:00:00.000Z") },
      ]),
    },
  },
}));

import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { GET as getStaticXmlSitemap } from "@/app/sitemap-gifts.xml/route";
import { GET as getMerchantFeed } from "@/app/merchant-feed.xml/route";
import { parseLeadContact } from "@/lib/leads";

describe("Search Console SEO, Google Merchant Feed & Growth Leads", () => {
  it("blocks /go affiliate redirects and utility pages while declaring sitemaps & feed", () => {
    const config = robots();
    const rules = Array.isArray(config.rules) ? config.rules[0] : config.rules;
    expect(config.sitemap).toEqual([
      "https://gifts.vibears.in/sitemap.xml",
      "https://gifts.vibears.in/sitemap-gifts.xml",
    ]);
    expect(rules?.disallow).toEqual(
      expect.arrayContaining(["/api/", "/go/", "/cart", "/orders/", "/admin", "/track"])
    );
    expect(rules?.allow).toEqual(
      expect.arrayContaining([
        "/",
        "/catalog",
        "/deals",
        "/gifts-under-299",
        "/gifts-under-499",
        "/gifts-under-999",
        "/merchant-feed.xml",
      ])
    );
  });

  it("emits unique URLs including budget pages & 8 guides in sitemaps and valid RSS XML in /merchant-feed.xml", async () => {
    const entries = await sitemap();
    const urls = entries.map((e) => e.url);

    expect(new Set(urls).size).toBe(urls.length);
    expect(urls).toContain("https://gifts.vibears.in/gifts-under-299");
    expect(urls).toContain("https://gifts.vibears.in/gifts-under-499");
    expect(urls).toContain("https://gifts.vibears.in/gifts-under-999");
    expect(urls).toContain("https://gifts.vibears.in/blog/best-cashback-credit-cards-flipkart-myntra-shopping-india");

    const xmlRes = await getStaticXmlSitemap();
    expect(xmlRes.status).toBe(200);
    expect(xmlRes.headers.get("content-type")).toBe("application/xml; charset=utf-8");
    const body = await xmlRes.text();
    expect(body).toContain("<loc>https://gifts.vibears.in/gifts-under-499</loc>");

    const feedRes = await getMerchantFeed();
    expect(feedRes.status).toBe(200);
    const feedXml = await feedRes.text();
    expect(feedXml).toContain("xmlns:g=\"http://base.google.com/ns/1.0\"");
    expect(feedXml).toContain("<g:id>QK-MUG-WHT</g:id>");
    expect(feedXml).toContain("<g:price>266.00 INR</g:price>");
  });

  it("normalizes WhatsApp numbers and emails cleanly for lead capture", () => {
    expect(parseLeadContact("+91 98765 43210")).toEqual({
      contact: "9876543210",
      channel: "WHATSAPP",
    });
    expect(parseLeadContact("Buyer@Example.com")).toEqual({
      contact: "buyer@example.com",
      channel: "EMAIL",
    });
    expect(parseLeadContact("12345")).toBeNull();
  });
});
