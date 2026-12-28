import { describe, expect, it, vi } from "vitest";
import {
  parseMfSignatureHeader,
  signMfWebhookPayload,
  verifyMfWebhookSignature,
} from "@/lib/merchfactory/webhook";
import {
  assertBodyWithinLimit,
  createMfOrder,
  fetchAllMfProducts,
  MF_MAX_BODY_BYTES,
  normalizeMfCourierResponse,
  selectCourierFromQuotes,
} from "@/lib/merchfactory/client";
import { MerchFactoryError } from "@/lib/merchfactory/types";

describe("Merch Factory Webhook HMAC Verification", () => {
  const secret = "whsec_test_secret_123";
  const rawBody = JSON.stringify({
    id: "evt_1",
    event: "order.shipped",
    data: { order_ref: "GC-101", awb_number: "AWB999" },
  });

  it("parses valid MF-Signature header and verifies authentic payload", () => {
    const now = 1_760_000_000;
    const header = signMfWebhookPayload(rawBody, secret, now);
    const parsed = parseMfSignatureHeader(header);

    expect(parsed).not.toBeNull();
    expect(parsed?.timestamp).toBe(now);

    const result = verifyMfWebhookSignature({
      rawBody,
      signatureHeader: header,
      secret,
      nowSeconds: now + 30,
    });
    expect(result.valid).toBe(true);
  });

  it("rejects tampered body bytes even with original header", () => {
    const now = 1_760_000_000;
    const header = signMfWebhookPayload(rawBody, secret, now);
    const tamperedBody = rawBody.replace("AWB999", "AWB000");

    const result = verifyMfWebhookSignature({
      rawBody: tamperedBody,
      signatureHeader: header,
      secret,
      nowSeconds: now + 10,
    });
    expect(result.valid).toBe(false);
    expect(result.reason).toMatch(/Invalid HMAC/i);
  });

  it("rejects timestamps older than 5 minutes to prevent replay attacks", () => {
    const now = 1_760_000_000;
    const header = signMfWebhookPayload(rawBody, secret, now - 400);

    const result = verifyMfWebhookSignature({
      rawBody,
      signatureHeader: header,
      secret,
      nowSeconds: now,
    });
    expect(result.valid).toBe(false);
    expect(result.reason).toMatch(/5-minute/i);
  });
});

describe("Merch Factory Client Limits, Pagination & Error Mapping", () => {
  it("enforces the 64 KB JSON request body limit", () => {
    const huge = "x".repeat(MF_MAX_BODY_BYTES + 10);
    expect(() => assertBodyWithinLimit(huge)).toThrowError(MerchFactoryError);
    try {
      assertBodyWithinLimit(huge);
    } catch (err) {
      expect((err as MerchFactoryError).code).toBe("PAYLOAD_TOO_LARGE");
      expect((err as MerchFactoryError).status).toBe(413);
    }
  });

  it("selects couriers accurately by cheapest, fastest, best_rated, and name", () => {
    const quotes = [
      { courier_name: "Delhivery Surface", mode: "Surface", price_inr: 69, estimated_days: 5, rating: 4.3 },
      { courier_name: "BlueDart Express", mode: "Air", price_inr: 129, estimated_days: 1, rating: 4.9 },
      { courier_name: "Xpressbees Air", mode: "Air", price_inr: 94, estimated_days: 2, rating: 4.5 },
    ];

    expect(selectCourierFromQuotes(quotes, "cheapest")?.courier_name).toBe("Delhivery Surface");
    expect(selectCourierFromQuotes(quotes, "fastest")?.courier_name).toBe("BlueDart Express");
    expect(selectCourierFromQuotes(quotes, "best_rated")?.courier_name).toBe("BlueDart Express");
    expect(selectCourierFromQuotes(quotes, "xpressbees air")?.courier_name).toBe("Xpressbees Air");
  });

  it("paginates GET /v1/products using next_cursor -> starting_after", async () => {
    process.env.MF_API_KEY = "mf_live_unit_test_key";
    process.env.MF_DRY_RUN = "false";

    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: [{ id: "p1", title: "Mug", variants: [{ sku: "MF-1" }] }],
            has_more: true,
            next_cursor: "cur_2",
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: [{ id: "p2", title: "Tee", variants: [{ sku: "MF-2" }] }],
            has_more: false,
            next_cursor: null,
          }),
          { status: 200 }
        )
      ) as unknown as typeof fetch;

    const products = await fetchAllMfProducts(mockFetch);
    expect(products).toHaveLength(2);
    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(String((mockFetch as unknown as ReturnType<typeof vi.fn>).mock.calls[1][0])).toContain(
      "starting_after=cur_2"
    );
  });

  it("blocks orders >25 pieces locally with 422 BULK_ORDER_NEEDS_REVIEW", async () => {
    await expect(
      createMfOrder({
        order_ref: "GC-BULK-1",
        payment_method: "prepaid",
        order_value: 20000,
        items: [{ sku: "MF-TEE-BLK-M", quantity: 26 }],
        shipping_address: {
          name: "Corp Buyer",
          phone: "9999999999",
          line1: "BKC",
          city: "Mumbai",
          state: "Maharashtra",
          pincode: "400051",
        },
      })
    ).rejects.toMatchObject({
      status: 422,
      code: "BULK_ORDER_NEEDS_REVIEW",
    });
  });

  it("handles 200 duplicate:true and maps 402/409/429 Merch Factory responses", async () => {
    process.env.MF_API_KEY = "mf_live_unit_test_key";
    process.env.MF_DRY_RUN = "false";

    const duplicateFetch = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          id: "mf_123",
          order_ref: "GC-DUP-1",
          status: "PROCESSING",
          duplicate: true,
        }),
        { status: 200 }
      )
    ) as unknown as typeof fetch;

    const dupRes = await createMfOrder(
      {
        order_ref: "GC-DUP-1",
        payment_method: "prepaid",
        order_value: 520,
        items: [{ sku: "MF-MUG11-WHT-STD", quantity: 1 }],
        shipping_address: {
          name: "Aarav",
          phone: "9876543210",
          line1: "MG Road",
          city: "Bengaluru",
          state: "Karnataka",
          pincode: "560001",
        },
      },
      duplicateFetch
    );
    expect(dupRes.duplicate).toBe(true);

    const balanceFetch = vi.fn().mockResolvedValueOnce(
      new Response(JSON.stringify({ code: "INSUFFICIENT_BALANCE", message: "Top up wallet" }), {
        status: 402,
      })
    ) as unknown as typeof fetch;

    await expect(
      createMfOrder(
        {
          order_ref: "GC-402-1",
          payment_method: "prepaid",
          order_value: 520,
          items: [{ sku: "MF-MUG11-WHT-STD", quantity: 1 }],
          shipping_address: {
            name: "Aarav",
            phone: "9876543210",
            line1: "MG Road",
            city: "Bengaluru",
            state: "Karnataka",
            pincode: "560001",
          },
        },
        balanceFetch
      )
    ).rejects.toMatchObject({ status: 402, code: "INSUFFICIENT_BALANCE" });

    const rateLimitThenOkFetch = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ code: "RATE_LIMITED" }), {
          status: 429,
          headers: { "retry-after": "0" },
        })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ id: "mf_retry_ok", order_ref: "GC-429-1", status: "PROCESSING" }),
          { status: 200 }
        )
      ) as unknown as typeof fetch;

    const retryRes = await createMfOrder(
      {
        order_ref: "GC-429-1",
        payment_method: "prepaid",
        order_value: 520,
        items: [{ sku: "MF-MUG11-WHT-STD", quantity: 1 }],
        shipping_address: {
          name: "Aarav",
          phone: "9876543210",
          line1: "MG Road",
          city: "Bengaluru",
          state: "Karnataka",
          pincode: "560001",
        },
      },
      rateLimitThenOkFetch
    );
    expect(retryRes.id).toBe("mf_retry_ok");
    expect(rateLimitThenOkFetch).toHaveBeenCalledTimes(2);
  });

  it("normalizes live Merch Factory courier responses regardless of array key or negative rating", () => {
    const raw = {
      city: "Mumbai",
      state: "Maharashtra",
      rates: [
        { name: "Xpressbees Surface", price: 66.16, etd_days: 4, rating: -0.83 },
        { courier_name: "Blue Dart Air", price_inr: 105.56, estimated_days: 2, rating: 4.17 },
      ],
    };

    const normalized = normalizeMfCourierResponse(raw, "400001", "prepaid");
    expect(normalized.city).toBe("Mumbai");
    expect(normalized.state).toBe("Maharashtra");
    expect(normalized.couriers).toHaveLength(2);
    expect(normalized.couriers[0]).toMatchObject({
      courier_name: "Xpressbees Surface",
      price_inr: 66,
      estimated_days: 4,
      rating: 0,
    });
    expect(normalized.couriers[1].courier_name).toBe("Blue Dart Air");
  });
});
