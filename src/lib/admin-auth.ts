import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";

export const ADMIN_SESSION_COOKIE = "yd_admin_session";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const DEFAULT_ADMIN_EMAIL = "admin@ydproduction.local";
const DATA_DIR = path.resolve(process.cwd(), ".data");
const ADMIN_AUTH_FILE = path.resolve(DATA_DIR, "admin-auth.json");

export interface AdminSession {
  email: string;
  exp: number;
}

interface StoredAdminCredential {
  email: string;
  salt: string;
  hash: string;
  createdAt: string;
}

const globalForSecret = globalThis as typeof globalThis & {
  __ydSessionFallbackSecret?: string;
};

function getSessionSecret(): string {
  const configured = process.env.ADMIN_SESSION_SECRET?.trim();
  if (configured) return configured;
  if (!globalForSecret.__ydSessionFallbackSecret) {
    globalForSecret.__ydSessionFallbackSecret = randomBytes(32).toString("base64url");
  }
  return globalForSecret.__ydSessionFallbackSecret;
}

function assertAuthFileInsideDataDir(targetPath: string) {
  const resolved = path.resolve(targetPath);
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error("Invalid credential storage path.");
  }
  return resolved;
}

function readStoredCredential(): StoredAdminCredential | null {
  try {
    const filePath = assertAuthFileInsideDataDir(ADMIN_AUTH_FILE);
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, "utf-8");
    const parsed = JSON.parse(raw) as Partial<StoredAdminCredential>;
    if (
      typeof parsed.email === "string" &&
      typeof parsed.salt === "string" &&
      typeof parsed.hash === "string" &&
      parsed.email.trim() &&
      parsed.salt.trim() &&
      parsed.hash.trim()
    ) {
      return {
        email: parsed.email.trim().toLowerCase(),
        salt: parsed.salt,
        hash: parsed.hash,
        createdAt: typeof parsed.createdAt === "string" ? parsed.createdAt : "",
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function getConfiguredAdminEmail(): string {
  return (process.env.ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL).trim().toLowerCase();
}

/**
 * Returns true only when no ADMIN_PASSWORD environment variable is configured
 * AND no first-run administrator password hash has been saved on the server yet.
 */
export function isAdminSetupRequired(): boolean {
  if (process.env.ADMIN_PASSWORD?.trim()) {
    return false;
  }
  return readStoredCredential() === null;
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

function hashPassword(password: string, saltHex: string): string {
  return scryptSync(password, saltHex, 64).toString("hex");
}

function safeEqualHex(aHex: string, bHex: string): boolean {
  try {
    const bufA = Buffer.from(aHex, "hex");
    const bufB = Buffer.from(bHex, "hex");
    if (bufA.length === 0 || bufA.length !== bufB.length) return false;
    return timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

/**
 * Atomically claims the initial admin email + password hash when no env passcode
 * and no stored hash exist yet. Uses exclusive file creation ("wx") so parallel
 * requests cannot overwrite an already-claimed credential.
 */
export function claimInitialAdminCredentials(
  emailInput: string,
  passwordInput: string
): { ok: true; email: string } | { ok: false; reason: "already_configured" | "invalid" } {
  if (process.env.ADMIN_PASSWORD?.trim()) {
    return { ok: false, reason: "already_configured" };
  }

  const email = emailInput.trim().toLowerCase();
  if (!email || !email.includes("@") || passwordInput.length < 10) {
    return { ok: false, reason: "invalid" };
  }

  const filePath = assertAuthFileInsideDataDir(ADMIN_AUTH_FILE);
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  }

  const salt = randomBytes(16).toString("hex");
  const hash = hashPassword(passwordInput, salt);
  const record: StoredAdminCredential = {
    email,
    salt,
    hash,
    createdAt: new Date().toISOString(),
  };

  try {
    fs.writeFileSync(filePath, JSON.stringify(record, null, 2), {
      encoding: "utf-8",
      mode: 0o600,
      flag: "wx",
    });
    return { ok: true, email };
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === "EEXIST") {
      return { ok: false, reason: "already_configured" };
    }
    throw err;
  }
}

export function verifyAdminCredentials(
  emailInput: string,
  passwordInput: string
): boolean {
  const normalizedInput = emailInput.trim().toLowerCase();
  const envPassword = process.env.ADMIN_PASSWORD?.trim();

  // Configured environment passcode always overrides any claimed fallback hash
  if (envPassword) {
    const envEmail = getConfiguredAdminEmail();
    return (
      safeEqualString(normalizedInput, envEmail) &&
      safeEqualString(passwordInput, envPassword)
    );
  }

  const stored = readStoredCredential();
  if (!stored) return false;

  const computedHash = hashPassword(passwordInput, stored.salt);
  return (
    safeEqualString(normalizedInput, stored.email) &&
    safeEqualHex(computedHash, stored.hash)
  );
}

export function createAdminSessionToken(
  email: string,
  nowMs: number = Date.now()
): string {
  const secret = getSessionSecret();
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

  const secret = getSessionSecret();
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

/**
 * Verifies Origin header against forwarded host / host on state-changing
 * cookie-authenticated admin requests. Allows requests without an Origin
 * header (e.g., server-side or CLI tests).
 */
export function verifySameOriginRequest(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;

  const host =
    request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
    request.headers.get("host")?.trim();
  if (!host) return true;

  try {
    const parsed = new URL(origin);
    return parsed.host.toLowerCase() === host.toLowerCase();
  } catch {
    return false;
  }
}

export function buildAdminCookieOptions(request: NextRequest, maxAgeSeconds: number) {
  const forwardedProto = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim()
    .toLowerCase();
  const isHttps =
    forwardedProto === "https" || request.nextUrl.protocol === "https:";

  return {
    httpOnly: true,
    path: "/",
    maxAge: maxAgeSeconds,
    secure: isHttps,
    sameSite: (isHttps ? "none" : "lax") as "none" | "lax",
    ...(isHttps ? { partitioned: true } : {}),
  };
}
