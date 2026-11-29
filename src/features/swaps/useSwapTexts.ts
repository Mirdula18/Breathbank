import { useEffect, useMemo, useState } from 'react';
import type { ExplainText } from '@/ai/explainSwaps/guard';
import type { Language } from '@/domain/templates/labels';
import { swapText } from '@/domain/templates/swapText';
import type { SwapText } from '@/domain/templates/swapTextEn';
import { getKey } from '@/services/gemini/keyStore';
import { useLocationStore } from '@/stores/location';
import { useSettingsStore } from '@/stores/settings';
import { useUiStore } from '@/stores/ui';
import { loadExplain } from '../ai/loadAi';
import type { Plan } from '../plan/buildPlan';
import { buildExplainContext } from './explainContext';

export type AiStatus = 'off' | 'pending' | 'ai' | 'failed' | 'cooldown';

export interface SwapTexts {
  readonly texts: ReadonlyMap<string, SwapText & { readonly fromAi: boolean }>;
  readonly headline: string | null;
  readonly status: AiStatus;
}

interface AiState {
  readonly text: ExplainText | null;
  readonly status: AiStatus;
}

const DEBOUNCE_MS = 1500;
const OFF: AiState = { text: null, status: 'off' };

const merge = (templates: ReadonlyMap<string, SwapText>, ai: ExplainText | null) =>
  new Map(
    [...templates].map(([id, t]) => {
      const why = ai?.swaps.get(id);
      return [id, { title: t.title, why: why ?? t.why, fromAi: why !== undefined }];
    }),
  );

/** Debounced, cancellable Gemini explanation for the current plan (only with a key). */
function useAiExplain(input: {
  readonly plan: Plan;
  readonly language: Language;
  readonly templates: ReadonlyMap<string, SwapText>;
}): AiState {
  const { plan, language, templates } = input;
  const model = useSettingsStore((s) => s.model);
  const hasKey = useUiStore((s) => s.hasKey);
  const place = useLocationStore((s) => s.place?.name ?? '');
  const [ai, setAi] = useState<AiState>(OFF);
  useEffect(() => {
    const key = getKey();
    if (!hasKey || !key || plan.swaps.length === 0) {
      setAi(OFF);
      return;
    }
    const controller = new AbortController();
    setAi((prev) => ({ text: prev.text, status: 'pending' }));
    const context = buildExplainContext({ plan, place, language, texts: templates });
    const timer = setTimeout(() => {
      void loadExplain()
        .then(({ runExplainSwaps }) =>
          runExplainSwaps({ apiKey: key, model, context, signal: controller.signal }),
        )
        .then((result) => {
          if (controller.signal.aborted) return;
          setAi(
            result.ok
              ? { text: result.value, status: 'ai' }
              : { text: null, status: result.error.kind === 'cooldown' ? 'cooldown' : 'failed' },
          );
        });
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [hasKey, plan, place, language, model, templates]);
  return ai;
}

/** Template text for every swap, upgraded with validated Gemini text when a key is set. */
export function useSwapTexts(plan: Plan): SwapTexts {
  const language = useSettingsStore((s) => s.language);
  const templates = useMemo(
    () =>
      new Map(
        plan.swaps.map((s) => [
          s.id,
          swapText(s, {
            scenario: plan.scenario,
            outdoor: plan.outdoor,
            hourly: plan.hourly,
            language,
          }),
        ]),
      ),
    [plan, language],
  );
  const ai = useAiExplain({ plan, language, templates });
  return {
    texts: merge(templates, ai.text),
    headline: ai.text?.headline ?? null,
    status: ai.status,
  };
}
