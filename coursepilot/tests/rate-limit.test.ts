import { describe, it, expect, beforeEach } from 'vitest';

// We need to test the rate limit module, which uses an in-memory store.
// Since it's a singleton, we need to use a fresh key for each test.
import { checkRateLimit, getClientIp } from '../src/lib/rate-limit';

describe('checkRateLimit', () => {
  const uniqueKey = () => `test-${Date.now()}-${Math.random()}`;

  it('allows requests under the limit', () => {
    const key = uniqueKey();
    const config = { maxRequests: 3, windowMs: 60000 };

    const r1 = checkRateLimit(key, config);
    expect(r1.allowed).toBe(true);
    expect(r1.remaining).toBe(2);

    const r2 = checkRateLimit(key, config);
    expect(r2.allowed).toBe(true);
    expect(r2.remaining).toBe(1);

    const r3 = checkRateLimit(key, config);
    expect(r3.allowed).toBe(true);
    expect(r3.remaining).toBe(0);
  });

  it('blocks requests over the limit', () => {
    const key = uniqueKey();
    const config = { maxRequests: 2, windowMs: 60000 };

    checkRateLimit(key, config);
    checkRateLimit(key, config);

    const blocked = checkRateLimit(key, config);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.resetMs).toBeGreaterThan(0);
  });

  it('tracks different keys independently', () => {
    const key1 = uniqueKey();
    const key2 = uniqueKey();
    const config = { maxRequests: 1, windowMs: 60000 };

    const r1 = checkRateLimit(key1, config);
    expect(r1.allowed).toBe(true);

    const r2 = checkRateLimit(key2, config);
    expect(r2.allowed).toBe(true); // Different key, still allowed

    const r1again = checkRateLimit(key1, config);
    expect(r1again.allowed).toBe(false); // Same key, blocked
  });
});

describe('getClientIp', () => {
  it('extracts IP from x-real-ip header', () => {
    const headers = new Headers({ 'x-real-ip': '1.2.3.4' });
    expect(getClientIp(headers)).toBe('1.2.3.4');
  });

  it('extracts first IP from x-forwarded-for', () => {
    const headers = new Headers({ 'x-forwarded-for': '1.2.3.4, 5.6.7.8' });
    expect(getClientIp(headers)).toBe('1.2.3.4');
  });

  it('falls back to unknown', () => {
    const headers = new Headers();
    expect(getClientIp(headers)).toBe('unknown');
  });

  it('prefers x-real-ip over x-forwarded-for', () => {
    const headers = new Headers({
      'x-real-ip': '1.2.3.4',
      'x-forwarded-for': '5.6.7.8',
    });
    expect(getClientIp(headers)).toBe('1.2.3.4');
  });
});
