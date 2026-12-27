import { NextRequest, NextResponse } from "next/server";
import { getMfCourierQuotes } from "@/lib/merchfactory/client";
import { MerchFactoryError, PaymentMethod } from "@/lib/merchfactory/types";

export async function GET(request: NextRequest) {
  const pincode = (request.nextUrl.searchParams.get("pincode") || "").trim();
  const paymentRaw = (request.nextUrl.searchParams.get("payment_method") || "prepaid").toLowerCase();
  const paymentMethod: PaymentMethod = paymentRaw === "cod" ? "cod" : "prepaid";

  if (!/^\d{6}$/.test(pincode)) {
    return NextResponse.json(
      { error: "Please enter a valid 6-digit Indian pincode." },
      { status: 400 }
    );
  }

  try {
    const result = await getMfCourierQuotes({ pincode, paymentMethod });
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof MerchFactoryError) {
      return NextResponse.json(
        {
          error: error.message,
          code: error.code,
          retryAfterSeconds: error.retryAfterSeconds,
        },
        { status: error.status }
      );
    }
    return NextResponse.json({ error: "Unable to fetch courier quotes" }, { status: 500 });
  }
}
