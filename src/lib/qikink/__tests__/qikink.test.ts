import { describe, expect, it, vi } from "vitest";
import {
  createQikinkOrder,
  formatQikinkOrderNumber,
  getQikinkAccessToken,
} from "@/lib/qikink/client";

describe("Qikink REST API Client", () => {
  it("formats order_number to <= 15 alphanumeric characters preserving suffix", () => {
    const formatted = formatQikinkOrderNumber("GC-20261228-5F050A");
    expect(formatted.length).toBeLessThanOrEqual(15);
    expect(formatted.endsWith("5F050A")).toBe(true);
    expect(formatted).toMatch(/^[A-Za-z0-9]+$/);
  });

  it("authenticates via POST /api/token and creates order with design_link", async () => {
    process.env.QIKINK_CLIENT_ID = "qk_client_test_1";
    process.env.QIKINK_CLIENT_SECRET = "qk_secret_test_1";
    process.env.QIKINK_ENV = "sandbox";
    process.env.QIKINK_DRY_RUN = "false";

    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ Accesstoken: "qk_tok_abc123", expires_in: 3600 }), {
          status: 200,
        })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ order_id: 98765, status: "PROCESSING" }),
          { status: 200 }
        )
      ) as unknown as typeof fetch;

    const token = await getQikinkAccessToken(mockFetch);
    expect(token).toBe("qk_tok_abc123");

    const res = await createQikinkOrder(
      {
        order_number: "GC-20261228-5F050A",
        gateway: "PREPAID",
        total_order_value: "349",
        line_items: [
          {
            search_from_my_products: 0,
            quantity: "1",
            price: "280",
            sku: "QK-MUG-WHT-11OZ",
            designs: [
              {
                design_code: "DES_MUG_1",
                design_link: "https://gifts.vibears.in/uploads/print-123.png",
                mockup_link: "https://gifts.vibears.in/uploads/print-123.png",
              },
            ],
          },
        ],
        shipping_address: {
          first_name: "Rohan",
          last_name: "Sharma",
          address1: "12 MG Road",
          phone: "9876543210",
          email: "rohan@example.com",
          city: "Mumbai",
          province: "Maharashtra",
          zip: "400001",
          country_code: "IN",
        },
      },
      mockFetch
    );

    expect(res.order_id).toBe("98765");
    expect(res.order_number.length).toBeLessThanOrEqual(15);
    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(String((mockFetch as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0])).toContain(
      "https://sandbox.qikink.com/api/token"
    );
    expect(String((mockFetch as unknown as ReturnType<typeof vi.fn>).mock.calls[1][0])).toContain(
      "https://sandbox.qikink.com/api/v1/order/create"
    );
  });
});
