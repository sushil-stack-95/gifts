import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo-data";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/catalog",
          "/deals",
          "/gifts-under-299",
          "/gifts-under-499",
          "/gifts-under-999",
          "/affiliates",
          "/occasions/",
          "/gifts/",
          "/blog",
          "/blog/",
          "/quality-and-printing",
          "/bulk-corporate-gifts",
          "/shipping-and-returns",
          "/about",
          "/contact",
          "/opengraph-image",
          "/sitemap.xml",
          "/sitemap-gifts.xml",
          "/merchant-feed.xml",
        ],
        disallow: [
          "/api/",
          "/go/",
          "/cart",
          "/orders/",
          "/admin",
          "/admin/",
          "/track",
        ],
      },
    ],
    sitemap: [`${siteUrl}/sitemap.xml`, `${siteUrl}/sitemap-gifts.xml`],
    host: siteUrl,
  };
}
