import { NextRequest, NextResponse } from "next/server";
import { normalizeAffiliateCode } from "@/lib/affiliate";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as { code?: string };
  const code = normalizeAffiliateCode(body.code);
  if (!code) {
    return NextResponse.json({ tracked: false });
  }

  const existing = await prisma.affiliate.findFirst({
    where: { code, active: true },
    select: { id: true, code: true, discountPercent: true },
  });

  if (!existing) {
    return NextResponse.json({ tracked: false });
  }

  await prisma.affiliate.update({
    where: { id: existing.id },
    data: { totalClicks: { increment: 1 } },
  });

  return NextResponse.json({
    tracked: true,
    code: existing.code,
    discountPercent: existing.discountPercent,
  });
}
