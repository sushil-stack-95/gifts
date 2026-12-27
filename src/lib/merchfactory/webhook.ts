import crypto from "crypto";

export interface ParsedSignature {
  timestamp: number;
  v1: string;
}

export interface WebhookVerificationResult {
  valid: boolean;
  reason?: string;
  timestamp?: number;
}

/**
 * Parses `MF-Signature: t=<unix seconds>,v1=<64 hex chars>` into timestamp & signature.
 */
export function parseMfSignatureHeader(header: string | null): ParsedSignature | null {
  if (!header) return null;
  const parts = header.split(",").map((part) => part.trim());
  let timestamp: number | null = null;
  let v1: string | null = null;

  for (const part of parts) {
    const eqIndex = part.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    const value = part.slice(eqIndex + 1).trim();

    if (key === "t") {
      const parsed = Number(value);
      if (Number.isInteger(parsed) && parsed > 0) {
        timestamp = parsed;
      }
    } else if (key === "v1") {
      if (/^[a-fA-F0-9]{64}$/.test(value)) {
        v1 = value.toLowerCase();
      }
    }
  }

  if (timestamp === null || v1 === null) return null;
  return { timestamp, v1 };
}

/**
 * Verifies Merch Factory webhook authenticity using HMAC-SHA256 over `${t}.${rawBody}`
 * and enforces a 5-minute replay-attack window.
 */
export function verifyMfWebhookSignature(params: {
  rawBody: string;
  signatureHeader: string | null;
  secret: string;
  nowSeconds?: number;
  toleranceSeconds?: number;
}): WebhookVerificationResult {
  const {
    rawBody,
    signatureHeader,
    secret,
    nowSeconds = Math.floor(Date.now() / 1000),
    toleranceSeconds = 300,
  } = params;

  if (!secret) {
    return { valid: false, reason: "Missing webhook secret configuration" };
  }

  const parsed = parseMfSignatureHeader(signatureHeader);
  if (!parsed) {
    return { valid: false, reason: "Malformed or missing MF-Signature header" };
  }

  if (Math.abs(nowSeconds - parsed.timestamp) > toleranceSeconds) {
    return {
      valid: false,
      reason: "Webhook timestamp outside 5-minute tolerance window",
      timestamp: parsed.timestamp,
    };
  }

  const signedPayload = `${parsed.timestamp}.${rawBody}`;
  const expectedHex = crypto
    .createHmac("sha256", secret)
    .update(signedPayload, "utf8")
    .digest("hex");

  const expectedBuffer = Buffer.from(expectedHex, "hex");
  const actualBuffer = Buffer.from(parsed.v1, "hex");

  if (expectedBuffer.length !== actualBuffer.length) {
    return { valid: false, reason: "Signature digest length mismatch" };
  }

  const matches = crypto.timingSafeEqual(expectedBuffer, actualBuffer);
  return matches
    ? { valid: true, timestamp: parsed.timestamp }
    : { valid: false, reason: "Invalid HMAC signature", timestamp: parsed.timestamp };
}

/**
 * Generates an `MF-Signature` header for local testing and unit tests.
 */
export function signMfWebhookPayload(
  rawBody: string,
  secret: string,
  timestampSeconds = Math.floor(Date.now() / 1000)
): string {
  const signature = crypto
    .createHmac("sha256", secret)
    .update(`${timestampSeconds}.${rawBody}`, "utf8")
    .digest("hex");

  return `t=${timestampSeconds},v1=${signature}`;
}
