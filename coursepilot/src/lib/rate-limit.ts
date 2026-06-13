/**
 * Simple in-memory rate limiter for API routes.
 * Uses a sliding window with per-IP tracking.
 *
 * In production, swap this for Redis-backed rate limiting
 * (e.g., upstash/ratelimit) if running multiple server instances.
 */

interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
}

interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetMs: number;
}

// In-memory store: IP -> array of timestamps
const store = new Map<string, number[]>();

// Cleanup old entries every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, timestamps] of store.entries()) {
    const filtered = timestamps.filter((t) => now - t < 15 * 60 * 1000); // 15 min
    if (filtered.length === 0) {
      store.delete(key);
    } else {
      store.set(key, filtered);
    }
  }
}, 5 * 60 * 1000).unref();

/**
 * Check rate limit for a given key (typically IP address).
 */
export function checkRateLimit(
  key: string,
  config: RateLimitConfig = { maxRequests: 10, windowMs: 60 * 1000 }
): RateLimitResult {
  const now = Date.now();
  const windowStart = now - config.windowMs;

  // Get or create timestamps for this key
  let timestamps = store.get(key) || [];

  // Remove expired entries
  timestamps = timestamps.filter((t) => t > windowStart);

  if (timestamps.length >= config.maxRequests) {
    // Rate limited — find when the oldest request in window will expire
    const resetMs = timestamps[0] - windowStart;
    store.set(key, timestamps);
    return {
      allowed: false,
      remaining: 0,
      resetMs,
    };
  }

  // Allow and record
  timestamps.push(now);
  store.set(key, timestamps);

  return {
    allowed: true,
    remaining: config.maxRequests - timestamps.length,
    resetMs: config.windowMs,
  };
}

/**
 * Extract client IP from Next.js request headers.
 * Handles common proxy headers (Vercel, Cloudflare, etc.)
 */
export function getClientIp(headers: Headers): string {
  return (
    headers.get('x-real-ip') ||
    headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    headers.get('cf-connecting-ip') ||
    'unknown'
  );
}

// Pre-configured limits for different endpoints
export const EXTRACT_RATE_LIMIT: RateLimitConfig = {
  maxRequests: 10, // 10 requests
  windowMs: 60 * 1000, // per minute
};

export const PDF_RATE_LIMIT: RateLimitConfig = {
  maxRequests: 5, // 5 PDF uploads
  windowMs: 60 * 1000, // per minute
};
