import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { dispatchCustomerNotifications } from "@/lib/notifications";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const order = await prisma.order.findFirst({
    where: { OR: [{ id }, { orderRef: id }] },
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  const body = (await request.json()) as {
    reason?: string;
    notes?: string;
    damagePhotoUrls?: string[];
  };

  const reason = (body.reason || "").trim();
  const notes = (body.notes || "").trim();
  const damagePhotoUrls = Array.isArray(body.damagePhotoUrls)
    ? body.damagePhotoUrls.filter((u) => typeof u === "string" && u.startsWith("/uploads/"))
    : [];

  if (!reason || damagePhotoUrls.length === 0) {
    return NextResponse.json(
      { error: "Please select a reason and upload at least one damage photo." },
      { status: 400 }
    );
  }

  const returnRequest = await prisma.returnRequest.create({
    data: {
      orderId: order.id,
      reason,
      notes,
      damagePhotoUrlsJson: JSON.stringify(damagePhotoUrls),
      status: "SUBMITTED",
    },
  });

  await dispatchCustomerNotifications({
    orderId: order.id,
    orderRef: order.orderRef,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    customerEmail: order.customerEmail,
    eventLabel: "Return / Replacement Claim Logged",
    message: `We received your damage claim (${reason}) with ${damagePhotoUrls.length} photo(s). Our QC team will review within 24 hours.`,
  });

  return NextResponse.json({ returnRequest }, { status: 201 });
}
