import { NextRequest, NextResponse } from "next/server";
import { normalizeAffiliateCode } from "@/lib/affiliate";
import { prisma } from "@/lib/prisma";
import { getSiteUrl } from "@/lib/seo-data";

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as {
    code?: string;
    email?: string;
  };

  const code = normalizeAffiliateCode(body.code);
  const email = (body.email || "").trim().toLowerCase();

  if (!code || !email.includes("@")) {
    return NextResponse.json(
      { error: "Enter both your Referral Code and registered Email." },
      { status: 400 }
    );
  }

  const affiliate = await prisma.affiliate.findFirst({
    where: { code, email },
    include: {
      orders: {
        select: {
          orderRef: true,
          status: true,
          orderValueInr: true,
          commissionInr: true,
          commissionStatus: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
        take: 30,
      },
      payouts: {
        orderBy: { createdAt: "desc" },
        take: 20,
      },
    },
  });

  if (!affiliate) {
    return NextResponse.json(
      { error: "No affiliate account matched that Code & Email." },
      { status: 404 }
    );
  }

  const validOrders = affiliate.orders.filter((o) => o.commissionStatus !== "CANCELLED");
  const pendingInr = validOrders
    .filter((o) => o.commissionStatus === "PENDING")
    .reduce((sum, o) => sum + o.commissionInr, 0);
  const approvedInr = validOrders
    .filter((o) => o.commissionStatus === "APPROVED")
    .reduce((sum, o) => sum + o.commissionInr, 0);
  const totalEarnedInr = validOrders.reduce((sum, o) => sum + o.commissionInr, 0);

  return NextResponse.json({
    affiliate: {
      name: affiliate.name,
      code: affiliate.code,
      active: affiliate.active,
      commissionPercent: affiliate.commissionPercent,
      discountPercent: affiliate.discountPercent,
      totalClicks: affiliate.totalClicks,
      totalOrders: validOrders.length,
      pendingInr,
      approvedInr,
      totalEarnedInr,
      totalPaidInr: affiliate.totalPaidInr,
      shareLink: `${getSiteUrl()}/?ref=${affiliate.code}`,
      orders: affiliate.orders,
      payouts: affiliate.payouts,
    },
  });
}
