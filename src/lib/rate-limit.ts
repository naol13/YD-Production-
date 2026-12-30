interface RateEntry {
  count: number;
  resetAt: number;
}

const BOOKING_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const BOOKING_MAX_REQUESTS = 8;

const ADMIN_LOGIN_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const ADMIN_LOGIN_MAX_ATTEMPTS = 8;

const bookingStore = new Map<string, RateEntry>();
const adminLoginStore = new Map<string, RateEntry>();

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

function checkBucket(
  bucket: Map<string, RateEntry>,
  key: string,
  windowMs: number,
  maxRequests: number,
  nowMs: number
): RateLimitResult {
  if (bucket.size > 500) {
    for (const [k, entry] of bucket.entries()) {
      if (entry.resetAt <= nowMs) {
        bucket.delete(k);
      }
    }
  }

  const current = bucket.get(key);
  if (!current || current.resetAt <= nowMs) {
    bucket.set(key, { count: 1, resetAt: nowMs + windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (current.count >= maxRequests) {
    const retryAfterSeconds = Math.max(1, Math.ceil((current.resetAt - nowMs) / 1000));
    return { allowed: false, retryAfterSeconds };
  }

  current.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

export function checkBookingRateLimit(
  key: string,
  nowMs: number = Date.now()
): RateLimitResult {
  return checkBucket(bookingStore, key, BOOKING_WINDOW_MS, BOOKING_MAX_REQUESTS, nowMs);
}

export function checkAdminLoginRateLimit(
  key: string,
  nowMs: number = Date.now()
): RateLimitResult {
  return checkBucket(
    adminLoginStore,
    key,
    ADMIN_LOGIN_WINDOW_MS,
    ADMIN_LOGIN_MAX_ATTEMPTS,
    nowMs
  );
}

export function clearAdminLoginRateLimit(key: string) {
  adminLoginStore.delete(key);
}

export function resetRateLimitForTests() {
  bookingStore.clear();
  adminLoginStore.clear();
}
