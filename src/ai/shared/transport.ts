import type { Result } from '@/domain/shared/result';
import { generateJson, type GeminiError } from '@/services/gemini/client';
import type { ModelId } from '@/services/gemini/models';
import { generateViaProxy, type ProxyTask } from '@/services/gemini/proxy';

/** Who pays for the call: the user's own key (BYOK) or the key held by the site's server. */
export type AiAuth =
  { readonly mode: 'server' } | { readonly mode: 'key'; readonly apiKey: string };

/** One model call, cancellable. */
export type ModelCall = (signal?: AbortSignal) => Promise<Result<unknown, GeminiError>>;

export interface CallPlan {
  readonly auth: AiAuth;
  readonly model: ModelId;
  /** Used with the user's key: the full prompt goes straight to Google. */
  readonly prompt: { readonly system: string; readonly user: string; readonly jsonSchema: unknown };
  /** Used with the server key: data only; the server rebuilds the prompt itself. */
  readonly proxy: { readonly task: ProxyTask; readonly body: Readonly<Record<string, unknown>> };
}

/** Chooses the transport for a task. Both return raw JSON that the caller still guards. */
export const makeCall =
  (plan: CallPlan): ModelCall =>
  (signal) => {
    const withSignal = signal ? { signal } : {};
    if (plan.auth.mode === 'server') {
      return generateViaProxy({
        task: plan.proxy.task,
        body: { ...plan.proxy.body, model: plan.model },
        ...withSignal,
      });
    }
    return generateJson({
      apiKey: plan.auth.apiKey,
      model: plan.model,
      ...plan.prompt,
      ...withSignal,
    });
  };
