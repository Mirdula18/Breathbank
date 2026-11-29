import { useId, type JSX } from 'react';
import { en } from '@/i18n/en';
import { useHouseholdStore } from '@/stores/household';
import { useLocationStore } from '@/stores/location';
import { useSwapStore } from '@/stores/swaps';
import { useUiStore } from '@/stores/ui';
import { Card } from '@/ui/Card';
import type { SampleHousehold } from './sampleKit';
import { SAMPLE_HOUSEHOLDS } from './samples';

/** One-click sample households for evaluators (TEST_SCENARIOS S1–S7). */
export function SamplePicker(): JSX.Element {
  const titleId = useId();
  const load = useHouseholdStore((s) => s.load);
  const active = useHouseholdStore((s) => s.sampleId);
  const setPlace = useLocationStore((s) => s.setPlace);
  const clearSwaps = useSwapStore((s) => s.clear);
  const { setView, announce } = useUiStore.getState();

  const choose = (sample: SampleHousehold): void => {
    load({ members: sample.members, home: sample.home, sampleId: sample.id });
    setPlace(sample.place);
    clearSwaps();
    announce(`Loaded ${sample.title}.`);
    setView('ledger');
  };

  return (
    <Card title={en.start.samplesTitle} titleId={titleId}>
      <p className="mb-3 text-sm text-ink-muted">{en.start.samplesHint}</p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {SAMPLE_HOUSEHOLDS.map((s) => (
          <li key={s.id}>
            <button
              type="button"
              aria-pressed={active === s.id}
              onClick={() => {
                choose(s);
              }}
              className="flex min-h-11 w-full flex-col items-start rounded-lg border border-line bg-bg px-3 py-2 text-left hover:bg-surface-2 aria-pressed:border-accent"
            >
              <span className="font-semibold">{s.title}</span>
              <span className="text-sm text-ink-muted">
                {s.persona} · {s.members.length} {s.members.length === 1 ? 'person' : 'people'}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}
