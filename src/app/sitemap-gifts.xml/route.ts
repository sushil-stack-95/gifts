import { NextResponse } from "next/server";
import { buildSitemapEntries, renderSitemapXml } from "@/lib/sitemap-builder";

export async function GET() {
  const entries = await buildSitemapEntries();
  const xml = renderSitemapXml(entries);
  const byteLength = Buffer.byteLength(xml, "utf8");

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Content-Length": String(byteLength),
      "Cache-Control": "public, max-age=300, s-maxage=300",
      "X-Robots-Tag": "all",
    },
  });
}
