import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isSafeAffiliateUrl } from "@/lib/partner-deals";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const deal = await prisma.partnerDeal.findUnique({
    where: { slug },
  });

  if (!deal || !deal.active || !isSafeAffiliateUrl(deal.affiliateUrl)) {
    return NextResponse.redirect(new URL("/deals", request.url), { status: 302 });
  }

  await prisma.partnerDeal
    .update({
      where: { id: deal.id },
      data: { clicks: { increment: 1 } },
    })
    .catch(() => null);

  return NextResponse.redirect(deal.affiliateUrl, {
    status: 307,
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate",
    },
  });
}
