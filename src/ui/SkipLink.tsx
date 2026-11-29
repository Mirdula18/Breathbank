import type { JSX } from 'react';

/** First focusable element: jumps past the header to the main content. */
export function SkipLink({
  target,
  label,
}: {
  readonly target: string;
  readonly label: string;
}): JSX.Element {
  return (
    <a
      href={`#${target}`}
      className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-bg focus:p-3"
    >
      {label}
    </a>
  );
}
