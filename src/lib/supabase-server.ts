import path from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type BackendMode = "supabase" | "local";

export const PRIVATE_DELIVERABLES_BUCKET =
  process.env.SUPABASE_DELIVERABLES_BUCKET?.trim() || "private-deliverables";

let cachedClient: { url: string; key: string; client: SupabaseClient } | null = null;

export function hasSupabaseCredentials(): boolean {
  return Boolean(
    process.env.SUPABASE_URL?.trim() && process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  );
}

/**
 * Resolves whether the backend should persist to Supabase or local JSON/disk.
 * Falls back cleanly to local mode whenever SUPABASE_SERVICE_ROLE_KEY is absent
 * so preview/demo environments keep working without crashing.
 */
export function getBackendMode(): BackendMode {
  const explicitMode = process.env.BOOKING_STORAGE_MODE?.trim().toLowerCase();
  if (explicitMode === "supabase" && hasSupabaseCredentials()) return "supabase";
  if (hasSupabaseCredentials()) return "supabase";
  return "local";
}

export function getSupabaseAdminClient(): SupabaseClient {
  const url = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) {
    throw new Error("Supabase server credentials are not configured.");
  }

  if (cachedClient && cachedClient.url === url && cachedClient.key === key) {
    return cachedClient.client;
  }

  const client = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
  cachedClient = { url, key, client };
  return client;
}

/**
 * Validates user-supplied external links (e.g., Drive/Dropbox/social/map URLs)
 * to allow only standard http/https URLs and block dangerous schemes.
 */
export function sanitizePublicUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Allow relative local media paths (e.g. /portfolio/...)
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Validates external deliverable URLs strictly (must be https/http and non-private host).
 */
export function validateExternalDeliverableUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "0.0.0.0" ||
      host === "::1" ||
      host === "169.254.169.254" ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Ensures any local file path stays strictly inside the intended base directory.
 */
export function confineLocalPath(baseDir: string, candidatePath: string): string | null {
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(candidatePath);
  if (resolvedTarget.startsWith(resolvedBase + path.sep)) {
    return resolvedTarget;
  }
  return null;
}

export function sanitizeFileName(raw: string): string {
  const base = path.basename(raw || "deliverable").replace(/[^\w.\-() ]+/g, "_").trim();
  return base || "deliverable";
}
