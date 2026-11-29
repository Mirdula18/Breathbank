import { err, ok, type Result } from '../src/domain/shared/result';
import type { FunctionContext } from './env';
import { callGemini, type UpstreamError } from './gemini';
import { json, methodNotAllowed, readJson } from './http';
import { pickModel } from './model';
import { isAllowedOrigin } from './origin';
import { clientIp, createIpLimiter, type IpLimiter } from './rateLimit';

/** A prompt built on the server from validated input; the browser never supplies these parts. */
export interface TaskPrompt {
  readonly system: string;
  readonly user: string;
  readonly jsonSchema: unknown;
}

export interface TaskOptions {
  /** Validates the task-specific body and builds the prompt; null means "bad request". */
  readonly build: (body: Readonly<Record<string, unknown>>) => TaskPrompt | null;
  readonly limiter?: IpLimiter;
  readonly now?: () => number;
}

const UPSTREAM_STATUS: Readonly<Record<UpstreamError, number>> = {
  rejected: 502,
  'rate-limited': 429,
  upstream: 502,
  'bad-json': 502,
};

const defaultLimiter = createIpLimiter();

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const rateLimited = (request: Request, options: TaskOptions): Response | null => {
  const limiter = options.limiter ?? defaultLimiter;
  const waitS = limiter.check(clientIp(request), (options.now ?? Date.now)());
  return waitS > 0 ? json({ error: 'rate-limited' }, 429, { 'Retry-After': String(waitS) }) : null;
};

/** Method → origin → rate limit → key configured. Returns the key, or the refusal to send. */
const admit = (context: FunctionContext, options: TaskOptions): Result<string, Response> => {
  const { request, env } = context;
  if (request.method !== 'POST') return err(methodNotAllowed('POST'));
  if (!isAllowedOrigin(request, env)) return err(json({ error: 'forbidden-origin' }, 403));
  const limited = rateLimited(request, options);
  if (limited) return err(limited);
  const apiKey = env.GEMINI_API_KEY?.trim() ?? '';
  return apiKey === '' ? err(json({ error: 'not-configured' }, 503)) : ok(apiKey);
};

/** Shared pipeline for every Gemini task: admit → read body → validate → call Gemini → reply. */
export const handleTask = async (
  context: FunctionContext,
  options: TaskOptions,
): Promise<Response> => {
  const admitted = admit(context, options);
  if (!admitted.ok) return admitted.error;
  const body = await readJson(context.request);
  if (!body.ok) return json({ error: body.error }, 400);
  const prompt = isRecord(body.value) ? options.build(body.value) : null;
  if (!isRecord(body.value) || prompt === null) return json({ error: 'invalid-request' }, 400);
  const result = await callGemini({
    apiKey: admitted.value,
    model: pickModel(body.value.model, context.env),
    ...prompt,
  });
  return result.ok
    ? json({ result: result.value })
    : json({ error: result.error }, UPSTREAM_STATUS[result.error]);
};
