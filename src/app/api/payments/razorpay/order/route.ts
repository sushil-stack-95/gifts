import { NextRequest, NextResponse } from "next/server";
import { MerchFactoryError } from "@/lib/merchfactory/types";
import { buildAndCreateLocalOrder, OrderPayloadInput } from "@/lib/order-service";
import { createRazorpayOrder, getRazorpayPublicKey } from "@/lib/razorpay";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as OrderPayloadInput;

    const { order, isBulkReview } = await buildAndCreateLocalOrder(
      { ...body, paymentMethod: "prepaid" },
      { initialStatus: "PENDING_PAYMENT", paymentStatus: "pending" }
    );

    if (isBulkReview) {
      return NextResponse.json(
        {
          order,
          bulkReviewRequired: true,
          message: "Bulk orders over 25 pieces are routed for priority review without upfront charge.",
        },
        { status: 202 }
      );
    }

    const rzpOrder = await createRazorpayOrder({
      amountInr: order.orderValueInr,
      receipt: order.orderRef,
    });

    await prisma.order.update({
      where: { id: order.id },
      data: { paymentReference: rzpOrder.id },
    });

    return NextResponse.json({
      orderRef: order.orderRef,
      amountInr: order.orderValueInr,
      razorpayOrderId: rzpOrder.id,
      amountPaise: rzpOrder.amount,
      currency: rzpOrder.currency,
      keyId: getRazorpayPublicKey(),
      dryRun: rzpOrder.dryRun,
    });
  } catch (error) {
    if (error instanceof MerchFactoryError) {
      return NextResponse.json({ error: error.message, code: error.code }, { status: error.status });
    }
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to initialize payment" },
      { status: 500 }
    );
  }
}
