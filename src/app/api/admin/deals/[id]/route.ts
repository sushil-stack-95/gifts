import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { isSafeAffiliateUrl } from "@/lib/partner-deals";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.partnerDeal.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Partner deal not found" }, { status: 404 });
  }

  let body: {
    title?: string;
    subtitle?: string | null;
    merchant?: string;
    category?: string;
    affiliateUrl?: string;
    imageUrl?: string | null;
    offerPriceInr?: number;
    mrpInr?: number | null;
    badgeText?: string | null;
    featured?: boolean;
    active?: boolean;
    addProfitInr?: number;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  if (body.affiliateUrl !== undefined && !isSafeAffiliateUrl(body.affiliateUrl)) {
    return NextResponse.json(
      { error: "Affiliate URL must start with https:// or http://" },
      { status: 400 }
    );
  }

  const addProfitInr = Math.round(Number(body.addProfitInr) || 0);
  const nextOfferPrice =
    body.offerPriceInr !== undefined
      ? Math.max(1, Math.round(Number(body.offerPriceInr) || existing.offerPriceInr))
      : existing.offerPriceInr;

  const updated = await prisma.partnerDeal.update({
    where: { id },
    data: {
      ...(body.title !== undefined ? { title: body.title.trim() } : {}),
      ...(body.subtitle !== undefined ? { subtitle: body.subtitle?.trim() || null } : {}),
      ...(body.merchant !== undefined ? { merchant: body.merchant.trim() } : {}),
      ...(body.category !== undefined ? { category: body.category.trim().toUpperCase() } : {}),
      ...(body.affiliateUrl !== undefined ? { affiliateUrl: body.affiliateUrl.trim() } : {}),
      ...(body.imageUrl !== undefined ? { imageUrl: body.imageUrl?.trim() || null } : {}),
      ...(body.offerPriceInr !== undefined ? { offerPriceInr: nextOfferPrice } : {}),
      ...(body.mrpInr !== undefined
        ? {
            mrpInr:
              body.mrpInr && Number(body.mrpInr) > nextOfferPrice
                ? Math.round(Number(body.mrpInr))
                : null,
          }
        : {}),
      ...(body.badgeText !== undefined ? { badgeText: body.badgeText?.trim() || null } : {}),
      ...(body.featured !== undefined ? { featured: Boolean(body.featured) } : {}),
      ...(body.active !== undefined ? { active: Boolean(body.active) } : {}),
      ...(addProfitInr > 0
        ? { reportedProfitInr: { increment: addProfitInr } }
        : {}),
    },
  });

  return NextResponse.json({ deal: updated });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  await prisma.partnerDeal.delete({ where: { id } }).catch(() => null);
  return NextResponse.json({ deleted: true });
}
