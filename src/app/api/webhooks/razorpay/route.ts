import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyRazorpayWebhookSignature } from "@/lib/razorpay";
import { submitOrderToMerchFactory } from "@/lib/order-service";

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature");

  if (!verifyRazorpayWebhookSignature({ rawBody, signatureHeader: signature })) {
    return NextResponse.json({ error: "Invalid Razorpay webhook signature" }, { status: 401 });
  }

  const payload = JSON.parse(rawBody) as {
    event?: string;
    payload?: {
      payment?: {
        entity?: {
          id?: string;
          order_id?: string;
          status?: string;
        };
      };
    };
  };

  const event = payload.event || "";
  const payment = payload.payload?.payment?.entity;
  if (!payment?.order_id) {
    return NextResponse.json({ received: true });
  }

  const order = await prisma.order.findFirst({
    where: { paymentReference: { startsWith: payment.order_id } },
  });

  if (!order) {
    return NextResponse.json({ received: true, unmatched: true });
  }

  if (event === "payment.captured" && order.paymentStatus !== "paid") {
    await prisma.order.update({
      where: { id: order.id },
      data: {
        status: "PAID",
        paymentStatus: "paid",
        paymentReference: `${payment.order_id}:${payment.id || "captured"}`,
      },
    });
    if (!order.mfOrderId && !order.isBulkReview) {
      try {
        await submitOrderToMerchFactory(order.id);
      } catch {
        // Error already persisted + AdminAlert raised in submitOrderToMerchFactory
      }
    }
  } else if (event === "payment.failed" && order.paymentStatus === "pending") {
    await prisma.order.update({
      where: { id: order.id },
      data: {
        paymentStatus: "failed",
        lastErrorCode: "PAYMENT_FAILED",
        lastErrorMessage: "Razorpay payment failed or was declined.",
      },
    });
  }

  return NextResponse.json({ received: true });
}
