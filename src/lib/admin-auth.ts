import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_SESSION_COOKIE = "yd_admin_session";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

export interface AdminSession {
  email: string;
  exp: number;
}

function getAdminCredentials() {
  const email = (process.env.ADMIN_EMAIL || "admin@ydproduction.local").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "yd-admin-2026";
  const secret =
    process.env.ADMIN_SESSION_SECRET || "yd-creative-hub-local-dev-secret-2026";
  return { email, password, secret };
}

function signPayload(encodedPayload: string, secret: string): string {
  return createHmac("sha256", secret).update(encodedPayload).digest("base64url");
}

function safeEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export function verifyAdminCredentials(emailInput: string, passwordInput: string): boolean {
  const { email, password } = getAdminCredentials();
  const normalizedInput = emailInput.trim().toLowerCase();
  return (
    safeEqualString(normalizedInput, email) &&
    safeEqualString(passwordInput, password)
  );
}

export function createAdminSessionToken(email: string, nowMs: number = Date.now()): string {
  const { secret } = getAdminCredentials();
  const payload: AdminSession = {
    email: email.trim().toLowerCase(),
    exp: nowMs + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf-8").toString("base64url");
  const signature = signPayload(encoded, secret);
  return `${encoded}.${signature}`;
}

export function verifyAdminSessionToken(
  token: string | undefined,
  nowMs: number = Date.now()
): AdminSession | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) return null;

  const { secret } = getAdminCredentials();
  const expectedSig = signPayload(encoded, secret);
  if (!safeEqualString(signature, expectedSig)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf-8")
    ) as AdminSession;
    if (!parsed.email || typeof parsed.exp !== "number" || parsed.exp <= nowMs) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSession | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
    return verifyAdminSessionToken(token);
  } catch {
    return null;
  }
}
