import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as { phone?: string; code?: string };
  const phone = (body.phone || "").replace(/\D/g, "").slice(-10);
  const code = (body.code || "").trim();

  if (!/^\d{10}$/.test(phone) || !/^\d{4}$/.test(code)) {
    return NextResponse.json(
      { error: "Enter a valid 10-digit phone and 4-digit OTP code." },
      { status: 400 }
    );
  }

  const record = await prisma.otpVerification.findFirst({
    where: { phone },
    orderBy: { createdAt: "desc" },
  });

  if (!record || record.expiresAt < new Date()) {
    return NextResponse.json(
      { error: "OTP expired or not requested. Please resend code." },
      { status: 400 }
    );
  }

  if (record.attempts >= 5) {
    return NextResponse.json(
      { error: "Too many failed OTP attempts. Please request a new code." },
      { status: 429 }
    );
  }

  if (record.code !== code) {
    await prisma.otpVerification.update({
      where: { id: record.id },
      data: { attempts: { increment: 1 } },
    });
    return NextResponse.json({ error: "Incorrect OTP code." }, { status: 400 });
  }

  await prisma.otpVerification.update({
    where: { id: record.id },
    data: { verified: true },
  });

  return NextResponse.json({ verified: true, phone });
}
