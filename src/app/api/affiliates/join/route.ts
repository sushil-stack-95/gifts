import { NextRequest, NextResponse } from "next/server";
import { normalizeAffiliateCode } from "@/lib/affiliate";
import { prisma } from "@/lib/prisma";
import { getSiteUrl } from "@/lib/seo-data";

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as {
    name?: string;
    email?: string;
    phone?: string;
    code?: string;
    upiId?: string;
  };

  const name = (body.name || "").trim();
  const email = (body.email || "").trim().toLowerCase();
  const phone = (body.phone || "").replace(/\D/g, "").slice(-10);
  const code = normalizeAffiliateCode(body.code);
  const upiId = (body.upiId || "").trim();

  if (!name || !email.includes("@") || !/^\d{10}$/.test(phone) || code.length < 3) {
    return NextResponse.json(
      {
        error:
          "Name, valid email, 10-digit WhatsApp/phone, and a referral code (3+ letters/numbers) are required.",
      },
      { status: 400 }
    );
  }

  const existing = await prisma.affiliate.findUnique({ where: { code } });
  if (existing) {
    return NextResponse.json(
      { error: `Referral code "${code}" is already taken. Try adding numbers like ${code}26.` },
      { status: 409 }
    );
  }

  const affiliate = await prisma.affiliate.create({
    data: {
      name,
      email,
      phone,
      code,
      upiId: upiId || null,
      commissionPercent: 10,
      discountPercent: 5,
      active: true,
    },
  });

  const siteUrl = getSiteUrl();
  return NextResponse.json(
    {
      affiliate: {
        name: affiliate.name,
        code: affiliate.code,
        commissionPercent: affiliate.commissionPercent,
        discountPercent: affiliate.discountPercent,
        shareLink: `${siteUrl}/?ref=${affiliate.code}`,
      },
    },
    { status: 201 }
  );
}
