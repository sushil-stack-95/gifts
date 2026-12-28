import "server-only";
import {
  QikinkCreateOrderInput,
  QikinkCreateOrderResponse,
  QikinkError,
} from "@/lib/qikink/types";

const SANDBOX_URL = "https://sandbox.qikink.com";
const LIVE_URL = "https://api.qikink.com";

let cachedToken: { token: string; expiresAtMs: number; env: string } | null = null;

function getQikinkConfig() {
  const clientId = (process.env.QIKINK_CLIENT_ID || "").trim();
  const clientSecret = (process.env.QIKINK_CLIENT_SECRET || "").trim();
  const env = (process.env.QIKINK_ENV || "sandbox").toLowerCase() === "live" ? "live" : "sandbox";
  const baseUrl = env === "live" ? LIVE_URL : SANDBOX_URL;
  const dryRunFlag = (process.env.QIKINK_DRY_RUN || "").toLowerCase() === "true";
  const isDryRun = dryRunFlag || !clientId || !clientSecret;

  return { clientId, clientSecret, env, baseUrl, isDryRun };
}

export function isQikinkDryRun(): boolean {
  return getQikinkConfig().isDryRun;
}

export function getQikinkEnvLabel(): string {
  return getQikinkConfig().env;
}

/**
 * Qikink enforces a strict <= 15-character limit on `order_number`.
 * Example: `GC-20261228-5F050A` -> `GC2612285F050A` (14 chars).
 */
export function formatQikinkOrderNumber(orderRef: string): string {
  const clean = orderRef.replace(/[^A-Za-z0-9]/g, "");
  if (clean.length <= 15) return clean;
  // Preserve prefix + tail uniqueness within 15 chars
  return `${clean.slice(0, 4)}${clean.slice(-11)}`;
}

export async function getQikinkAccessToken(fetchImpl?: typeof fetch): Promise<string> {
  const { clientId, clientSecret, env, baseUrl } = getQikinkConfig();
  if (!clientId || !clientSecret) {
    throw new QikinkError("QIKINK_CLIENT_ID or QIKINK_CLIENT_SECRET is missing.", 500, "QIKINK_CONFIG_ERROR");
  }

  if (cachedToken && cachedToken.env === env && cachedToken.expiresAtMs > Date.now() + 60_000) {
    return cachedToken.token;
  }

  const fetchFn = fetchImpl ?? fetch;
  const form = new URLSearchParams();
  form.append("ClientId", clientId);
  form.append("client_secret", clientSecret);

  const res = await fetchFn(`${baseUrl}/api/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: form.toString(),
    cache: "no-store",
  });

  const data = (await res.json().catch(() => ({}))) as {
    Accesstoken?: string;
    access_token?: string;
    expires_in?: number;
    message?: string;
  };

  const token = data.Accesstoken || data.access_token;
  if (!res.ok || !token) {
    throw new QikinkError(
      data.message || `Qikink auth failed with HTTP ${res.status}`,
      res.status || 401,
      "QIKINK_AUTH_FAILED"
    );
  }

  const ttlMs = ((Number(data.expires_in) || 3600) - 60) * 1000;
  cachedToken = { token, expiresAtMs: Date.now() + Math.max(60_000, ttlMs), env };
  return token;
}

export async function createQikinkOrder(
  payload: QikinkCreateOrderInput,
  fetchImpl?: typeof fetch
): Promise<QikinkCreateOrderResponse> {
  const normalizedOrderNum = formatQikinkOrderNumber(payload.order_number);
  const bodyToSend: QikinkCreateOrderInput = {
    ...payload,
    order_number: normalizedOrderNum,
    qikink_shipping: payload.qikink_shipping ?? "1",
  };

  if (getQikinkConfig().isDryRun && !fetchImpl) {
    return {
      order_id: `qk_ord_${normalizedOrderNum.slice(-6)}`,
      order_number: normalizedOrderNum,
      status: "PROCESSING",
      dryRun: true,
    };
  }

  const { clientId, baseUrl } = getQikinkConfig();
  const token = await getQikinkAccessToken(fetchImpl);
  const fetchFn = fetchImpl ?? fetch;

  const res = await fetchFn(`${baseUrl}/api/v1/order/create`, {
    method: "POST",
    headers: {
      ClientId: clientId,
      Accesstoken: token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(bodyToSend),
    cache: "no-store",
  });

  const data = (await res.json().catch(() => ({}))) as {
    order_id?: string | number;
    id?: string | number;
    status?: string;
    message?: string;
    error?: string;
  };

  if (!res.ok) {
    throw new QikinkError(
      data.message || data.error || `Qikink order creation failed (HTTP ${res.status})`,
      res.status,
      res.status === 402 ? "INSUFFICIENT_BALANCE" : "QIKINK_ORDER_ERROR"
    );
  }

  return {
    order_id: String(data.order_id || data.id || normalizedOrderNum),
    order_number: normalizedOrderNum,
    status: String(data.status || "PROCESSING").toUpperCase(),
    dryRun: false,
    raw: data,
  };
}
