import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { cancelMfOrder } from "@/lib/merchfactory/client";
import { MerchFactoryError } from "@/lib/merchfactory/types";
import { dispatchCustomerNotifications } from "@/lib/notifications";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  const order = await prisma.order.findFirst({
    where: { OR: [{ id }, { orderRef: id }] },
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  if (["SHIPPED", "DELIVERED", "CANCELLED"].includes(order.status.toUpperCase())) {
    return NextResponse.json(
      { error: `Order in status ${order.status} can no longer be cancelled.` },
      { status: 409 }
    );
  }

  try {
    if (order.mfOrderId) {
      await cancelMfOrder(order.mfOrderId);
    }

    const updated = await prisma.order.update({
      where: { id: order.id },
      data: {
        status: "CANCELLED",
        paymentStatus: order.paymentStatus === "paid" ? "refund_required" : "cancelled",
        ...(order.commissionStatus !== "NONE" ? { commissionStatus: "CANCELLED" } : {}),
      },
      include: {
        items: true,
        notifications: { orderBy: { createdAt: "desc" } },
        returnRequests: { orderBy: { createdAt: "desc" } },
      },
    });

    await dispatchCustomerNotifications({
      orderId: updated.id,
      orderRef: updated.orderRef,
      customerName: updated.customerName,
      customerPhone: updated.customerPhone,
      customerEmail: updated.customerEmail,
      eventLabel: "Order Cancelled",
      message: `Your order ${updated.orderRef} was cancelled before dispatch.`,
    });

    return NextResponse.json({ order: updated });
  } catch (error) {
    if (error instanceof MerchFactoryError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status }
      );
    }
    return NextResponse.json({ error: "Failed to cancel order." }, { status: 500 });
  }
}
