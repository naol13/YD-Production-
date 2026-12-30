/**
 * Safely converts a Google Maps link (including short links like maps.app.goo.gl)
 * into an iframe-embeddable Google Maps URL without exposing an API key.
 */

const ALLOWED_MAP_HOSTS = new Set([
  "maps.app.goo.gl",
  "goo.gl",
  "www.google.com",
  "google.com",
  "maps.google.com",
]);

const KNOWN_SHORT_MAP_EMBEDS: Record<string, string> = {
  "https://maps.app.goo.gl/VR21rj6KeLd2YUpV6":
    "https://maps.google.com/maps?q=6.425471%2C38.288077&t=h&z=18&output=embed",
};

const MAX_CACHE_ENTRIES = 100;
const resolveCache = new Map<string, { value: string | null; expiresAt: number }>();
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

function isAllowedGoogleMapsUrl(parsed: URL): boolean {
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return false;
  }
  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_MAP_HOSTS.has(host)) {
    return false;
  }
  if (host === "goo.gl" && !parsed.pathname.startsWith("/maps")) {
    return false;
  }
  return true;
}

function isShortGoogleMapsUrl(parsed: URL): boolean {
  const host = parsed.hostname.toLowerCase();
  return host === "maps.app.goo.gl" || (host === "goo.gl" && parsed.pathname.startsWith("/maps"));
}

function extractCoordsPair(raw: string): { lat: number; lng: number } | null {
  const match = raw.match(/(-?\d{1,2}\.\d{3,})[,\s+]+(-?\d{1,3}\.\d{3,})/);
  if (!match) return null;
  const lat = Number(match[1]);
  const lng = Number(match[2]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { lat, lng };
}

function buildEmbedUrlFromQuery(query: string): string {
  const params = new URLSearchParams({
    q: query,
    t: "h",
    z: "18",
    output: "embed",
  });
  return `https://maps.google.com/maps?${params.toString()}`;
}

export function extractEmbedUrlFromGoogleMapsUrl(rawUrl: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return null;
  }

  if (!isAllowedGoogleMapsUrl(parsed)) {
    return null;
  }

  const host = parsed.hostname.toLowerCase();

  // Already an embed URL
  if (parsed.pathname.startsWith("/maps/embed")) {
    return parsed.toString();
  }
  if (
    (host === "maps.google.com" || host === "www.google.com" || host === "google.com") &&
    parsed.searchParams.get("output") === "embed" &&
    parsed.searchParams.get("q")
  ) {
    if (!parsed.searchParams.get("t")) {
      parsed.searchParams.set("t", "h");
    }
    if (!parsed.searchParams.get("z")) {
      parsed.searchParams.set("z", "18");
    }
    return parsed.toString();
  }

  // Query parameters (?q=..., ?query=..., ?ll=...)
  const queryParam =
    parsed.searchParams.get("q") ||
    parsed.searchParams.get("query") ||
    parsed.searchParams.get("ll");
  if (queryParam && queryParam.trim()) {
    const coords = extractCoordsPair(queryParam);
    if (coords) {
      return buildEmbedUrlFromQuery(`${coords.lat},${coords.lng}`);
    }
    return buildEmbedUrlFromQuery(queryParam.trim());
  }

  // /maps/search/<coords-or-query>
  const searchMatch = parsed.pathname.match(/\/maps\/search\/([^/]+)/i);
  if (searchMatch?.[1]) {
    const decoded = decodeURIComponent(searchMatch[1]).replace(/\+/g, " ").trim();
    const coords = extractCoordsPair(decoded);
    if (coords) {
      return buildEmbedUrlFromQuery(`${coords.lat},${coords.lng}`);
    }
    if (decoded) {
      return buildEmbedUrlFromQuery(decoded);
    }
  }

  // /@lat,lng,... anywhere in the URL
  const atMatch = parsed.href.match(/@(-?\d{1,2}\.\d{3,}),(-?\d{1,3}\.\d{3,})/);
  if (atMatch) {
    const lat = Number(atMatch[1]);
    const lng = Number(atMatch[2]);
    if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      return buildEmbedUrlFromQuery(`${lat},${lng}`);
    }
  }

  // /maps/place/<name>
  const placeMatch = parsed.pathname.match(/\/maps\/place\/([^/]+)/i);
  if (placeMatch?.[1]) {
    const decoded = decodeURIComponent(placeMatch[1]).replace(/\+/g, " ").trim();
    if (decoded) {
      return buildEmbedUrlFromQuery(decoded);
    }
  }

  return null;
}

async function resolveShortGoogleMapsUrl(startUrl: string): Promise<string | null> {
  let current = startUrl;

  for (let hop = 0; hop < 3; hop += 1) {
    let parsed: URL;
    try {
      parsed = new URL(current);
    } catch {
      return null;
    }

    if (!isAllowedGoogleMapsUrl(parsed)) {
      return null;
    }

    const direct = extractEmbedUrlFromGoogleMapsUrl(current);
    if (direct) return direct;

    if (!isShortGoogleMapsUrl(parsed)) {
      return null;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    try {
      const response = await fetch(current, {
        method: "HEAD",
        redirect: "manual",
        signal: controller.signal,
      });
      const location = response.headers.get("location");
      if (!location) return null;
      current = new URL(location, current).toString();
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  return extractEmbedUrlFromGoogleMapsUrl(current);
}

function setCache(key: string, value: string | null) {
  if (resolveCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = resolveCache.keys().next().value;
    if (oldestKey) resolveCache.delete(oldestKey);
  }
  resolveCache.set(key, {
    value,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });
}

export async function toGoogleMapsEmbedUrl(
  rawUrl: string | null | undefined
): Promise<string | null> {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (!isAllowedGoogleMapsUrl(parsed)) {
    return null;
  }

  const direct = extractEmbedUrlFromGoogleMapsUrl(trimmed);
  if (direct) return direct;

  if (KNOWN_SHORT_MAP_EMBEDS[trimmed]) {
    return KNOWN_SHORT_MAP_EMBEDS[trimmed];
  }

  if (!isShortGoogleMapsUrl(parsed)) {
    return null;
  }

  const cached = resolveCache.get(trimmed);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const resolved = await resolveShortGoogleMapsUrl(trimmed);
  setCache(trimmed, resolved);
  return resolved;
}
