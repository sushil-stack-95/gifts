import "server-only";
import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { ensureCatalogSeeded } from "@/lib/catalog-sync";
import { ensurePartnerDealsSeeded } from "@/lib/partner-deals-seed";
import { BUDGET_PAGES, GIFT_GUIDES, OCCASION_PAGES, getSiteUrl } from "@/lib/seo-data";

function maxDate(dates: Date[], fallback: Date): Date {
  if (dates.length === 0) return fallback;
  return new Date(Math.max(...dates.map((d) => d.getTime())));
}

export async function buildSitemapEntries(): Promise<MetadataRoute.Sitemap> {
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
      select: { updatedAt: true },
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

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, lastModified: siteLatestAt, changeFrequency: "daily", priority: 1.0 },
    { url: `${siteUrl}/catalog`, lastModified: latestProductAt, changeFrequency: "daily", priority: 0.95 },
    { url: `${siteUrl}/deals`, lastModified: latestDealAt, changeFrequency: "daily", priority: 0.9 },
    {
      url: `${siteUrl}/bulk-corporate-gifts`,
      lastModified: latestProductAt,
      changeFrequency: "monthly",
      priority: 0.85,
    },
    { url: `${siteUrl}/blog`, lastModified: latestBlogAt, changeFrequency: "weekly", priority: 0.8 },
    {
      url: `${siteUrl}/quality-and-printing`,
      lastModified: evergreenDate,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    { url: `${siteUrl}/affiliates`, lastModified: evergreenDate, changeFrequency: "monthly", priority: 0.7 },
    {
      url: `${siteUrl}/shipping-and-returns`,
      lastModified: evergreenDate,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    { url: `${siteUrl}/about`, lastModified: evergreenDate, changeFrequency: "monthly", priority: 0.6 },
    { url: `${siteUrl}/contact`, lastModified: evergreenDate, changeFrequency: "monthly", priority: 0.6 },
  ];

  const budgetRoutes: MetadataRoute.Sitemap = Object.values(BUDGET_PAGES).map((b) => ({
    url: `${siteUrl}/${b.slug}`,
    lastModified: maxDate([latestProductAt, latestDealAt], evergreenDate),
    changeFrequency: "daily",
    priority: 0.9,
  }));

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

  const deduped = new Map<string, MetadataRoute.Sitemap[number]>();
  for (const entry of [
    ...staticRoutes,
    ...budgetRoutes,
    ...occasionRoutes,
    ...productRoutes,
    ...blogRoutes,
  ]) {
    if (!deduped.has(entry.url)) {
      deduped.set(entry.url, entry);
    }
  }

  return Array.from(deduped.values());
}

export function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function renderSitemapXml(entries: MetadataRoute.Sitemap): string {
  const rows = entries.map((entry) => {
    const lastModIso =
      entry.lastModified instanceof Date
        ? entry.lastModified.toISOString()
        : entry.lastModified
          ? new Date(entry.lastModified).toISOString()
          : "";
    const parts = [`<loc>${escapeXml(entry.url)}</loc>`];
    if (lastModIso) parts.push(`<lastmod>${escapeXml(lastModIso)}</lastmod>`);
    if (entry.changeFrequency) parts.push(`<changefreq>${escapeXml(entry.changeFrequency)}</changefreq>`);
    if (entry.priority !== undefined) parts.push(`<priority>${entry.priority.toFixed(1)}</priority>`);
    return `  <url>\n    ${parts.join("\n    ")}\n  </url>`;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join("\n")}\n</urlset>\n`;
}
