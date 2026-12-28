import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isRazorpayDryRun, verifyRazorpayPaymentSignature } from "@/lib/razorpay";
import { submitOrderToMerchFactory } from "@/lib/order-service";
import { MerchFactoryError } from "@/lib/merchfactory/types";

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as {
    orderRef?: string;
    razorpay_order_id?: string;
    razorpay_payment_id?: string;
    razorpay_signature?: string;
  };

  const orderRef = (body.orderRef || "").trim();
  if (!orderRef) {
    return NextResponse.json({ error: "Missing orderRef" }, { status: 400 });
  }

  const order = await prisma.order.findUnique({ where: { orderRef } });
  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const rzpOrderId = body.razorpay_order_id || order.paymentReference || "";
  const rzpPaymentId =
    body.razorpay_payment_id ||
    (isRazorpayDryRun() ? `pay_sim_${crypto.randomBytes(4).toString("hex")}` : "");

  if (!isRazorpayDryRun()) {
    const valid = verifyRazorpayPaymentSignature({
      razorpayOrderId: rzpOrderId,
      razorpayPaymentId: rzpPaymentId,
      razorpaySignature: body.razorpay_signature || "",
    });
    if (!valid) {
      return NextResponse.json({ error: "Invalid Razorpay payment signature." }, { status: 401 });
    }
  }

  await prisma.order.update({
    where: { id: order.id },
    data: {
      status: "PAID",
      paymentStatus: "paid",
      paymentReference: `${rzpOrderId}:${rzpPaymentId}`,
    },
  });

  try {
    const { order: submitted, dryRun } = await submitOrderToMerchFactory(order.id);
    return NextResponse.json({ order: submitted, verified: true, dryRun });
  } catch (mfError) {
    const isMf = mfError instanceof MerchFactoryError;
    const failed = await prisma.order.findUnique({
      where: { id: order.id },
      include: { items: true },
    });
    return NextResponse.json(
      {
        order: failed,
        verified: true,
        error: mfError instanceof Error ? mfError.message : "Fulfillment submission failed",
        code: isMf ? mfError.code : "API_ERROR",
      },
      { status: isMf ? mfError.status : 502 }
    );
  }
}
