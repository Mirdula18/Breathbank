import type { JSX } from 'react';
import { en } from '@/i18n/en';
import { useHouseholdStore } from '@/stores/household';
import { useLocationStore } from '@/stores/location';
import { useUiStore, VIEWS, type View } from '@/stores/ui';
import { cx } from '@/ui/cx';

/** Primary navigation between views; plan views unlock once a place and household exist. */
export function Nav(): JSX.Element {
  const view = useUiStore((s) => s.view);
  const setView = useUiStore((s) => s.setView);
  const hasPlace = useLocationStore((s) => s.place !== null);
  const hasMembers = useHouseholdStore((s) => s.members.length > 0);
  const ready = hasPlace && hasMembers;
  const go = (next: View) => () => {
    setView(next);
    document.getElementById('main')?.focus();
  };
  return (
    <nav aria-label={en.app.nav} className="no-print">
      <ul className="flex flex-wrap gap-1">
        {VIEWS.map((v) => (
          <li key={v}>
            <button
              type="button"
              onClick={go(v)}
              disabled={v !== 'start' && !ready}
              aria-current={view === v ? 'page' : undefined}
              className={cx(
                'min-h-11 rounded-lg px-3 py-2 text-sm font-medium disabled:opacity-40',
                view === v ? 'bg-accent text-accent-ink' : 'hover:bg-surface-2',
              )}
            >
              {en.views[v]}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
