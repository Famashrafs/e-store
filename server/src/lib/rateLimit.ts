/**
 * Small in-memory sliding-window limiter.
 *
 * Good enough for one server process (the dev server and a single Vercel
 * function instance). A multi-instance deployment should move this to a
 * shared store; the call sites stay the same.
 */

const buckets = new Map<string, number[]>();

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

export function rateLimit(
  key: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  const hits = (buckets.get(key) ?? []).filter((at) => now - at < windowMs);

  if (hits.length >= limit) {
    const oldest = hits[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((windowMs - (now - oldest)) / 1000)
    );

    buckets.set(key, hits);

    return { allowed: false, retryAfterSeconds };
  }

  hits.push(now);
  buckets.set(key, hits);

  return { allowed: true, retryAfterSeconds: 0 };
}

/** Test seam: forget every recorded hit. */
export function resetRateLimits(): void {
  buckets.clear();
}
