interface RateEntry {
  count: number;
  resetAt: number;
}

const WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_REQUESTS = 8;

const store = new Map<string, RateEntry>();

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

export function checkBookingRateLimit(key: string, nowMs: number = Date.now()): RateLimitResult {
  // Periodic pruning to avoid unbounded memory growth
  if (store.size > 500) {
    for (const [k, entry] of store.entries()) {
      if (entry.resetAt <= nowMs) {
        store.delete(k);
      }
    }
  }

  const current = store.get(key);
  if (!current || current.resetAt <= nowMs) {
    store.set(key, { count: 1, resetAt: nowMs + WINDOW_MS });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (current.count >= MAX_REQUESTS) {
    const retryAfterSeconds = Math.max(1, Math.ceil((current.resetAt - nowMs) / 1000));
    return { allowed: false, retryAfterSeconds };
  }

  current.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

export function resetRateLimitForTests() {
  store.clear();
}
