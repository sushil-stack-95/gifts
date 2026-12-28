import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import {
  buildDealSlug,
  isSafeAffiliateUrl,
  parseEarnKaroMetadata,
} from "@/lib/partner-deals";

export async function POST(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { urlsText?: string; urls?: string[] };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const rawCandidates = [
    ...(Array.isArray(body.urls) ? body.urls : []),
    ...((body.urlsText || "").match(/https?:\/\/[^\s"'<>]+/gi) || []),
  ];

  const uniqueUrls = Array.from(
    new Set(
      rawCandidates
        .map((u) => u.trim())
        .filter((u) => isSafeAffiliateUrl(u))
    )
  ).slice(0, 50);

  if (uniqueUrls.length === 0) {
    return NextResponse.json(
      { error: "Paste at least one valid https:// EarnKaro / affiliate URL" },
      { status: 400 }
    );
  }

  const existingDeals = await prisma.partnerDeal.findMany({
    where: { affiliateUrl: { in: uniqueUrls } },
    select: { affiliateUrl: true },
  });
  const existingSet = new Set(existingDeals.map((d) => d.affiliateUrl));

  const added = [];
  const skippedDuplicates: string[] = [];
  const failed: Array<{ url: string; reason: string }> = [];

  for (const affiliateUrl of uniqueUrls) {
    if (existingSet.has(affiliateUrl)) {
      skippedDuplicates.push(affiliateUrl);
      continue;
    }

    try {
      const res = await fetch(affiliateUrl, {
        redirect: "follow",
        signal: AbortSignal.timeout(7000),
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        },
      });
      const html = await res.text();
      const parsed = parseEarnKaroMetadata(html, affiliateUrl);

      const created = await prisma.partnerDeal.create({
        data: {
          slug: buildDealSlug(parsed.title),
          title: parsed.title,
          subtitle: parsed.subtitle,
          merchant: parsed.merchant,
          category: parsed.category,
          affiliateUrl,
          imageUrl: parsed.imageUrl,
          offerPriceInr: parsed.offerPriceInr,
          mrpInr: parsed.mrpInr,
          badgeText: parsed.badgeText,
          featured: true,
          active: true,
        },
      });
      added.push(created);
      existingSet.add(affiliateUrl);
    } catch (err) {
      failed.push({
        url: affiliateUrl,
        reason: err instanceof Error ? err.message : "Failed to inspect URL",
      });
    }
  }

  return NextResponse.json({
    addedCount: added.length,
    skippedDuplicatesCount: skippedDuplicates.length,
    failed,
    added,
  });
}
