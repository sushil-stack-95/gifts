import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as { phone?: string };
  const phone = (body.phone || "").replace(/\D/g, "").slice(-10);

  if (!/^\d{10}$/.test(phone)) {
    return NextResponse.json(
      { error: "Enter a valid 10-digit Indian mobile number." },
      { status: 400 }
    );
  }

  const code = String(crypto.randomInt(1000, 9999));
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

  await prisma.otpVerification.create({
    data: { phone, code, expiresAt },
  });

  // If WhatsApp API is configured, send live OTP; otherwise expose preview OTP for prototype/dry-run
  const waUrl = (process.env.WHATSAPP_API_URL || "").trim();
  const waToken = (process.env.WHATSAPP_API_TOKEN || "").trim();
  let deliveredLive = false;

  if (waUrl && waToken) {
    try {
      const res = await fetch(waUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${waToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: phone,
          type: "text",
          text: { body: `Your Vibears Gifts COD verification code is ${code}. Valid for 5 minutes.` },
        }),
      });
      deliveredLive = res.ok;
    } catch {
      deliveredLive = false;
    }
  }

  return NextResponse.json({
    sent: true,
    phone,
    expiresInSeconds: 300,
    ...(deliveredLive ? {} : { dryRunOtp: code }),
  });
}
