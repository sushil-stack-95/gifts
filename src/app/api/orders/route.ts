import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { MerchFactoryError } from "@/lib/merchfactory/types";
import {
  buildAndCreateLocalOrder,
  OrderPayloadInput,
  submitOrderToMerchFactory,
} from "@/lib/order-service";

export async function GET(request: NextRequest) {
  const ref = (request.nextUrl.searchParams.get("ref") || "").trim();
  if (!ref) {
    return NextResponse.json({ error: "Missing order reference (?ref=...)." }, { status: 400 });
  }

  const order = await prisma.order.findUnique({
    where: { orderRef: ref },
    include: {
      items: true,
      notifications: { orderBy: { createdAt: "desc" } },
      returnRequests: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  return NextResponse.json({ order });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as OrderPayloadInput & { otpVerifiedToken?: string };
    const paymentMethod = body.paymentMethod === "cod" ? "cod" : "prepaid";

    // For COD orders, check recent verified OTP on phone if phone OTP was used
    if (paymentMethod === "cod" && body.customerPhone) {
      const normalizedPhone = body.customerPhone.replace(/\D/g, "").slice(-10);
      const verifiedOtp = await prisma.otpVerification.findFirst({
        where: {
          phone: normalizedPhone,
          verified: true,
          expiresAt: { gt: new Date(Date.now() - 15 * 60 * 1000) },
        },
        orderBy: { createdAt: "desc" },
      });
      if (!verifiedOtp) {
        return NextResponse.json(
          { error: "Please verify your 4-digit COD phone OTP before placing a Cash on Delivery order." },
          { status: 400 }
        );
      }
    }

    const { order, isBulkReview } = await buildAndCreateLocalOrder(body, {
      initialStatus: paymentMethod === "prepaid" ? "PAID" : "FULFILLMENT_QUEUED",
      paymentStatus: paymentMethod === "prepaid" ? "paid" : "cod_pending",
      paymentReference:
        paymentMethod === "prepaid"
          ? `PAY-${crypto.randomBytes(4).toString("hex").toUpperCase()}`
          : null,
    });

    if (isBulkReview) {
      return NextResponse.json(
        {
          order,
          bulkReviewRequired: true,
          message: "Bulk orders over 25 pieces are routed for priority review.",
        },
        { status: 202 }
      );
    }

    try {
      const { order: submitted, dryRun } = await submitOrderToMerchFactory(order.id);
      return NextResponse.json({ order: submitted, dryRun }, { status: 201 });
    } catch (mfError) {
      const isMf = mfError instanceof MerchFactoryError;
      const failed = await prisma.order.findUnique({
        where: { id: order.id },
        include: { items: true },
      });
      return NextResponse.json(
        {
          order: failed,
          error: mfError instanceof Error ? mfError.message : "Fulfillment submission failed",
          code: isMf ? mfError.code : "API_ERROR",
          retryAfterSeconds: isMf ? mfError.retryAfterSeconds : undefined,
        },
        { status: isMf ? mfError.status : 502 }
      );
    }
  } catch (error) {
    if (error instanceof MerchFactoryError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Order creation failed" },
      { status: 500 }
    );
  }
}
