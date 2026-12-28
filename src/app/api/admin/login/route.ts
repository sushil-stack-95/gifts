import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  getConfiguredAdminPassword,
  signAdminSessionToken,
  verifyAdminPassword,
} from "@/lib/admin-auth";

export async function POST(request: NextRequest) {
  const configured = getConfiguredAdminPassword();
  if (!configured) {
    return NextResponse.json(
      { error: "ADMIN_PASSWORD is not configured in server environment." },
      { status: 500 }
    );
  }

  const body = (await request.json().catch(() => ({}))) as { password?: string };
  const candidate = (body.password || "").trim();

  if (!verifyAdminPassword(candidate)) {
    return NextResponse.json({ error: "Invalid admin password." }, { status: 401 });
  }

  const token = signAdminSessionToken();
  const response = NextResponse.json({ authenticated: true });
  response.cookies.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  });

  return response;
}
