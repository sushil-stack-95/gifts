import crypto from "crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "vibears_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

function getAdminSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.MF_WEBHOOK_SECRET ||
    process.env.ADMIN_PASSWORD ||
    ""
  ).trim();
}

export function getConfiguredAdminPassword(): string {
  return (process.env.ADMIN_PASSWORD || "").trim();
}

export function verifyAdminPassword(candidate: string): boolean {
  const configured = getConfiguredAdminPassword();
  if (!configured || !candidate) return false;

  const a = Buffer.from(candidate, "utf8");
  const b = Buffer.from(configured, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function signAdminSessionToken(nowSeconds = Math.floor(Date.now() / 1000)): string {
  const secret = getAdminSecret();
  if (!secret) {
    throw new Error("Admin session secret is not configured.");
  }
  const exp = nowSeconds + SESSION_TTL_SECONDS;
  const payload = `admin.${exp}`;
  const sig = crypto.createHmac("sha256", secret).update(payload, "utf8").digest("hex");
  return `${payload}.${sig}`;
}

export function verifyAdminSessionToken(
  token: string | undefined | null,
  nowSeconds = Math.floor(Date.now() / 1000)
): boolean {
  const secret = getAdminSecret();
  if (!secret || !token) return false;

  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== "admin") return false;

  const exp = Number(parts[1]);
  const sigHex = parts[2];
  if (!Number.isInteger(exp) || exp < nowSeconds) return false;
  if (!/^[a-fA-F0-9]{64}$/.test(sigHex)) return false;

  const expectedHex = crypto
    .createHmac("sha256", secret)
    .update(`admin.${exp}`, "utf8")
    .digest("hex");

  const actualBuf = Buffer.from(sigHex.toLowerCase(), "hex");
  const expectedBuf = Buffer.from(expectedHex, "hex");
  if (actualBuf.length !== expectedBuf.length) return false;

  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
    return verifyAdminSessionToken(token);
  } catch {
    return false;
  }
}
