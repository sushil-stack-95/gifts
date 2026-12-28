import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { buildDealSlug, isSafeAffiliateUrl } from "@/lib/partner-deals";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const deals = await prisma.partnerDeal.findMany({
    orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({ deals });
}

export async function POST(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: {
    title?: string;
    subtitle?: string;
    merchant?: string;
    category?: string;
    affiliateUrl?: string;
    imageUrl?: string;
    offerPriceInr?: number;
    mrpInr?: number | null;
    badgeText?: string;
    featured?: boolean;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const title = (body.title || "").trim();
  const affiliateUrl = (body.affiliateUrl || "").trim();
  const offerPriceInr = Math.round(Number(body.offerPriceInr) || 0);
  const mrpRaw = body.mrpInr != null ? Math.round(Number(body.mrpInr) || 0) : null;
  const mrpInr = mrpRaw && mrpRaw > offerPriceInr ? mrpRaw : null;

  if (title.length < 3) {
    return NextResponse.json({ error: "Deal title must be at least 3 characters" }, { status: 400 });
  }

  if (!isSafeAffiliateUrl(affiliateUrl)) {
    return NextResponse.json(
      { error: "Paste a valid EarnKaro / affiliate URL starting with https:// or http://" },
      { status: 400 }
    );
  }

  if (offerPriceInr <= 0) {
    return NextResponse.json({ error: "Offer price (INR) must be greater than 0" }, { status: 400 });
  }

  const slug = buildDealSlug(title);
  const deal = await prisma.partnerDeal.create({
    data: {
      slug,
      title,
      subtitle: (body.subtitle || "").trim() || null,
      merchant: (body.merchant || "Flipkart").trim(),
      category: (body.category || "BIRTHDAY").trim().toUpperCase(),
      affiliateUrl,
      imageUrl: (body.imageUrl || "").trim() || null,
      offerPriceInr,
      mrpInr,
      badgeText: (body.badgeText || "").trim() || null,
      featured: body.featured ?? true,
      active: true,
    },
  });

  return NextResponse.json({ deal }, { status: 201 });
}
