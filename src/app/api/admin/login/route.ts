import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  createAdminSessionToken,
  verifyAdminCredentials,
} from "@/lib/admin-auth";

export async function POST(request: NextRequest) {
  let body: { email?: string; password?: string };
  try {
    body = (await request.json()) as { email?: string; password?: string };
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const email = (body.email || "").trim();
  const password = body.password || "";

  if (!email || !password || !verifyAdminCredentials(email, password)) {
    return NextResponse.json(
      { ok: false, error: "Invalid administrator email or password." },
      { status: 401 }
    );
  }

  const token = createAdminSessionToken(email);
  const response = NextResponse.json({ ok: true, email });

  response.cookies.set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 12 * 60 * 60,
  });

  return response;
}
