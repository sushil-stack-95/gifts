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
          "/occasions/",
          "/gifts/",
          "/blog",
          "/blog/",
          "/quality-and-printing",
          "/bulk-corporate-gifts",
          "/shipping-and-returns",
          "/about",
          "/contact",
        ],
        disallow: ["/api/", "/cart", "/orders/", "/admin", "/admin/"],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
