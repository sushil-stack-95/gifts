import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensurePartnerDealsSeeded } from "@/lib/partner-deals-seed";

export async function GET(request: NextRequest) {
  await connection();
  await ensurePartnerDealsSeeded();

  const merchant = (request.nextUrl.searchParams.get("merchant") || "").trim();
  const category = (request.nextUrl.searchParams.get("category") || "").trim().toUpperCase();

  const deals = await prisma.partnerDeal.findMany({
    where: {
      active: true,
      ...(merchant && merchant !== "ALL" ? { merchant } : {}),
      ...(category && category !== "ALL" ? { category } : {}),
    },
    select: {
      id: true,
      slug: true,
      title: true,
      subtitle: true,
      merchant: true,
      category: true,
      imageUrl: true,
      offerPriceInr: true,
      mrpInr: true,
      badgeText: true,
      clicks: true,
      featured: true,
    },
    orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({ deals });
}
