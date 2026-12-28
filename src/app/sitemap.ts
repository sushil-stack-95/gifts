import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { ensureCatalogSeeded } from "@/lib/catalog-sync";
import { ensurePartnerDealsSeeded } from "@/lib/partner-deals-seed";
import { isSafeAffiliateUrl } from "@/lib/partner-deals";
import { GIFT_GUIDES, OCCASION_PAGES, getSiteUrl } from "@/lib/seo-data";

function maxDate(dates: Date[], fallback: Date): Date {
  if (dates.length === 0) return fallback;
  return new Date(Math.max(...dates.map((d) => d.getTime())));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const evergreenDate = new Date("2026-12-28T00:00:00.000Z");

  await Promise.all([ensureCatalogSeeded(), ensurePartnerDealsSeeded()]);

  const [activeProducts, activeDeals] = await Promise.all([
    prisma.product.findMany({
      where: { active: true },
      select: { slug: true, updatedAt: true },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.partnerDeal.findMany({
      where: { active: true },
      select: { imageUrl: true, updatedAt: true },
      orderBy: { updatedAt: "desc" },
    }),
  ]);

  const latestProductAt = maxDate(
    activeProducts.map((p) => p.updatedAt),
    evergreenDate
  );
  const latestDealAt = maxDate(
    activeDeals.map((d) => d.updatedAt),
    evergreenDate
  );
  const latestBlogAt = maxDate(
    GIFT_GUIDES.map((g) => new Date(g.publishedAt)),
    evergreenDate
  );
  const siteLatestAt = maxDate([latestProductAt, latestDealAt, latestBlogAt], evergreenDate);

  const dealImages = Array.from(
    new Set(
      activeDeals
        .map((d) => d.imageUrl)
        .filter((img): img is string => Boolean(img && isSafeAffiliateUrl(img)))
    )
  ).slice(0, 50);

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${siteUrl}/`,
      lastModified: siteLatestAt,
      changeFrequency: "daily",
      priority: 1.0,
      images: [`${siteUrl}/opengraph-image`],
    },
    {
      url: `${siteUrl}/catalog`,
      lastModified: latestProductAt,
      changeFrequency: "daily",
      priority: 0.95,
      images: [`${siteUrl}/opengraph-image`],
    },
    {
      url: `${siteUrl}/deals`,
      lastModified: latestDealAt,
      changeFrequency: "daily",
      priority: 0.9,
      ...(dealImages.length > 0 ? { images: dealImages } : {}),
    },
    {
      url: `${siteUrl}/bulk-corporate-gifts`,
      lastModified: latestProductAt,
      changeFrequency: "monthly",
      priority: 0.85,
    },
    {
      url: `${siteUrl}/blog`,
      lastModified: latestBlogAt,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${siteUrl}/quality-and-printing`,
      lastModified: evergreenDate,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${siteUrl}/affiliates`,
      lastModified: evergreenDate,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${siteUrl}/shipping-and-returns`,
      lastModified: evergreenDate,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${siteUrl}/about`,
      lastModified: evergreenDate,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${siteUrl}/contact`,
      lastModified: evergreenDate,
      changeFrequency: "monthly",
      priority: 0.6,
    },
  ];

  const occasionRoutes: MetadataRoute.Sitemap = Object.values(OCCASION_PAGES).map((occ) => ({
    url: `${siteUrl}/occasions/${occ.slug}`,
    lastModified: latestProductAt,
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  const productRoutes: MetadataRoute.Sitemap = activeProducts.map((p) => ({
    url: `${siteUrl}/gifts/${p.slug}`,
    lastModified: p.updatedAt,
    changeFrequency: "weekly",
    priority: 0.9,
  }));

  const blogRoutes: MetadataRoute.Sitemap = GIFT_GUIDES.map((g) => ({
    url: `${siteUrl}/blog/${g.slug}`,
    lastModified: new Date(g.publishedAt),
    changeFrequency: "monthly",
    priority: 0.75,
  }));

  // Deduplicate entries by URL so Google Search Console never receives duplicate <loc> entries
  const deduped = new Map<string, MetadataRoute.Sitemap[number]>();
  for (const entry of [...staticRoutes, ...occasionRoutes, ...productRoutes, ...blogRoutes]) {
    if (!deduped.has(entry.url)) {
      deduped.set(entry.url, entry);
    }
  }

  return Array.from(deduped.values());
}
