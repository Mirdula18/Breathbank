import type { JSX } from 'react';
import { en } from '@/i18n/en';

const time = (ms: number): string =>
  new Date(ms).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });

const forecastLabel = (iso: string | null): string => (iso ? `${iso.replace('T', ' ')} IST` : '—');

/** Source line, timestamps and the note that values are model estimates. */
export function DataSource(props: {
  readonly forecastHourIso: string | null;
  readonly fetchedAt: number;
  readonly isStale: boolean;
}): JSX.Element {
  return (
    <div className="mt-3 flex flex-col gap-1 text-sm text-ink-muted">
      <p>
        <strong className="text-ink">{en.source.line}</strong> · {en.source.forecastFor}:{' '}
        {forecastLabel(props.forecastHourIso)} · {en.source.fetched}: {time(props.fetchedAt)}
      </p>
      {props.isStale ? (
        <p role="status" className="font-semibold text-danger">
          {en.air.stale} {time(props.fetchedAt)}.
        </p>
      ) : null}
      <p>
        {en.source.honesty}{' '}
        <a
          href="https://airquality.cpcb.gov.in/AQI_India/"
          rel="noreferrer noopener"
          target="_blank"
        >
          {en.source.cpcbLink}
        </a>
      </p>
    </div>
  );
}
