import type { JSX } from 'react';
import { en } from '@/i18n/en';

/** Data attribution and disclaimer, on every screen. */
export function Footer(): JSX.Element {
  return (
    <footer className="mt-10 border-t border-line px-4 py-6 text-sm text-ink-muted">
      <div className="mx-auto flex max-w-5xl flex-col gap-2">
        <p>
          {en.source.attribution}{' '}
          <a href="https://open-meteo.com/" rel="noreferrer noopener" target="_blank">
            Open-Meteo.com
          </a>
        </p>
        <p>{en.app.disclaimer}</p>
      </div>
    </footer>
  );
}
