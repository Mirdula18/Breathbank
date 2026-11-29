export interface RateLimiter {
  /** Returns 0 when a call is allowed now, otherwise the milliseconds to wait. */
  tryAcquire(): number;
  reset(): void;
}

/** Allows one call per interval. */
export const createRateLimiter = (
  intervalMs: number,
  now: () => number = Date.now,
): RateLimiter => {
  let last = -Infinity;
  return {
    tryAcquire(): number {
      const wait = last + intervalMs - now();
      if (wait > 0) return wait;
      last = now();
      return 0;
    },
    reset(): void {
      last = -Infinity;
    },
  };
};
