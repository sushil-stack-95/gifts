import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyMfWebhookSignature } from "@/lib/merchfactory/webhook";
import { MfWebhookPayload } from "@/lib/merchfactory/types";
import { dispatchCustomerNotifications } from "@/lib/notifications";

function mapWebhookEventToOrderStatus(event: string, payloadStatus?: string): string | null {
  const normalized = (payloadStatus || event).toLowerCase();
  if (normalized.includes("shipped") || normalized.includes("dispatch")) return "SHIPPED";
  if (normalized.includes("deliver")) return "DELIVERED";
  if (normalized.includes("rto")) return "RTO";
  if (normalized.includes("cancel")) return "CANCELLED";
  if (normalized.includes("process") || normalized.includes("print") || normalized.includes("qc")) {
    return "PROCESSING";
  }
  return null;
}

export async function POST(request: NextRequest) {
  // MUST read raw unparsed body bytes before JSON.parse for HMAC-SHA256 verification
  const rawBody = await request.text();
  const signatureHeader = request.headers.get("mf-signature");
  const secret = process.env.MF_WEBHOOK_SECRET || "";

  const verification = verifyMfWebhookSignature({
    rawBody,
    signatureHeader,
    secret,
  });

  if (!verification.valid) {
    return NextResponse.json(
      { error: verification.reason || "Invalid webhook signature" },
      { status: 401 }
    );
  }

  let payload: MfWebhookPayload;
  try {
    payload = JSON.parse(rawBody) as MfWebhookPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON webhook payload" }, { status: 400 });
  }

  const eventKey =
    payload.id ||
    crypto.createHash("sha256").update(`${verification.timestamp}.${rawBody}`).digest("hex");

  const existing = await prisma.webhookEvent.findUnique({ where: { eventKey } });
  if (existing) {
    return NextResponse.json({ received: true, duplicate: true });
  }

  const eventType = payload.event || "unknown";
  const data = payload.data || {};

  // Handle stock alert webhooks from Merch Factory
  if (eventType.toLowerCase().includes("stock") && data.sku) {
    await prisma.productVariant.updateMany({
      where: { sku: data.sku },
      data: {
        inStock: data.in_stock ?? false,
        stockAlertAt: new Date(),
      },
    });

    await prisma.webhookEvent.create({
      data: {
        eventKey,
        eventType,
        payloadJson: rawBody,
        signatureValid: true,
      },
    });

    return NextResponse.json({ received: true, stockUpdated: data.sku });
  }

  const order = await prisma.order.findFirst({
    where: {
      OR: [
        ...(data.order_ref ? [{ orderRef: data.order_ref }] : []),
        ...(data.order_id ? [{ mfOrderId: data.order_id }] : []),
      ],
    },
  });

  await prisma.webhookEvent.create({
    data: {
      eventKey,
      eventType,
      orderId: order?.id ?? null,
      payloadJson: rawBody,
      signatureValid: true,
    },
  });

  if (order) {
    const nextStatus = mapWebhookEventToOrderStatus(eventType, data.status);
    const nextCommissionStatus =
      order.commissionStatus === "NONE"
        ? undefined
        : nextStatus === "DELIVERED" && order.commissionStatus === "PENDING"
          ? "APPROVED"
          : (nextStatus === "RTO" || nextStatus === "CANCELLED") &&
              order.commissionStatus !== "PAID"
            ? "CANCELLED"
            : undefined;

    const updated = await prisma.order.update({
      where: { id: order.id },
      data: {
        status: nextStatus ?? order.status,
        courierName: data.courier_name ?? order.courierName,
        awbNumber: data.awb_number ?? order.awbNumber,
        trackingUrl: data.tracking_url ?? order.trackingUrl,
        ...(nextCommissionStatus ? { commissionStatus: nextCommissionStatus } : {}),
      },
    });

    if (nextStatus === "SHIPPED") {
      await dispatchCustomerNotifications({
        orderId: updated.id,
        orderRef: updated.orderRef,
        customerName: updated.customerName,
        customerPhone: updated.customerPhone,
        customerEmail: updated.customerEmail,
        eventLabel: "Dispatched via Courier",
        message: `Great news! Your gift shipped via ${updated.courierName || "our courier partner"}. AWB: ${updated.awbNumber || "Assigned"}.`,
      });
    } else if (nextStatus === "DELIVERED") {
      await dispatchCustomerNotifications({
        orderId: updated.id,
        orderRef: updated.orderRef,
        customerName: updated.customerName,
        customerPhone: updated.customerPhone,
        customerEmail: updated.customerEmail,
        eventLabel: "Delivered",
        message: `Your custom gift order ${updated.orderRef} has been delivered!`,
      });
    } else if (nextStatus === "RTO") {
      await dispatchCustomerNotifications({
        orderId: updated.id,
        orderRef: updated.orderRef,
        customerName: updated.customerName,
        customerPhone: updated.customerPhone,
        customerEmail: updated.customerEmail,
        eventLabel: "Return to Origin (RTO)",
        message: `Your shipment ${updated.orderRef} was marked RTO (${data.reason || "delivery attempt failed"}). Contact support to reschedule.`,
      });
    }
  }

  return NextResponse.json({ received: true });
}
