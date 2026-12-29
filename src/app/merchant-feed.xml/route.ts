import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureCatalogSeeded } from "@/lib/catalog-sync";
import { getSiteUrl } from "@/lib/seo-data";
import { escapeXml } from "@/lib/sitemap-builder";

export async function GET() {
  const siteUrl = getSiteUrl();
  await ensureCatalogSeeded();

  const products = await prisma.product.findMany({
    where: { active: true },
    include: { variants: { orderBy: { priceInr: "asc" } } },
    orderBy: [{ featured: "desc" }, { updatedAt: "desc" }],
  });

  const itemsXml = products
    .map((product) => {
      const firstVariant = product.variants[0];
      const priceInr = firstVariant ? firstVariant.priceInr : product.basePriceInr;
      const inStock = product.variants.some((v) => v.inStock);
      const sku = firstVariant?.sku || product.slug;
      const link = `${siteUrl}/gifts/${product.slug}`;
      const imageLink = `${siteUrl}/opengraph-image`;

      return `    <item>
      <g:id>${escapeXml(sku)}</g:id>
      <g:title>${escapeXml(product.name)}</g:title>
      <g:description>${escapeXml(product.description)}</g:description>
      <g:link>${escapeXml(link)}</g:link>
      <g:image_link>${escapeXml(imageLink)}</g:image_link>
      <g:condition>new</g:condition>
      <g:availability>${inStock ? "in_stock" : "out_of_stock"}</g:availability>
      <g:price>${priceInr}.00 INR</g:price>
      <g:brand>Vibears Gifts</g:brand>
      <g:google_product_category>Arts &amp; Entertainment &gt; Hobbies &amp; Creative Arts</g:google_product_category>
      <g:custom_label_0>${escapeXml(product.category)}</g:custom_label_0>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">
  <channel>
    <title>Vibears Gifts — Custom Personalized Gifts India</title>
    <link>${escapeXml(siteUrl)}</link>
    <description>Automated Google Merchant Center catalog feed for custom 300 DPI mugs, 100% cotton apparel, and laser-engraved gifts.</description>
${itemsXml}
  </channel>
</rss>
`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Content-Length": String(Buffer.byteLength(xml, "utf8")),
      "Cache-Control": "public, max-age=300, s-maxage=300",
    },
  });
}
