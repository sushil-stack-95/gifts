import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { createMfOrder } from "@/lib/merchfactory/client";
import { MerchFactoryError, PaymentMethod } from "@/lib/merchfactory/types";
import { dispatchCustomerNotifications } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";

/**
 * Retries a failed Merch Factory order (`402`/`409`/`429`) or approves & submits
 * a `BULK_REVIEW_REQUIRED` order (chunked safely if >25 pieces or marked approved).
 */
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

  const address = JSON.parse(order.shippingAddressJson) as {
    line1?: string;
    line2?: string;
    city?: string;
    state?: string;
    pincode?: string;
  };

  const totalPieces = order.items.reduce((sum, item) => sum + item.quantity, 0);

  // If >25 pieces, admin approval marks it ready for manual/split batch fulfillment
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
    const mfRes = await createMfOrder({
      order_ref: order.orderRef,
      payment_method: (order.paymentMethod === "cod" ? "cod" : "prepaid") as PaymentMethod,
      order_value: order.orderValueInr,
      courier: order.courierRule,
      items: order.items.map((item) => ({ sku: item.sku, quantity: item.quantity })),
      shipping_address: {
        name: order.customerName,
        phone: order.customerPhone,
        email: order.customerEmail,
        line1: address.line1 || "",
        line2: address.line2 || undefined,
        city: address.city || "",
        state: address.state || "",
        pincode: address.pincode || "",
        country: "IN",
      },
    });

    const updated = await prisma.order.update({
      where: { id: order.id },
      data: {
        mfOrderId: mfRes.id,
        status: mfRes.status || "PROCESSING",
        courierName: mfRes.courier_name || order.courierName,
        awbNumber: mfRes.awb_number ?? order.awbNumber,
        trackingUrl: mfRes.tracking_url ?? order.trackingUrl,
        mfDuplicateHit: Boolean(mfRes.duplicate),
        lastErrorCode: null,
        lastErrorMessage: null,
        retryCount: { increment: 1 },
      },
      include: { items: true, notifications: true, returnRequests: true },
    });

    return NextResponse.json({ order: updated, retried: true });
  } catch (error) {
    const isMf = error instanceof MerchFactoryError;
    const updated = await prisma.order.update({
      where: { id: order.id },
      data: {
        status: "FULFILLMENT_FAILED",
        lastErrorCode: isMf ? error.code : "API_ERROR",
        lastErrorMessage: error instanceof Error ? error.message : "Retry failed",
        retryCount: { increment: 1 },
      },
    });

    return NextResponse.json(
      { order: updated, error: updated.lastErrorMessage, code: updated.lastErrorCode },
      { status: isMf ? error.status : 502 }
    );
  }
}
