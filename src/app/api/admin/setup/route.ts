import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  buildAdminCookieOptions,
  claimInitialAdminCredentials,
  createAdminSessionToken,
  getConfiguredAdminEmail,
  isAdminSetupRequired,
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

export async function GET() {
  const setupRequired = isAdminSetupRequired();
  return NextResponse.json({
    setupRequired,
    defaultEmail: setupRequired ? getConfiguredAdminEmail() : "",
  });
}

export async function POST(request: NextRequest) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json(
      { ok: false, error: "Invalid request origin." },
      { status: 403 }
    );
  }

  const clientKey = `admin-setup:${getClientKey(request)}`;
  const rate = checkAdminLoginRateLimit(clientKey);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: `Too many attempts. Please wait ${rate.retryAfterSeconds} seconds and try again.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  if (!isAdminSetupRequired()) {
    return NextResponse.json(
      { ok: false, error: "Administrator account is already configured." },
      { status: 409 }
    );
  }

  let body: { email?: string; password?: string; confirmPassword?: string };
  try {
    body = (await request.json()) as {
      email?: string;
      password?: string;
      confirmPassword?: string;
    };
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const email = (body.email || "").trim();
  const password = body.password || "";
  const confirmPassword = body.confirmPassword || "";

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { ok: false, error: "Please enter a valid administrator email address." },
      { status: 400 }
    );
  }

  if (password.length < 10) {
    return NextResponse.json(
      { ok: false, error: "Password must be at least 10 characters long." },
      { status: 400 }
    );
  }

  if (password !== confirmPassword) {
    return NextResponse.json(
      { ok: false, error: "Passwords do not match." },
      { status: 400 }
    );
  }

  const result = claimInitialAdminCredentials(email, password);
  if (!result.ok) {
    if (result.reason === "already_configured") {
      return NextResponse.json(
        { ok: false, error: "Administrator account is already configured." },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { ok: false, error: "Invalid email or password." },
      { status: 400 }
    );
  }

  clearAdminLoginRateLimit(clientKey);
  const token = createAdminSessionToken(result.email);
  const response = NextResponse.json({ ok: true, email: result.email });
  response.cookies.set(
    ADMIN_SESSION_COOKIE,
    token,
    buildAdminCookieOptions(request, 12 * 60 * 60)
  );
  return response;
}
