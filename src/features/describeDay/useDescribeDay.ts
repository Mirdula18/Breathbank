import { useState } from 'react';
import type { RoutineDraft } from '@/ai/parseRoutine/guard';
import { DESCRIPTION_MAX } from '@/ai/parseRoutine/limits';
import { getKey } from '@/services/gemini/keyStore';
import { useHouseholdStore } from '@/stores/household';
import { useSettingsStore } from '@/stores/settings';
import { useSwapStore } from '@/stores/swaps';
import { loadRoutine } from '../ai/loadAi';

type DescribeStatus = 'idle' | 'working' | 'preview' | 'error';

export interface DescribeDay {
  readonly text: string;
  readonly setText: (t: string) => void;
  readonly status: DescribeStatus;
  readonly draft: RoutineDraft | null;
  readonly submit: () => void;
  readonly accept: () => void;
  readonly max: number;
}

/** Plain words → validated draft → user confirms → household. Never applied automatically. */
export function useDescribeDay(onAccepted: () => void): DescribeDay {
  const [text, setText] = useState('');
  const [status, setStatus] = useState<DescribeStatus>('idle');
  const [draft, setDraft] = useState<RoutineDraft | null>(null);
  const model = useSettingsStore((s) => s.model);
  const home = useHouseholdStore((s) => s.home);
  const load = useHouseholdStore((s) => s.load);
  const clearSwaps = useSwapStore((s) => s.clear);
  return {
    text,
    setText,
    status,
    draft,
    max: DESCRIPTION_MAX,
    submit: () => {
      const key = getKey();
      if (!key || text.trim() === '') return;
      setStatus('working');
      void loadRoutine()
        .then(({ runParseRoutine }) => runParseRoutine({ apiKey: key, model, description: text }))
        .then((result) => {
          setDraft(result.ok ? result.value : null);
          setStatus(result.ok && result.value.members.length > 0 ? 'preview' : 'error');
        });
    },
    accept: () => {
      if (!draft) return;
      void loadRoutine().then(({ draftToMembers }) => {
        load({ members: draftToMembers(draft), home, sampleId: null });
        clearSwaps();
        onAccepted();
      });
    },
  };
}
