import type { JSX, ReactNode } from 'react';
import { cx } from './cx';

/** A titled section card. `as` chooses the landmark element. */
export function Card(props: {
  readonly title?: ReactNode;
  readonly titleId?: string;
  readonly level?: 2 | 3;
  readonly children: ReactNode;
  readonly className?: string;
}): JSX.Element {
  const Heading = props.level === 3 ? 'h3' : 'h2';
  return (
    <section
      aria-labelledby={props.titleId}
      className={cx('rounded-xl border border-line bg-surface p-4 sm:p-5', props.className)}
    >
      {props.title ? (
        <Heading id={props.titleId} className="mb-3 text-lg font-semibold">
          {props.title}
        </Heading>
      ) : null}
      {props.children}
    </section>
  );
}
