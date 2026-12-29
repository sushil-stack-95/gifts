import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { ensureCatalogSeeded } from "@/lib/catalog-sync";
import { ensurePartnerDealsSeeded } from "@/lib/partner-deals-seed";
import { isMerchFactoryDryRun } from "@/lib/merchfactory/client";
import { getQikinkEnvLabel, isQikinkDryRun } from "@/lib/qikink/client";
import { prisma } from "@/lib/prisma";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await Promise.all([ensureCatalogSeeded(), ensurePartnerDealsSeeded()]);

  const [products, orders, returns, webhooks, alerts, affiliates, partnerDeals, leads] = await Promise.all([
    prisma.product.findMany({
      include: { variants: { orderBy: { priceInr: "asc" } } },
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
    }),
    prisma.order.findMany({
      include: {
        items: true,
        notifications: { orderBy: { createdAt: "desc" } },
        returnRequests: { orderBy: { createdAt: "desc" } },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.returnRequest.findMany({
      include: {
        order: {
          select: {
            orderRef: true,
            customerName: true,
            customerPhone: true,
            customerEmail: true,
            status: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.webhookEvent.findMany({
      orderBy: { processedAt: "desc" },
      take: 40,
    }),
    prisma.adminAlert.findMany({
      where: { resolved: false },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.affiliate.findMany({
      include: {
        orders: { select: { commissionInr: true, commissionStatus: true } },
        payouts: { orderBy: { createdAt: "desc" }, take: 5 },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.partnerDeal.findMany({
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
    }),
    prisma.subscriberLead.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
  ]);

  const activeOrders = orders.filter((o) => o.status !== "CANCELLED");
  const totalRevenueInr = activeOrders.reduce((sum, o) => sum + o.orderValueInr, 0);
  const totalMarginInr = activeOrders.reduce((sum, o) => sum + o.netMarginInr, 0);

  const attentionOrdersCount = orders.filter(
    (o) => o.status === "FULFILLMENT_FAILED" || o.status === "BULK_REVIEW_REQUIRED"
  ).length;

  const openReturnsCount = returns.filter((r) => r.status === "SUBMITTED" || r.status === "UNDER_REVIEW").length;

  const enrichedAffiliates = affiliates.map((a) => {
    const valid = a.orders.filter((o) => o.commissionStatus !== "CANCELLED");
    const pendingInr = valid
      .filter((o) => o.commissionStatus === "PENDING")
      .reduce((sum, o) => sum + o.commissionInr, 0);
    const approvedInr = valid
      .filter((o) => o.commissionStatus === "APPROVED")
      .reduce((sum, o) => sum + o.commissionInr, 0);
    const totalEarnedInr = valid.reduce((sum, o) => sum + o.commissionInr, 0);

    return {
      id: a.id,
      name: a.name,
      email: a.email,
      phone: a.phone,
      code: a.code,
      upiId: a.upiId,
      commissionPercent: a.commissionPercent,
      discountPercent: a.discountPercent,
      active: a.active,
      totalClicks: a.totalClicks,
      totalOrders: valid.length,
      pendingInr,
      approvedInr,
      totalEarnedInr,
      totalPaidInr: a.totalPaidInr,
      balanceDueInr: Math.max(0, totalEarnedInr - a.totalPaidInr),
      payouts: a.payouts,
    };
  });

  return NextResponse.json({
    summary: {
      totalRevenueInr,
      totalMarginInr,
      totalOrders: orders.length,
      attentionOrdersCount,
      openReturnsCount,
      activeProductsCount: products.filter((p) => p.active).length,
      totalSkusCount: products.reduce((sum, p) => sum + p.variants.length, 0),
    },
    configStatus: {
      dryRun: isMerchFactoryDryRun(),
      mfApiKeySet: Boolean((process.env.MF_API_KEY || "").trim() && !process.env.MF_API_KEY?.includes("replace_with")),
      webhookSecretSet: Boolean((process.env.MF_WEBHOOK_SECRET || "").trim()),
      razorpaySet: Boolean((process.env.RAZORPAY_KEY_ID || "").trim() && (process.env.RAZORPAY_KEY_SECRET || "").trim()),
      qikinkSet: Boolean((process.env.QIKINK_CLIENT_ID || "").trim() && (process.env.QIKINK_CLIENT_SECRET || "").trim()),
      qikinkDryRun: isQikinkDryRun(),
      qikinkEnv: getQikinkEnvLabel(),
      siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "https://gifts.vibears.in",
    },
    alerts,
    affiliates: enrichedAffiliates,
    partnerDeals,
    leads,
    products,
    orders,
    returns,
    webhooks,
  });
}
