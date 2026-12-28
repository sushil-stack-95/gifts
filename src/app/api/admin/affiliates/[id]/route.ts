import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.affiliate.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Affiliate not found." }, { status: 404 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    active?: boolean;
    commissionPercent?: number;
    discountPercent?: number;
    payoutAmountInr?: number;
    referenceNote?: string;
  };

  if (typeof body.payoutAmountInr === "number" && body.payoutAmountInr > 0) {
    const amount = Math.round(body.payoutAmountInr);
    await prisma.affiliatePayout.create({
      data: {
        affiliateId: existing.id,
        amountInr: amount,
        referenceNote: (body.referenceNote || "UPI / Bank Transfer").trim(),
      },
    });
    await prisma.affiliate.update({
      where: { id: existing.id },
      data: { totalPaidInr: { increment: amount } },
    });
    await prisma.order.updateMany({
      where: { affiliateId: existing.id, commissionStatus: "APPROVED" },
      data: { commissionStatus: "PAID" },
    });
  }

  const updated = await prisma.affiliate.update({
    where: { id: existing.id },
    data: {
      ...(typeof body.active === "boolean" ? { active: body.active } : {}),
      ...(typeof body.commissionPercent === "number"
        ? { commissionPercent: Math.max(0, Math.min(50, Math.round(body.commissionPercent))) }
        : {}),
      ...(typeof body.discountPercent === "number"
        ? { discountPercent: Math.max(0, Math.min(50, Math.round(body.discountPercent))) }
        : {}),
    },
  });

  return NextResponse.json({ affiliate: updated });
}
