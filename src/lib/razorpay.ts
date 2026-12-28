import crypto from "crypto";

export function isRazorpayDryRun(): boolean {
  const keyId = (process.env.RAZORPAY_KEY_ID || "").trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || "").trim();
  return !keyId || !keySecret;
}

export function getRazorpayPublicKey(): string {
  return (process.env.RAZORPAY_KEY_ID || "rzp_test_dryrun_vibears").trim();
}

export function verifyRazorpayPaymentSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
  secret?: string;
}): boolean {
  const secret = (params.secret ?? process.env.RAZORPAY_KEY_SECRET ?? "").trim();
  if (!secret || !params.razorpayOrderId || !params.razorpayPaymentId || !params.razorpaySignature) {
    return false;
  }

  const expectedHex = crypto
    .createHmac("sha256", secret)
    .update(`${params.razorpayOrderId}|${params.razorpayPaymentId}`, "utf8")
    .digest("hex");

  const actualBuf = Buffer.from(params.razorpaySignature.toLowerCase(), "hex");
  const expectedBuf = Buffer.from(expectedHex.toLowerCase(), "hex");
  if (actualBuf.length === 0 || actualBuf.length !== expectedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

export function verifyRazorpayWebhookSignature(params: {
  rawBody: string;
  signatureHeader: string | null;
  secret?: string;
}): boolean {
  const secret = (params.secret ?? process.env.RAZORPAY_WEBHOOK_SECRET ?? "").trim();
  if (!secret || !params.signatureHeader) return false;

  const expectedHex = crypto
    .createHmac("sha256", secret)
    .update(params.rawBody, "utf8")
    .digest("hex");

  const actualBuf = Buffer.from(params.signatureHeader.toLowerCase(), "hex");
  const expectedBuf = Buffer.from(expectedHex.toLowerCase(), "hex");
  if (actualBuf.length === 0 || actualBuf.length !== expectedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

export async function createRazorpayOrder(params: {
  amountInr: number;
  receipt: string;
}): Promise<{ id: string; amount: number; currency: string; dryRun: boolean }> {
  const amountPaise = Math.max(100, Math.round(params.amountInr * 100));

  if (isRazorpayDryRun()) {
    return {
      id: `order_sim_${crypto.randomBytes(5).toString("hex")}`,
      amount: amountPaise,
      currency: "INR",
      dryRun: true,
    };
  }

  const keyId = process.env.RAZORPAY_KEY_ID!.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET!.trim();
  const basicAuth = Buffer.from(`${keyId}:${keySecret}`, "utf8").toString("base64");

  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${basicAuth}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: amountPaise,
      currency: "INR",
      receipt: params.receipt,
      payment_capture: 1,
    }),
  });

  const data = (await res.json()) as { id?: string; amount?: number; currency?: string; error?: { description?: string } };
  if (!res.ok || !data.id) {
    throw new Error(data.error?.description || "Failed to initialize Razorpay order.");
  }

  return {
    id: data.id,
    amount: data.amount ?? amountPaise,
    currency: data.currency ?? "INR",
    dryRun: false,
  };
}
