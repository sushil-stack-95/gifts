import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { ensureCatalogSeeded } from "@/lib/catalog-sync";
import { GIFT_GUIDES, OCCASION_PAGES, getSiteUrl } from "@/lib/seo-data";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const lastModified = new Date("2026-12-28");

  await ensureCatalogSeeded();
  const activeProducts = await prisma.product.findMany({
    where: { active: true },
    select: { slug: true, updatedAt: true },
  });

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, lastModified, changeFrequency: "daily", priority: 1.0 },
    { url: `${siteUrl}/catalog`, lastModified, changeFrequency: "daily", priority: 0.9 },
    {
      url: `${siteUrl}/quality-and-printing`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${siteUrl}/bulk-corporate-gifts`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${siteUrl}/shipping-and-returns`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    { url: `${siteUrl}/blog`, lastModified, changeFrequency: "weekly", priority: 0.8 },
    { url: `${siteUrl}/deals`, lastModified, changeFrequency: "daily", priority: 0.85 },
    { url: `${siteUrl}/affiliates`, lastModified, changeFrequency: "monthly", priority: 0.7 },
    { url: `${siteUrl}/about`, lastModified, changeFrequency: "monthly", priority: 0.6 },
    { url: `${siteUrl}/contact`, lastModified, changeFrequency: "monthly", priority: 0.6 },
  ];

  const occasionRoutes: MetadataRoute.Sitemap = Object.values(OCCASION_PAGES).map((occ) => ({
    url: `${siteUrl}/occasions/${occ.slug}`,
    lastModified,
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

  return [...staticRoutes, ...occasionRoutes, ...productRoutes, ...blogRoutes];
}
