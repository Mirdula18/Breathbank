// Best-effort limiter: state lives in one Worker isolate only. The real limits are a
// Cloudflare WAF rate-limiting rule on /api/* and a Google Cloud quota (SECURITY.md §3).
const LIMIT = 20;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_TRACKED = 5000;

interface Window {
  count: number;
  readonly resetAt: number;
}

export interface IpLimiter {
  /** 0 when the request may proceed, otherwise the seconds until the window resets. */
  check(ip: string, nowMs: number): number;
}

const prune = (windows: Map<string, Window>, nowMs: number): void => {
  if (windows.size < MAX_TRACKED) return;
  for (const [ip, w] of windows) if (w.resetAt <= nowMs) windows.delete(ip);
};

/** A fixed-window counter per client IP. */
export const createIpLimiter = (limit = LIMIT, windowMs = WINDOW_MS): IpLimiter => {
  const windows = new Map<string, Window>();
  return {
    check(ip, nowMs) {
      const current = windows.get(ip);
      if (!current || current.resetAt <= nowMs) {
        prune(windows, nowMs);
        windows.set(ip, { count: 1, resetAt: nowMs + windowMs });
        return 0;
      }
      if (current.count >= limit) return Math.ceil((current.resetAt - nowMs) / 1000);
      current.count += 1;
      return 0;
    },
  };
};

/** The client IP as seen by Cloudflare. */
export const clientIp = (request: Request): string =>
  request.headers.get('CF-Connecting-IP') ?? 'unknown';
