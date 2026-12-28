import "server-only";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { ensureCatalogSeeded } from "@/lib/catalog-sync";
import {
  createMfOrder,
  getMfCourierQuotes,
  selectCourierFromQuotes,
} from "@/lib/merchfactory/client";
import { MerchFactoryError, PaymentMethod } from "@/lib/merchfactory/types";
import { dispatchCustomerNotifications } from "@/lib/notifications";
import { raiseAdminAlert } from "@/lib/admin-alerts";

export const GIFT_WRAP_FEE_INR = 79;
export const BULK_REVIEW_LIMIT = 25;

export interface OrderItemInput {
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
    photoZoom?: number;
    photoCrop?: string;
    giftWrap?: boolean;
    greetingCardMessage?: string;
    printReadySpec?: string;
    printReadyExportUrl?: string | null;
  };
}

export interface OrderPayloadInput {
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

export function generateOrderRef(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `GC-${datePart}-${rand}`;
}

export function calculateNetMarginInr(params: {
  subtotalInr: number;
  giftWrapFeeInr: number;
  estimatedCostInr: number;
  paymentMethod: PaymentMethod;
  orderValueInr: number;
}): number {
  // ~2% Razorpay fee on prepaid orders, 0 gateway fee on COD
  const gatewayFee = params.paymentMethod === "prepaid" ? Math.round(params.orderValueInr * 0.02) : 0;
  return params.subtotalInr + params.giftWrapFeeInr - params.estimatedCostInr - gatewayFee;
}

export async function buildAndCreateLocalOrder(
  body: OrderPayloadInput,
  options: { initialStatus: string; paymentStatus: string; paymentReference?: string | null }
) {
  await ensureCatalogSeeded();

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
    throw new MerchFactoryError({
      message:
        "Complete customer name, 10-digit phone, valid email, full address, 6-digit pincode, and at least 1 gift item are required.",
      status: 400,
      code: "API_ERROR",
    });
  }

  const skus = itemsInput.map((item) => item.sku);
  const variants = await prisma.productVariant.findMany({
    where: { sku: { in: skus } },
    include: { product: true },
  });
  const variantBySku = new Map(variants.map((v) => [v.sku, v]));

  let subtotalInr = 0;
  let giftWrapFeeInr = 0;
  let estimatedCostInr = 0;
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
      throw new MerchFactoryError({
        message: `Unknown or inactive SKU: ${item.sku}`,
        status: 422,
        code: "UNKNOWN_SKU",
      });
    }
    if (!variant.inStock) {
      throw new MerchFactoryError({
        message: `${variant.product.name} (${variant.label}) is currently out of stock.`,
        status: 409,
        code: "ORDER_IN_PROGRESS",
      });
    }

    const custom = item.customization || {};
    const hasGiftWrap = Boolean(custom.giftWrap);
    subtotalInr += variant.priceInr * qty;
    estimatedCostInr += variant.costPriceInr * qty;
    if (hasGiftWrap) {
      giftWrapFeeInr += GIFT_WRAP_FEE_INR * qty;
      estimatedCostInr += 25 * qty; // estimated packaging cost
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
        fontFamily: custom.fontFamily || "Georgia, serif",
        textColor: custom.textColor || "#111827",
        photoUrl: custom.photoUrl || null,
        photoWidth: custom.photoWidth || 0,
        photoHeight: custom.photoHeight || 0,
        photoResolutionOk: custom.photoResolutionOk ?? true,
        photoZoom: custom.photoZoom ?? 1,
        photoCrop: custom.photoCrop ?? "rounded",
        giftWrap: hasGiftWrap,
        greetingCardMessage: custom.greetingCardMessage || "",
        printReadySpec: `${variant.product.printWidthPx}x${variant.product.printHeightPx}@${variant.product.printDpi}dpi`,
        printReadyExportUrl: custom.printReadyExportUrl || null,
      }),
    });
  }

  const courierRes = await getMfCourierQuotes({ pincode, paymentMethod });
  const selectedQuote = selectCourierFromQuotes(courierRes.couriers, courierRule);
  const shippingInr = selectedQuote?.price_inr ?? (paymentMethod === "cod" ? 104 : 69);
  const orderValueInr = subtotalInr + giftWrapFeeInr + shippingInr;
  const netMarginInr = calculateNetMarginInr({
    subtotalInr,
    giftWrapFeeInr,
    estimatedCostInr,
    paymentMethod,
    orderValueInr,
  });

  const orderRef = generateOrderRef();
  const isBulkReview = totalPieces > BULK_REVIEW_LIMIT;

  const order = await prisma.order.create({
    data: {
      orderRef,
      status: isBulkReview ? "BULK_REVIEW_REQUIRED" : options.initialStatus,
      paymentMethod,
      paymentStatus: isBulkReview ? "pending" : options.paymentStatus,
      paymentReference: options.paymentReference || null,
      subtotalInr,
      giftWrapFeeInr,
      shippingInr,
      orderValueInr,
      estimatedCostInr,
      netMarginInr,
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
      isBulkReview,
      lastErrorCode: isBulkReview ? "BULK_ORDER_NEEDS_REVIEW" : null,
      lastErrorMessage: isBulkReview
        ? `Order contains ${totalPieces} pieces (>25 limit). Queued for corporate bulk review before charging.`
        : null,
      items: { create: resolvedItems },
    },
    include: { items: true },
  });

  if (isBulkReview) {
    await dispatchCustomerNotifications({
      orderId: order.id,
      orderRef: order.orderRef,
      customerName,
      customerPhone,
      customerEmail,
      eventLabel: "Bulk Review Queued",
      message: `Your corporate order (${totalPieces} pieces) is queued for priority bulk review. No payment has been deducted yet.`,
    });
  }

  return { order, isBulkReview, totalPieces };
}

export async function submitOrderToMerchFactory(orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true },
  });
  if (!order) {
    throw new Error("Order not found");
  }

  const address = JSON.parse(order.shippingAddressJson) as {
    line1?: string;
    line2?: string;
    city?: string;
    state?: string;
    pincode?: string;
  };

  try {
    const mfResponse = await createMfOrder({
      order_ref: order.orderRef,
      payment_method: order.paymentMethod === "cod" ? "cod" : "prepaid",
      order_value: order.orderValueInr,
      courier: order.courierRule,
      items: order.items.map((i) => ({ sku: i.sku, quantity: i.quantity })),
      shipping_address: {
        name: order.customerName,
        phone: order.customerPhone,
        email: order.customerEmail,
        line1: address.line1 || "",
        line2: address.line2 || undefined,
        city: address.city || "",
        state: address.state || "",
        pincode: address.pincode || "",
        country: "IN",
      },
    });

    const updatedOrder = await prisma.order.update({
      where: { id: order.id },
      data: {
        mfOrderId: mfResponse.id,
        status: mfResponse.status || "PROCESSING",
        courierName: mfResponse.courier_name || order.courierName,
        awbNumber: mfResponse.awb_number ?? order.awbNumber,
        trackingUrl: mfResponse.tracking_url ?? order.trackingUrl,
        mfDuplicateHit: Boolean(mfResponse.duplicate),
        lastErrorCode: null,
        lastErrorMessage: null,
      },
      include: {
        items: true,
        notifications: { orderBy: { createdAt: "desc" } },
        returnRequests: { orderBy: { createdAt: "desc" } },
      },
    });

    await dispatchCustomerNotifications({
      orderId: updatedOrder.id,
      orderRef: updatedOrder.orderRef,
      customerName: updatedOrder.customerName,
      customerPhone: updatedOrder.customerPhone,
      customerEmail: updatedOrder.customerEmail,
      eventLabel: "Job Card Created",
      message: `Your custom gift order ${updatedOrder.orderRef} is confirmed and sent for 300 DPI design verification & production.`,
    });

    return { order: updatedOrder, dryRun: mfResponse.dryRun };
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

    if (errCode === "INSUFFICIENT_BALANCE" || errCode === "UNKNOWN_SKU") {
      await raiseAdminAlert({
        severity: "CRITICAL",
        code: errCode,
        title:
          errCode === "INSUFFICIENT_BALANCE"
            ? "Merch Factory Wallet Balance Low — Paid Order Waiting"
            : "SKU Mapping Mismatch on Paid Order",
        message: errMsg,
        orderRef: failedOrder.orderRef,
      });
    }

    throw mfError;
  }
}
