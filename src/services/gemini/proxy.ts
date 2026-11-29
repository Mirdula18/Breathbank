import * as z from 'zod/mini';
import { err, ok, type Result } from '@/domain/shared/result';
import { fetchJson } from '../http';
import type { GeminiError } from './client';

// Same-origin Pages Functions that hold the server key (SECURITY.md §3).
const STATUS_URL = '/api/gemini/status';
const TIMEOUT_MS = 25_000;

export type ProxyTask = 'explain' | 'routine';

export interface AiStatus {
  readonly enabled: boolean;
}

const StatusSchema = z.object({ enabled: z.boolean() });
const EnvelopeSchema = z.object({ result: z.unknown() });

const STATUS_ERROR: Readonly<Record<number, GeminiError['kind']>> = {
  401: 'rejected',
  403: 'rejected',
  503: 'rejected',
  429: 'rate-limited',
};

/** Asks the site whether it holds a Gemini key. Any failure (e.g. plain `vite dev`) means "no". */
export const fetchAiStatus = async (signal?: AbortSignal): Promise<AiStatus> => {
  const result = await fetchJson({
    url: STATUS_URL,
    schema: StatusSchema,
    retries: 0,
    ...(signal ? { signal } : {}),
  });
  return { enabled: result.ok && result.value.enabled };
};

const readEnvelope = async (response: Response): Promise<Result<unknown, GeminiError>> => {
  if (!response.ok) return err({ kind: STATUS_ERROR[response.status] ?? 'network' });
  const parsed = EnvelopeSchema.safeParse(await response.json());
  return parsed.success ? ok(parsed.data.result) : err({ kind: 'bad-json' });
};

/** Runs a task through the server proxy; the browser sends data only, never a prompt or key. */
export const generateViaProxy = async (request: {
  readonly task: ProxyTask;
  readonly body: Readonly<Record<string, unknown>>;
  readonly signal?: AbortSignal;
}): Promise<Result<unknown, GeminiError>> => {
  const timeout = AbortSignal.timeout(TIMEOUT_MS);
  try {
    const response = await fetch(`/api/gemini/${request.task}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request.body),
      signal: request.signal ? AbortSignal.any([request.signal, timeout]) : timeout,
    });
    return await readEnvelope(response);
  } catch {
    return err({ kind: request.signal?.aborted ? 'aborted' : 'network' });
  }
};
