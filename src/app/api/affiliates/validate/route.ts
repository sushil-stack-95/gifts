import { connection, NextRequest, NextResponse } from "next/server";
import { normalizeAffiliateCode } from "@/lib/affiliate";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  await connection();
  const code = normalizeAffiliateCode(request.nextUrl.searchParams.get("code"));
  if (!code) {
    return NextResponse.json({ valid: false, error: "Enter a referral or promo code." }, { status: 400 });
  }

  const affiliate = await prisma.affiliate.findFirst({
    where: { code, active: true },
    select: { code: true, name: true, discountPercent: true },
  });

  if (!affiliate) {
    return NextResponse.json(
      { valid: false, error: `Code "${code}" is invalid or inactive.` },
      { status: 404 }
    );
  }

  return NextResponse.json({
    valid: true,
    code: affiliate.code,
    partnerName: affiliate.name,
    discountPercent: affiliate.discountPercent,
  });
}
