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
        { slug: "custom-11oz-mug", updatedAt: new Date("2026-12-28T10:00:00.000Z") },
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

describe("Search Console SEO: robots & sitemaps", () => {
  it("blocks /go affiliate redirects and utility pages while declaring sitemaps", () => {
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
      expect.arrayContaining(["/", "/catalog", "/deals", "/affiliates", "/gifts/"])
    );
  });

  it("emits unique, Search Console-ready URLs in sitemap() and pure XML with Content-Length in /sitemap-gifts.xml", async () => {
    const entries = await sitemap();
    const urls = entries.map((e) => e.url);

    // Zero duplicate URLs
    expect(new Set(urls).size).toBe(urls.length);

    expect(urls).toContain("https://gifts.vibears.in/");
    expect(urls).toContain("https://gifts.vibears.in/catalog");
    expect(urls).toContain("https://gifts.vibears.in/deals");
    expect(urls).toContain("https://gifts.vibears.in/affiliates");
    expect(urls).toContain("https://gifts.vibears.in/occasions/birthday");
    expect(urls).toContain("https://gifts.vibears.in/gifts/custom-11oz-mug");

    // Excludes non-indexable redirects & utility paths
    expect(urls.some((u) => u.includes("/go/"))).toBe(false);
    expect(urls.some((u) => u.includes("/admin"))).toBe(false);
    expect(urls.some((u) => u.includes("/cart"))).toBe(false);

    const xmlRes = await getStaticXmlSitemap();
    expect(xmlRes.status).toBe(200);
    expect(xmlRes.headers.get("content-type")).toBe("application/xml; charset=utf-8");
    expect(Number(xmlRes.headers.get("content-length"))).toBeGreaterThan(200);
    const body = await xmlRes.text();
    expect(body).toContain("<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">");
    expect(body).toContain("<loc>https://gifts.vibears.in/deals</loc>");
    expect(body).not.toContain("<image:image>");
  });
});
