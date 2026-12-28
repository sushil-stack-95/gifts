import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { submitOrderToMerchFactory } from "@/lib/order-service";
import { prisma } from "@/lib/prisma";

export async function POST() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const failedOrders = await prisma.order.findMany({
    where: { status: "FULFILLMENT_FAILED" },
    orderBy: { createdAt: "asc" },
    take: 25,
  });

  let succeeded = 0;
  let failed = 0;

  for (const order of failedOrders) {
    try {
      await prisma.order.update({
        where: { id: order.id },
        data: { retryCount: { increment: 1 } },
      });
      await submitOrderToMerchFactory(order.id);
      succeeded++;
    } catch {
      failed++;
    }
  }

  return NextResponse.json({
    attempted: failedOrders.length,
    succeeded,
    failed,
  });
}
