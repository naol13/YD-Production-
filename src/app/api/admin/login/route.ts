import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  buildAdminCookieOptions,
  createAdminSessionToken,
  verifyAdminCredentials,
  verifySameOriginRequest,
} from "@/lib/admin-auth";
import {
  checkAdminLoginRateLimit,
  clearAdminLoginRateLimit,
} from "@/lib/rate-limit";

function getClientKey(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown-ip"
  );
}

export async function POST(request: NextRequest) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json(
      { ok: false, error: "Invalid request origin." },
      { status: 403 }
    );
  }

  const clientKey = `admin-login:${getClientKey(request)}`;
  const rate = checkAdminLoginRateLimit(clientKey);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: `Too many sign-in attempts. Please wait ${rate.retryAfterSeconds} seconds and try again.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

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

  clearAdminLoginRateLimit(clientKey);
  const token = createAdminSessionToken(email);
  const response = NextResponse.json({ ok: true, email });
  response.cookies.set(
    ADMIN_SESSION_COOKIE,
    token,
    buildAdminCookieOptions(request, 12 * 60 * 60)
  );
  return response;
}
