import { describe, expect, it } from "vitest";
import {
  signAdminSessionToken,
  verifyAdminPassword,
  verifyAdminSessionToken,
} from "@/lib/admin-auth";

describe("Admin Authentication & HMAC Session Tokens", () => {
  it("verifies configured ADMIN_PASSWORD using timing-safe comparison", () => {
    process.env.ADMIN_PASSWORD = "super-secret-admin-pass";
    expect(verifyAdminPassword("super-secret-admin-pass")).toBe(true);
    expect(verifyAdminPassword("wrong-pass")).toBe(false);
    expect(verifyAdminPassword("")).toBe(false);
  });

  it("signs and verifies valid session tokens and rejects tampered or expired tokens", () => {
    process.env.ADMIN_PASSWORD = "super-secret-admin-pass";
    process.env.MF_WEBHOOK_SECRET = "whsec_unit_test_admin";

    const now = 1_760_000_000;
    const token = signAdminSessionToken(now);

    expect(verifyAdminSessionToken(token, now + 60)).toBe(true);
    expect(verifyAdminSessionToken(token, now + 60 * 60 * 13)).toBe(false);

    const tampered = `${token.slice(0, -2)}00`;
    expect(verifyAdminSessionToken(tampered, now + 60)).toBe(false);
    expect(verifyAdminSessionToken("invalid.token", now + 60)).toBe(false);
  });
});
