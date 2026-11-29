import type { Env } from './env';

const hostOf = (url: string): string | null => {
  try {
    return new URL(url).host;
  } catch {
    return null;
  }
};

const listed = (origin: string, allowed: string | undefined): boolean =>
  (allowed ?? '')
    .split(',')
    .map((o) => o.trim())
    .some((o) => o !== '' && o === origin);

/**
 * True for same-origin requests (Origin host equals the request host) or origins listed in
 * ALLOWED_ORIGINS. Requests without an Origin header are refused: browsers always send it on POST.
 */
export const isAllowedOrigin = (request: Request, env: Env): boolean => {
  const origin = request.headers.get('Origin');
  if (origin === null) return false;
  const host = hostOf(origin);
  return (host !== null && host === hostOf(request.url)) || listed(origin, env.ALLOWED_ORIGINS);
};
