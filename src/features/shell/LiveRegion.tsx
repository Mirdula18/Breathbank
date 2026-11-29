import type { JSX } from 'react';
import { useUiStore } from '@/stores/ui';

/** Polite live region for status messages (WCAG 4.1.3). */
export function LiveRegion(): JSX.Element {
  const message = useUiStore((s) => s.announcement);
  return (
    <p role="status" aria-live="polite" className="sr-only">
      {message}
    </p>
  );
}
