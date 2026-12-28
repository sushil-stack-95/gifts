import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { dispatchCustomerNotifications } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";

const ALLOWED_RETURN_STATUSES = new Set([
  "SUBMITTED",
  "UNDER_REVIEW",
  "REPLACEMENT_APPROVED",
  "REFUNDED",
]);

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = (await request.json().catch(() => ({}))) as { status?: string };
  const nextStatus = (body.status || "").toUpperCase();

  if (!ALLOWED_RETURN_STATUSES.has(nextStatus)) {
    return NextResponse.json({ error: "Invalid return claim status." }, { status: 400 });
  }

  const existing = await prisma.returnRequest.findUnique({
    where: { id },
    include: { order: true },
  });

  if (!existing) {
    return NextResponse.json({ error: "Return request not found." }, { status: 404 });
  }

  const updated = await prisma.returnRequest.update({
    where: { id },
    data: { status: nextStatus },
  });

  await dispatchCustomerNotifications({
    orderId: existing.order.id,
    orderRef: existing.order.orderRef,
    customerName: existing.order.customerName,
    customerPhone: existing.order.customerPhone,
    customerEmail: existing.order.customerEmail,
    eventLabel: `Damage Claim: ${nextStatus.replace(/_/g, " ")}`,
    message: `Your return/replacement claim for order ${existing.order.orderRef} is now marked ${nextStatus.replace(/_/g, " ")}.`,
  });

  return NextResponse.json({ returnRequest: updated });
}
