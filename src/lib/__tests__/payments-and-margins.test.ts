import crypto from "crypto";
import { describe, expect, it } from "vitest";
import {
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from "@/lib/razorpay";
import { calculateNetMarginInr } from "@/lib/order-service";

describe("Razorpay Signatures & Order Net Margin Calculation", () => {
  it("verifies valid Razorpay payment signatures and rejects tampered ones", () => {
    const secret = "rzp_test_secret_abc";
    const orderId = "order_Rzp123";
    const paymentId = "pay_Rzp456";
    const sig = crypto
      .createHmac("sha256", secret)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    expect(
      verifyRazorpayPaymentSignature({
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId,
        razorpaySignature: sig,
        secret,
      })
    ).toBe(true);

    expect(
      verifyRazorpayPaymentSignature({
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId,
        razorpaySignature: `${sig.slice(0, -2)}00`,
        secret,
      })
    ).toBe(false);
  });

  it("verifies Razorpay raw-body webhook HMAC signature", () => {
    const secret = "whsec_rzp_123";
    const rawBody = JSON.stringify({ event: "payment.captured", payload: { payment: { entity: { id: "pay_1" } } } });
    const header = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");

    expect(verifyRazorpayWebhookSignature({ rawBody, signatureHeader: header, secret })).toBe(true);
    expect(
      verifyRazorpayWebhookSignature({
        rawBody: rawBody.replace("pay_1", "pay_2"),
        signatureHeader: header,
        secret,
      })
    ).toBe(false);
  });

  it("calculates net margin accurately for prepaid (2% gateway fee) vs COD", () => {
    const prepaidMargin = calculateNetMarginInr({
      subtotalInr: 799,
      giftWrapFeeInr: 79,
      estimatedCostInr: 415,
      paymentMethod: "prepaid",
      orderValueInr: 950,
    });
    // 799 + 79 - 415 - round(950 * 0.02 = 19) = 444
    expect(prepaidMargin).toBe(444);

    const codMargin = calculateNetMarginInr({
      subtotalInr: 799,
      giftWrapFeeInr: 79,
      estimatedCostInr: 415,
      paymentMethod: "cod",
      orderValueInr: 985,
    });
    expect(codMargin).toBe(463);
  });
});
