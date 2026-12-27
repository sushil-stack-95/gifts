import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getMfOrder, isMerchFactoryDryRun } from "@/lib/merchfactory/client";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const order = await prisma.order.findFirst({
    where: { OR: [{ id }, { orderRef: id }] },
    include: {
      items: true,
      notifications: { orderBy: { createdAt: "desc" } },
      returnRequests: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  if (order.mfOrderId && !isMerchFactoryDryRun()) {
    try {
      const live = await getMfOrder(order.mfOrderId);
      const updated = await prisma.order.update({
        where: { id: order.id },
        data: {
          status: live.status || order.status,
          awbNumber: live.awb_number ?? order.awbNumber,
          trackingUrl: live.tracking_url ?? order.trackingUrl,
          courierName: live.courier_name ?? order.courierName,
        },
        include: {
          items: true,
          notifications: { orderBy: { createdAt: "desc" } },
          returnRequests: { orderBy: { createdAt: "desc" } },
        },
      });
      return NextResponse.json({ order: updated });
    } catch {
      // Return cached local order if upstream poll fails transiently
    }
  }

  return NextResponse.json({ order });
}
