import "server-only";
import {
  MerchFactoryError,
  MfCourierQuote,
  MfCouriersResponse,
  MfCreateOrderRequest,
  MfErrorCode,
  MfOrderResponse,
  MfProduct,
  MfProductsResponse,
  PaymentMethod,
} from "@/lib/merchfactory/types";

export const MF_MAX_BODY_BYTES = 64 * 1024; // 64 KB hard limit per blueprint
const DEFAULT_BASE_URL = "https://www.merchfactory.in/api/v1";

function getConfig() {
  const baseUrl = (process.env.MF_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, "");
  const apiKey = (process.env.MF_API_KEY || "").trim();
  const dryRunEnv = (process.env.MF_DRY_RUN || "").toLowerCase() === "true";
  const isDryRun = dryRunEnv || !apiKey || apiKey.includes("replace_with");

  return { baseUrl, apiKey, isDryRun };
}

export function isMerchFactoryDryRun(): boolean {
  return getConfig().isDryRun;
}

export function assertBodyWithinLimit(serializedBody: string): void {
  const bytes = Buffer.byteLength(serializedBody, "utf8");
  if (bytes > MF_MAX_BODY_BYTES) {
    throw new MerchFactoryError({
      message: `Merch Factory request body exceeds 64 KB limit (${bytes} bytes). Strip inline images and send references only.`,
      status: 413,
      code: "PAYLOAD_TOO_LARGE",
      details: { bytes, maxBytes: MF_MAX_BODY_BYTES },
    });
  }
}

function mapStatusToErrorCode(status: number, rawCode?: string): MfErrorCode {
  const normalized = (rawCode || "").toUpperCase();
  if (normalized === "INSUFFICIENT_BALANCE" || status === 402) return "INSUFFICIENT_BALANCE";
  if (normalized === "SHIPPING_CHANGED") return "SHIPPING_CHANGED";
  if (normalized === "ORDER_IN_PROGRESS" || status === 409) return "ORDER_IN_PROGRESS";
  if (normalized === "BULK_ORDER_NEEDS_REVIEW") return "BULK_ORDER_NEEDS_REVIEW";
  if (normalized === "UNKNOWN_SKU" || status === 422) return "UNKNOWN_SKU";
  if (normalized === "RATE_LIMITED" || status === 429) return "RATE_LIMITED";
  return "API_ERROR";
}

async function mfFetch<T>(
  path: string,
  options: { method?: "GET" | "POST"; body?: unknown; fetchImpl?: typeof fetch } = {}
): Promise<T> {
  const { baseUrl, apiKey } = getConfig();
  const fetchFn = options.fetchImpl ?? fetch;

  if (!apiKey) {
    throw new MerchFactoryError({
      message: "MF_API_KEY is not configured in server environment.",
      status: 500,
      code: "CONFIG_ERROR",
    });
  }

  let serializedBody: string | undefined;
  if (options.body !== undefined) {
    serializedBody = JSON.stringify(options.body);
    assertBodyWithinLimit(serializedBody);
  }

  const maxAttempts = 2;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    let response: Response;
    try {
      response = await fetchFn(`${baseUrl}${path}`, {
        method: options.method ?? "GET",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: serializedBody,
        cache: "no-store",
      });
    } catch (error) {
      throw new MerchFactoryError({
        message: error instanceof Error ? error.message : "Network error reaching Merch Factory",
        status: 503,
        code: "NETWORK_ERROR",
      });
    }

    const text = await response.text();
    let json: Record<string, unknown> = {};
    try {
      json = text ? (JSON.parse(text) as Record<string, unknown>) : {};
    } catch {
      json = { message: text };
    }

    if (response.ok) {
      return json as unknown as T;
    }

    const retryAfterRaw = response.headers.get("retry-after");
    const retryAfterSeconds = retryAfterRaw ? Number(retryAfterRaw) : undefined;
    const rawCode = typeof json.code === "string" ? json.code : typeof json.error === "string" ? json.error : undefined;
    const code = mapStatusToErrorCode(response.status, rawCode);

    if (response.status === 429 && attempt < maxAttempts) {
      const waitMs = Math.min((retryAfterSeconds && !Number.isNaN(retryAfterSeconds) ? retryAfterSeconds : 1) * 1000, 2000);
      await new Promise((resolve) => setTimeout(resolve, waitMs));
      continue;
    }

    throw new MerchFactoryError({
      message:
        (typeof json.message === "string" && json.message) ||
        `Merch Factory returned HTTP ${response.status} (${code})`,
      status: response.status,
      code,
      retryAfterSeconds: Number.isFinite(retryAfterSeconds) ? retryAfterSeconds : undefined,
      details: json,
    });
  }

  throw new MerchFactoryError({
    message: "Merch Factory request exhausted retries",
    status: 429,
    code: "RATE_LIMITED",
  });
}

function buildDryRunCouriers(pincode: string, paymentMethod: PaymentMethod): MfCourierQuote[] {
  const firstDigit = Number(pincode[0] || "4");
  const isMetro = ["1", "2", "4", "5", "6"].includes(pincode[0] || "4");
  const zoneSurcharge = isMetro ? 0 : 22 + (firstDigit % 3) * 8;
  const codFee = paymentMethod === "cod" ? 35 : 0;

  return [
    {
      courier_name: "Delhivery Surface",
      mode: "Surface",
      price_inr: 69 + zoneSurcharge + codFee,
      estimated_days: isMetro ? 4 : 6,
      rating: 4.4,
    },
    {
      courier_name: "Xpressbees Air",
      mode: "Air",
      price_inr: 94 + zoneSurcharge + codFee,
      estimated_days: isMetro ? 2 : 3,
      rating: 4.5,
    },
    {
      courier_name: "BlueDart Express",
      mode: "Air",
      price_inr: 129 + zoneSurcharge + codFee,
      estimated_days: isMetro ? 1 : 2,
      rating: 4.8,
    },
  ];
}

export function selectCourierFromQuotes(
  quotes: MfCourierQuote[],
  rule: string | undefined
): MfCourierQuote | undefined {
  if (!quotes.length) return undefined;
  const normalized = (rule || "cheapest").toLowerCase();

  if (normalized === "fastest") {
    return [...quotes].sort((a, b) => a.estimated_days - b.estimated_days || a.price_inr - b.price_inr)[0];
  }
  if (normalized === "best_rated") {
    return [...quotes].sort((a, b) => b.rating - a.rating || a.price_inr - b.price_inr)[0];
  }
  if (normalized === "cheapest") {
    return [...quotes].sort((a, b) => a.price_inr - b.price_inr)[0];
  }

  return (
    quotes.find((q) => q.courier_name.toLowerCase() === normalized) ||
    quotes.find((q) => q.courier_name.toLowerCase().includes(normalized)) ||
    quotes[0]
  );
}

/**
 * Fetches all saved active products from Merch Factory using cursor pagination (`starting_after`).
 */
export async function fetchAllMfProducts(fetchImpl?: typeof fetch): Promise<MfProduct[]> {
  if (getConfig().isDryRun && !fetchImpl) {
    return [];
  }

  const all: MfProduct[] = [];
  let cursor: string | undefined;

  for (let page = 0; page < 50; page++) {
    const query = new URLSearchParams({ limit: "100" });
    if (cursor) query.set("starting_after", cursor);

    const res = await mfFetch<MfProductsResponse>(`/products?${query.toString()}`, { fetchImpl });
    if (Array.isArray(res.data)) {
      all.push(...res.data);
    }
    if (!res.has_more || !res.next_cursor) {
      break;
    }
    cursor = res.next_cursor;
  }

  return all;
}

/**
 * Normalizes live Merch Factory courier responses regardless of whether the API
 * nests quotes under `couriers`, `rates`, `quotes`, `available_couriers`, or `data`.
 */
export function normalizeMfCourierResponse(
  raw: unknown,
  pincode: string,
  paymentMethod: PaymentMethod
): MfCouriersResponse {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const listRaw = Array.isArray(raw)
    ? raw
    : Array.isArray(obj.couriers)
      ? obj.couriers
      : Array.isArray(obj.rates)
        ? obj.rates
        : Array.isArray(obj.quotes)
          ? obj.quotes
          : Array.isArray(obj.available_couriers)
            ? obj.available_couriers
            : Array.isArray(obj.data)
              ? obj.data
              : [];

  const couriers: MfCourierQuote[] = listRaw
    .map((entry) => {
      const item = (entry && typeof entry === "object" ? entry : {}) as Record<string, unknown>;
      const courierName = String(
        item.courier_name ?? item.name ?? item.courier ?? item.partner ?? "Standard Courier"
      ).trim();
      const rawPrice = Number(
        item.price_inr ?? item.price ?? item.rate ?? item.shipping_inr ?? item.total_price ?? 0
      );
      const rawDays = Number(
        item.estimated_days ?? item.etd_days ?? item.days ?? item.delivery_days ?? 4
      );
      const rawRating = Number(item.rating ?? item.score ?? 4.2);

      return {
        courier_name: courierName,
        mode: String(item.mode ?? item.service_type ?? (courierName.toLowerCase().includes("air") ? "Air" : "Surface")),
        price_inr: Number.isFinite(rawPrice) ? Math.max(0, Math.round(rawPrice)) : 0,
        estimated_days: Number.isFinite(rawDays) ? Math.max(1, Math.round(rawDays)) : 4,
        rating: Number.isFinite(rawRating) ? Math.max(0, Math.min(5, Number(rawRating.toFixed(1)))) : 4.2,
      };
    })
    .filter((c) => c.price_inr > 0);

  return {
    pincode,
    payment_method: paymentMethod,
    city: typeof obj.city === "string" ? obj.city : undefined,
    state: typeof obj.state === "string" ? obj.state : undefined,
    couriers,
  };
}

/**
 * Queries live GST-inclusive courier quotes for a 6-digit Indian pincode.
 */
export async function getMfCourierQuotes(params: {
  pincode: string;
  paymentMethod: PaymentMethod;
  fetchImpl?: typeof fetch;
}): Promise<MfCouriersResponse & { dryRun: boolean }> {
  const { pincode, paymentMethod, fetchImpl } = params;
  if (!/^\d{6}$/.test(pincode)) {
    throw new MerchFactoryError({
      message: "Pincode must be a valid 6-digit Indian postal code.",
      status: 400,
      code: "API_ERROR",
    });
  }

  if (getConfig().isDryRun && !fetchImpl) {
    return {
      pincode,
      payment_method: paymentMethod,
      couriers: buildDryRunCouriers(pincode, paymentMethod),
      dryRun: true,
    };
  }

  const query = new URLSearchParams({
    pincode,
    payment_method: paymentMethod,
  });
  const raw = await mfFetch<unknown>(`/couriers?${query.toString()}`, { fetchImpl });
  const normalized = normalizeMfCourierResponse(raw, pincode, paymentMethod);
  return { ...normalized, dryRun: false };
}

/**
 * Creates a fulfillment order in Merch Factory with idempotent `order_ref`.
 */
export async function createMfOrder(
  payload: MfCreateOrderRequest,
  fetchImpl?: typeof fetch
): Promise<MfOrderResponse & { dryRun: boolean }> {
  const serialized = JSON.stringify(payload);
  assertBodyWithinLimit(serialized);

  const totalPieces = payload.items.reduce((acc, item) => acc + item.quantity, 0);
  if (totalPieces > 25) {
    throw new MerchFactoryError({
      message: "Orders over 25 pieces require bulk review before factory submission.",
      status: 422,
      code: "BULK_ORDER_NEEDS_REVIEW",
      details: { totalPieces },
    });
  }

  if (getConfig().isDryRun && !fetchImpl) {
    const quotes = buildDryRunCouriers(payload.shipping_address.pincode, payload.payment_method);
    const chosen = selectCourierFromQuotes(quotes, payload.courier);
    const suffix = payload.order_ref.replace(/[^A-Z0-9]/gi, "").slice(-6).toUpperCase() || "000001";
    return {
      id: `mf_ord_${suffix}`,
      order_ref: payload.order_ref,
      status: "PROCESSING",
      duplicate: false,
      courier_name: chosen?.courier_name || "Delhivery Surface",
      awb_number: null,
      tracking_url: null,
      shipping_inr: chosen?.price_inr || 69,
      order_value: payload.order_value,
      dryRun: true,
    };
  }

  const res = await mfFetch<MfOrderResponse>("/orders", {
    method: "POST",
    body: payload,
    fetchImpl,
  });

  return { ...res, dryRun: false };
}

export async function getMfOrder(
  mfOrderId: string,
  fetchImpl?: typeof fetch
): Promise<MfOrderResponse & { dryRun: boolean }> {
  if (getConfig().isDryRun && !fetchImpl) {
    return {
      id: mfOrderId,
      order_ref: mfOrderId,
      status: "PROCESSING",
      dryRun: true,
    };
  }

  const res = await mfFetch<MfOrderResponse>(`/orders/${encodeURIComponent(mfOrderId)}`, {
    fetchImpl,
  });
  return { ...res, dryRun: false };
}

export async function cancelMfOrder(
  mfOrderId: string,
  fetchImpl?: typeof fetch
): Promise<{ cancelled: boolean; status: string; dryRun: boolean }> {
  if (getConfig().isDryRun && !fetchImpl) {
    return { cancelled: true, status: "CANCELLED", dryRun: true };
  }

  const res = await mfFetch<{ cancelled?: boolean; status?: string }>(
    `/orders/${encodeURIComponent(mfOrderId)}/cancel`,
    { method: "POST", body: {}, fetchImpl }
  );
  return {
    cancelled: res.cancelled ?? true,
    status: res.status ?? "CANCELLED",
    dryRun: false,
  };
}
