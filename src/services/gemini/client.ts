import { err, ok, type Result } from '@/domain/shared/result';
import type { ModelId } from './models';

type GeminiErrorKind = 'rejected' | 'rate-limited' | 'network' | 'empty' | 'bad-json' | 'aborted';

export interface GeminiError {
  readonly kind: GeminiErrorKind;
}

export interface GenerateJsonRequest {
  readonly apiKey: string;
  readonly model: ModelId;
  readonly system: string;
  readonly user: string;
  readonly jsonSchema: unknown;
  readonly signal?: AbortSignal;
}

const TIMEOUT_MS = 20_000;
const STATUS_KIND: Readonly<Record<number, GeminiErrorKind>> = {
  400: 'rejected',
  401: 'rejected',
  403: 'rejected',
  429: 'rate-limited',
};

const classify = (cause: unknown, signal?: AbortSignal): GeminiError => {
  if (signal?.aborted) return { kind: 'aborted' };
  const status =
    typeof cause === 'object' && cause !== null && 'status' in cause ? Number(cause.status) : 0;
  return { kind: STATUS_KIND[status] ?? 'network' };
};

const parseJson = (text: string | undefined): Result<unknown, GeminiError> => {
  if (!text) return err({ kind: 'empty' });
  try {
    return ok(JSON.parse(text) as unknown);
  } catch {
    return err({ kind: 'bad-json' });
  }
};

/**
 * Calls Gemini for a JSON response. The SDK is loaded on first use only, so users without
 * a key never download it. The key is sent by the SDK in a request header, never in a URL.
 */
export const generateJson = async (
  request: GenerateJsonRequest,
): Promise<Result<unknown, GeminiError>> => {
  const signal = request.signal
    ? AbortSignal.any([request.signal, AbortSignal.timeout(TIMEOUT_MS)])
    : AbortSignal.timeout(TIMEOUT_MS);
  try {
    const { GoogleGenAI } = await import('@google/genai');
    const ai = new GoogleGenAI({ apiKey: request.apiKey });
    const response = await ai.models.generateContent({
      model: request.model,
      contents: request.user,
      config: {
        systemInstruction: request.system,
        responseMimeType: 'application/json',
        responseJsonSchema: request.jsonSchema,
        temperature: 0.3,
        maxOutputTokens: 1200,
        abortSignal: signal,
      },
    });
    return parseJson(response.text);
  } catch (cause) {
    return err(classify(cause, request.signal));
  }
};
