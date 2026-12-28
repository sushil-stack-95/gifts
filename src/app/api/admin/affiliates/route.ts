import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { normalizeAffiliateCode } from "@/lib/affiliate";
import { prisma } from "@/lib/prisma";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const affiliates = await prisma.affiliate.findMany({
    include: {
      orders: {
        select: { commissionInr: true, commissionStatus: true },
      },
      payouts: { orderBy: { createdAt: "desc" }, take: 5 },
    },
    orderBy: { createdAt: "desc" },
  });

  const enriched = affiliates.map((a) => {
    const valid = a.orders.filter((o) => o.commissionStatus !== "CANCELLED");
    const pendingInr = valid
      .filter((o) => o.commissionStatus === "PENDING")
      .reduce((sum, o) => sum + o.commissionInr, 0);
    const approvedInr = valid
      .filter((o) => o.commissionStatus === "APPROVED")
      .reduce((sum, o) => sum + o.commissionInr, 0);
    const totalEarnedInr = valid.reduce((sum, o) => sum + o.commissionInr, 0);

    return {
      id: a.id,
      name: a.name,
      email: a.email,
      phone: a.phone,
      code: a.code,
      upiId: a.upiId,
      commissionPercent: a.commissionPercent,
      discountPercent: a.discountPercent,
      active: a.active,
      totalClicks: a.totalClicks,
      totalOrders: valid.length,
      pendingInr,
      approvedInr,
      totalEarnedInr,
      totalPaidInr: a.totalPaidInr,
      balanceDueInr: Math.max(0, totalEarnedInr - a.totalPaidInr),
      payouts: a.payouts,
    };
  });

  return NextResponse.json({ affiliates: enriched });
}

export async function POST(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    name?: string;
    email?: string;
    phone?: string;
    code?: string;
    upiId?: string;
    commissionPercent?: number;
    discountPercent?: number;
  };

  const name = (body.name || "").trim();
  const email = (body.email || "").trim().toLowerCase();
  const phone = (body.phone || "").trim();
  const code = normalizeAffiliateCode(body.code);

  if (!name || !email.includes("@") || code.length < 3) {
    return NextResponse.json(
      { error: "Name, valid email, and referral code (3+ chars) are required." },
      { status: 400 }
    );
  }

  if (await prisma.affiliate.findUnique({ where: { code } })) {
    return NextResponse.json({ error: `Code ${code} already exists.` }, { status: 409 });
  }

  const affiliate = await prisma.affiliate.create({
    data: {
      name,
      email,
      phone: phone || "0000000000",
      code,
      upiId: body.upiId?.trim() || null,
      commissionPercent: Math.max(0, Math.min(50, Number(body.commissionPercent ?? 10))),
      discountPercent: Math.max(0, Math.min(50, Number(body.discountPercent ?? 5))),
      active: true,
    },
  });

  return NextResponse.json({ affiliate }, { status: 201 });
}
