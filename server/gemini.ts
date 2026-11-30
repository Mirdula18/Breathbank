import * as z from 'zod/mini';
import { err, ok, type Result } from '../src/domain/shared/result';

// Source: docs/AI_DESIGN.md §2 — same generation settings as the browser SDK path.
const API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const TIMEOUT_MS = 20_000;
const TEMPERATURE = 0.3;
const MAX_OUTPUT_TOKENS = 1200;

export type UpstreamError = 'rejected' | 'rate-limited' | 'upstream' | 'bad-json';

export interface GeminiCall {
  readonly apiKey: string;
  readonly model: string;
  readonly system: string;
  readonly user: string;
  readonly jsonSchema: unknown;
}

const STATUS_ERROR: Readonly<Record<number, UpstreamError>> = {
  400: 'rejected',
  401: 'rejected',
  403: 'rejected',
  429: 'rate-limited',
};

const ResponseSchema = z.object({
  candidates: z.array(
    z.object({
      content: z.object({ parts: z.array(z.object({ text: z.optional(z.string()) })) }),
    }),
  ),
});

const requestBody = (call: GeminiCall): string =>
  JSON.stringify({
    systemInstruction: { parts: [{ text: call.system }] },
    contents: [{ role: 'user', parts: [{ text: call.user }] }],
    generationConfig: {
      responseMimeType: 'application/json',
      responseJsonSchema: call.jsonSchema,
      temperature: TEMPERATURE,
      maxOutputTokens: MAX_OUTPUT_TOKENS,
    },
  });

const parseJson = (text: string): Result<unknown, UpstreamError> => {
  try {
    return ok(JSON.parse(text) as unknown);
  } catch {
    return err('bad-json');
  }
};

const firstText = (body: unknown): string | undefined => {
  const parsed = ResponseSchema.safeParse(body);
  return parsed.success ? parsed.data.candidates[0]?.content.parts[0]?.text : undefined;
};

const readResult = async (response: Response): Promise<Result<unknown, UpstreamError>> => {
  if (!response.ok) return err(STATUS_ERROR[response.status] ?? 'upstream');
  const envelope = parseJson(await response.text());
  if (!envelope.ok) return envelope;
  const text = firstText(envelope.value);
  return text ? parseJson(text) : err('bad-json');
};

/**
 * Calls the Gemini REST API for a JSON answer. The key travels in the x-goog-api-key header,
 * never in the URL, and no error carries the key or the upstream body.
 */
export const callGemini = async (call: GeminiCall): Promise<Result<unknown, UpstreamError>> => {
  try {
    const response = await fetch(`${API_BASE}/${encodeURIComponent(call.model)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': call.apiKey },
      body: requestBody(call),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return await readResult(response);
  } catch {
    return err('upstream');
  }
};
