import "server-only";

interface Bucket {
  count: number;
  resetAt: number;
}

// In-memory and per-instance: adequate to blunt casual brute-forcing in this
// single-instance demo, not a substitute for an edge/WAF rate limiter in
// a multi-instance production deployment.
const buckets = new Map<string, Bucket>();

export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= limit) return false;
  bucket.count += 1;
  return true;
}
