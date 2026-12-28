import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { MerchFactoryError } from "@/lib/merchfactory/types";
import { QikinkError } from "@/lib/qikink/types";
import { dispatchCustomerNotifications } from "@/lib/notifications";
import { submitOrderToMerchFactory } from "@/lib/order-service";
import { prisma } from "@/lib/prisma";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const order = await prisma.order.findFirst({
    where: { OR: [{ id }, { orderRef: id }] },
    include: { items: true },
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  const totalPieces = order.items.reduce((sum, item) => sum + item.quantity, 0);

  if (totalPieces > 25) {
    const approved = await prisma.order.update({
      where: { id: order.id },
      data: {
        status: "PROCESSING",
        paymentStatus: order.paymentMethod === "prepaid" ? "paid" : "cod_pending",
        isBulkReview: false,
        lastErrorCode: null,
        lastErrorMessage: null,
      },
      include: { items: true, notifications: true, returnRequests: true },
    });

    await dispatchCustomerNotifications({
      orderId: approved.id,
      orderRef: approved.orderRef,
      customerName: approved.customerName,
      customerPhone: approved.customerPhone,
      customerEmail: approved.customerEmail,
      eventLabel: "Bulk Corporate Order Approved",
      message: `Your bulk order (${totalPieces} pieces) has been approved by our production team and moved to printing.`,
    });

    return NextResponse.json({ order: approved, bulkApproved: true });
  }

  try {
    await prisma.order.update({
      where: { id: order.id },
      data: { retryCount: { increment: 1 } },
    });
    const { order: updated } = await submitOrderToMerchFactory(order.id);
    return NextResponse.json({ order: updated, retried: true });
  } catch (error) {
    const isMf = error instanceof MerchFactoryError;
    const isQk = error instanceof QikinkError;
    const failed = await prisma.order.findUnique({ where: { id: order.id } });
    return NextResponse.json(
      { order: failed, error: failed?.lastErrorMessage || "Retry failed", code: failed?.lastErrorCode },
      { status: isMf ? error.status : isQk ? error.status : 502 }
    );
  }
}
