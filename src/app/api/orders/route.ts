import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureCatalogSeeded } from "@/lib/catalog-sync";
import {
  createMfOrder,
  getMfCourierQuotes,
  selectCourierFromQuotes,
} from "@/lib/merchfactory/client";
import { MerchFactoryError, PaymentMethod } from "@/lib/merchfactory/types";
import { dispatchCustomerNotifications } from "@/lib/notifications";

const GIFT_WRAP_FEE_INR = 79;
const BULK_REVIEW_LIMIT = 25;

interface OrderItemInput {
  sku: string;
  quantity: number;
  customization?: {
    customName?: string;
    quote?: string;
    fontFamily?: string;
    textColor?: string;
    photoUrl?: string | null;
    photoWidth?: number;
    photoHeight?: number;
    photoResolutionOk?: boolean;
    giftWrap?: boolean;
    greetingCardMessage?: string;
    printReadySpec?: string;
  };
}

interface OrderPayloadInput {
  paymentMethod?: PaymentMethod;
  courierRule?: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  shippingAddress?: {
    line1?: string;
    line2?: string;
    city?: string;
    state?: string;
    pincode?: string;
  };
  items?: OrderItemInput[];
}

function generateOrderRef(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `GC-${datePart}-${rand}`;
}

export async function GET(request: NextRequest) {
  const ref = (request.nextUrl.searchParams.get("ref") || "").trim();
  if (!ref) {
    return NextResponse.json({ error: "Missing order reference (?ref=...)." }, { status: 400 });
  }

  const order = await prisma.order.findUnique({
    where: { orderRef: ref },
    include: {
      items: true,
      notifications: { orderBy: { createdAt: "desc" } },
      returnRequests: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  return NextResponse.json({ order });
}

export async function POST(request: NextRequest) {
  try {
    await ensureCatalogSeeded();
    const body = (await request.json()) as OrderPayloadInput;

    const paymentMethod: PaymentMethod = body.paymentMethod === "cod" ? "cod" : "prepaid";
    const courierRule = (body.courierRule || "cheapest").trim();
    const customerName = (body.customerName || "").trim();
    const customerPhone = (body.customerPhone || "").trim();
    const customerEmail = (body.customerEmail || "").trim();
    const addr = body.shippingAddress || {};
    const line1 = (addr.line1 || "").trim();
    const line2 = (addr.line2 || "").trim();
    const city = (addr.city || "").trim();
    const state = (addr.state || "").trim();
    const pincode = (addr.pincode || "").trim();
    const itemsInput = Array.isArray(body.items) ? body.items : [];

    if (
      !customerName ||
      !/^\d{10}$/.test(customerPhone.replace(/\D/g, "").slice(-10)) ||
      !customerEmail.includes("@") ||
      !line1 ||
      !city ||
      !state ||
      !/^\d{6}$/.test(pincode) ||
      itemsInput.length === 0
    ) {
      return NextResponse.json(
        {
          error:
            "Complete customer name, 10-digit phone, valid email, full address, 6-digit pincode, and at least 1 gift item are required.",
        },
        { status: 400 }
      );
    }

    const skus = itemsInput.map((item) => item.sku);
    const variants = await prisma.productVariant.findMany({
      where: { sku: { in: skus } },
      include: { product: true },
    });
    const variantBySku = new Map(variants.map((v) => [v.sku, v]));

    let subtotalInr = 0;
    let giftWrapFeeInr = 0;
    let totalPieces = 0;
    const resolvedItems: Array<{
      variantId: string;
      sku: string;
      productName: string;
      variantLabel: string;
      quantity: number;
      unitPriceInr: number;
      customizationJson: string;
    }> = [];

    for (const item of itemsInput) {
      const qty = Math.max(1, Math.min(500, Math.floor(Number(item.quantity) || 1)));
      const variant = variantBySku.get(item.sku);
      if (!variant || !variant.product.active) {
        return NextResponse.json(
          { error: `Unknown or inactive SKU: ${item.sku}`, code: "UNKNOWN_SKU" },
          { status: 422 }
        );
      }
      if (!variant.inStock) {
        return NextResponse.json(
          { error: `${variant.product.name} (${variant.label}) is currently out of stock.` },
          { status: 409 }
        );
      }

      const custom = item.customization || {};
      const hasGiftWrap = Boolean(custom.giftWrap);
      subtotalInr += variant.priceInr * qty;
      if (hasGiftWrap) {
        giftWrapFeeInr += GIFT_WRAP_FEE_INR * qty;
      }
      totalPieces += qty;

      resolvedItems.push({
        variantId: variant.id,
        sku: variant.sku,
        productName: variant.product.name,
        variantLabel: variant.label,
        quantity: qty,
        unitPriceInr: variant.priceInr,
        customizationJson: JSON.stringify({
          customName: custom.customName || "",
          quote: custom.quote || "",
          fontFamily: custom.fontFamily || "Playfair Display",
          textColor: custom.textColor || "#111827",
          photoUrl: custom.photoUrl || null,
          photoWidth: custom.photoWidth || 0,
          photoHeight: custom.photoHeight || 0,
          photoResolutionOk: custom.photoResolutionOk ?? true,
          giftWrap: hasGiftWrap,
          greetingCardMessage: custom.greetingCardMessage || "",
          printReadySpec: `${variant.product.printWidthPx}x${variant.product.printHeightPx}@${variant.product.printDpi}dpi`,
        }),
      });
    }

    // Fetch live courier quote for accurate GST-inclusive shipping calculation
    const courierRes = await getMfCourierQuotes({ pincode, paymentMethod });
    const selectedQuote = selectCourierFromQuotes(courierRes.couriers, courierRule);
    const shippingInr = selectedQuote?.price_inr ?? (paymentMethod === "cod" ? 104 : 69);
    const orderValueInr = subtotalInr + giftWrapFeeInr + shippingInr;
    const orderRef = generateOrderRef();

    // Corporate bulk threshold guard (>25 pieces triggers 422 BULK_ORDER_NEEDS_REVIEW in Merch Factory)
    if (totalPieces > BULK_REVIEW_LIMIT) {
      const bulkOrder = await prisma.order.create({
        data: {
          orderRef,
          status: "BULK_REVIEW_REQUIRED",
          paymentMethod,
          paymentStatus: "pending",
          subtotalInr,
          giftWrapFeeInr,
          shippingInr,
          orderValueInr,
          courierRule,
          courierName: selectedQuote?.courier_name || null,
          estimatedDays: selectedQuote?.estimated_days || null,
          customerName,
          customerPhone,
          customerEmail,
          shippingAddressJson: JSON.stringify({
            line1,
            line2,
            city,
            state,
            pincode,
            country: "IN",
          }),
          isBulkReview: true,
          lastErrorCode: "BULK_ORDER_NEEDS_REVIEW",
          lastErrorMessage: `Order contains ${totalPieces} pieces (>25 limit). Queued for corporate bulk production review before charging.`,
          items: { create: resolvedItems },
        },
        include: { items: true },
      });

      await dispatchCustomerNotifications({
        orderId: bulkOrder.id,
        orderRef: bulkOrder.orderRef,
        customerName,
        customerPhone,
        customerEmail,
        eventLabel: "Bulk Review Queued",
        message: `Your corporate order (${totalPieces} pieces) is queued for priority bulk review. No payment has been deducted yet.`,
      });

      return NextResponse.json(
        {
          order: bulkOrder,
          bulkReviewRequired: true,
          message: "Bulk orders over 25 pieces are routed for priority review.",
        },
        { status: 202 }
      );
    }

    // Create local order record before calling Merch Factory (prevents silent loss on 402/409/429)
    const order = await prisma.order.create({
      data: {
        orderRef,
        status: paymentMethod === "prepaid" ? "PAID" : "FULFILLMENT_QUEUED",
        paymentMethod,
        paymentStatus: paymentMethod === "prepaid" ? "paid" : "cod_pending",
        paymentReference: paymentMethod === "prepaid" ? `PAY-${crypto.randomBytes(4).toString("hex").toUpperCase()}` : null,
        subtotalInr,
        giftWrapFeeInr,
        shippingInr,
        orderValueInr,
        courierRule,
        courierName: selectedQuote?.courier_name || null,
        estimatedDays: selectedQuote?.estimated_days || null,
        customerName,
        customerPhone,
        customerEmail,
        shippingAddressJson: JSON.stringify({
          line1,
          line2,
          city,
          state,
          pincode,
          country: "IN",
        }),
        items: { create: resolvedItems },
      },
      include: { items: true },
    });

    try {
      const mfResponse = await createMfOrder({
        order_ref: orderRef,
        payment_method: paymentMethod,
        order_value: orderValueInr,
        courier: courierRule,
        items: resolvedItems.map((i) => ({ sku: i.sku, quantity: i.quantity })),
        shipping_address: {
          name: customerName,
          phone: customerPhone,
          email: customerEmail,
          line1,
          line2: line2 || undefined,
          city,
          state,
          pincode,
          country: "IN",
        },
      });

      const updatedOrder = await prisma.order.update({
        where: { id: order.id },
        data: {
          mfOrderId: mfResponse.id,
          status: mfResponse.status || "PROCESSING",
          courierName: mfResponse.courier_name || order.courierName,
          awbNumber: mfResponse.awb_number || null,
          trackingUrl: mfResponse.tracking_url || null,
          mfDuplicateHit: Boolean(mfResponse.duplicate),
        },
        include: {
          items: true,
          notifications: true,
          returnRequests: true,
        },
      });

      await dispatchCustomerNotifications({
        orderId: updatedOrder.id,
        orderRef: updatedOrder.orderRef,
        customerName,
        customerPhone,
        customerEmail,
        eventLabel: "Job Card Created",
        message: `Your custom gift order ${updatedOrder.orderRef} is confirmed and sent for 300 DPI design verification & production.`,
      });

      return NextResponse.json(
        { order: updatedOrder, dryRun: mfResponse.dryRun },
        { status: 201 }
      );
    } catch (mfError) {
      const isMf = mfError instanceof MerchFactoryError;
      const errCode = isMf ? mfError.code : "API_ERROR";
      const errMsg = mfError instanceof Error ? mfError.message : "Fulfillment submission error";

      const failedOrder = await prisma.order.update({
        where: { id: order.id },
        data: {
          status: "FULFILLMENT_FAILED",
          lastErrorCode: errCode,
          lastErrorMessage: errMsg,
        },
        include: { items: true },
      });

      return NextResponse.json(
        {
          order: failedOrder,
          error: errMsg,
          code: errCode,
          retryAfterSeconds: isMf ? mfError.retryAfterSeconds : undefined,
        },
        { status: isMf ? mfError.status : 502 }
      );
    }
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Order creation failed" },
      { status: 500 }
    );
  }
}
