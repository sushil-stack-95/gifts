import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { ensureCatalogSeeded } from "@/lib/catalog-sync";
import { isMerchFactoryDryRun } from "@/lib/merchfactory/client";
import { prisma } from "@/lib/prisma";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureCatalogSeeded();

  const [products, orders, returns, webhooks] = await Promise.all([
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
  ]);

  const totalRevenueInr = orders
    .filter((o) => o.status !== "CANCELLED")
    .reduce((sum, o) => sum + o.orderValueInr, 0);

  const attentionOrdersCount = orders.filter(
    (o) => o.status === "FULFILLMENT_FAILED" || o.status === "BULK_REVIEW_REQUIRED"
  ).length;

  const openReturnsCount = returns.filter((r) => r.status === "SUBMITTED" || r.status === "UNDER_REVIEW").length;

  return NextResponse.json({
    summary: {
      totalRevenueInr,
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
      siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "https://gifts.vibears.in",
    },
    products,
    orders,
    returns,
    webhooks,
  });
}
