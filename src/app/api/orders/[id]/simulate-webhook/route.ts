import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isMerchFactoryDryRun } from "@/lib/merchfactory/client";
import { signMfWebhookPayload } from "@/lib/merchfactory/webhook";
import { POST as handleWebhookPost } from "@/app/api/webhooks/merchfactory/route";

/**
 * Dry-run helper endpoint allowing prototype users to fire an authentic HMAC-signed
 * Merch Factory dispatch/delivery webhook into `/api/webhooks/merchfactory`.
 */
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isMerchFactoryDryRun()) {
    return NextResponse.json(
      { error: "Webhook simulation is disabled when live MF_DRY_RUN=false." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  const order = await prisma.order.findFirst({
    where: { OR: [{ id }, { orderRef: id }] },
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  const body = (await request.json().catch(() => ({}))) as { stage?: "shipped" | "delivered" };
  const stage = body.stage === "delivered" ? "delivered" : "shipped";
  const awb = order.awbNumber || `AWB${order.orderRef.replace(/\D/g, "").slice(-8) || "98765432"}`;

  const webhookPayload = JSON.stringify({
    id: `evt_sim_${order.orderRef}_${stage}_${Date.now()}`,
    event: stage === "shipped" ? "order.shipped" : "order.delivered",
    data: {
      order_id: order.mfOrderId || `mf_sim_${order.orderRef}`,
      order_ref: order.orderRef,
      status: stage.toUpperCase(),
      courier_name: order.courierName || "BlueDart Express",
      awb_number: awb,
      tracking_url: `https://track.merchfactory.in/awb/${awb}`,
    },
  });

  const secret = process.env.MF_WEBHOOK_SECRET || "";
  const signature = signMfWebhookPayload(webhookPayload, secret);

  const syntheticRequest = new NextRequest("http://localhost:3000/api/webhooks/merchfactory", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "MF-Signature": signature,
    },
    body: webhookPayload,
  });

  const webhookRes = await handleWebhookPost(syntheticRequest);
  const webhookJson = await webhookRes.json();

  const updatedOrder = await prisma.order.findUnique({
    where: { id: order.id },
    include: {
      items: true,
      notifications: { orderBy: { createdAt: "desc" } },
      returnRequests: { orderBy: { createdAt: "desc" } },
    },
  });

  return NextResponse.json({ webhook: webhookJson, order: updatedOrder });
}
