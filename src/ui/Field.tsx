import { useId, type JSX, type ReactNode } from 'react';

export interface FieldControlProps {
  readonly id: string;
  readonly 'aria-describedby'?: string;
  readonly 'aria-invalid'?: boolean;
}

/** Label, optional hint and error, wired to the control by id (WCAG 1.3.1, 3.3.1). */
export function Field(props: {
  readonly label: ReactNode;
  readonly hint?: ReactNode;
  readonly error?: string | null;
  readonly children: (control: FieldControlProps) => ReactNode;
}): JSX.Element {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [props.hint ? hintId : null, props.error ? errorId : null]
    .filter(Boolean)
    .join(' ');
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {props.label}
      </label>
      {props.children({
        id,
        ...(describedBy ? { 'aria-describedby': describedBy } : {}),
        ...(props.error ? { 'aria-invalid': true } : {}),
      })}
      {props.hint ? (
        <p id={hintId} className="text-sm text-ink-muted">
          {props.hint}
        </p>
      ) : null}
      {props.error ? (
        <p id={errorId} className="text-sm font-medium text-danger">
          {props.error}
        </p>
      ) : null}
    </div>
  );
}

/** Shared input styling. */
export const INPUT_CLASS =
  'min-h-11 w-full rounded-lg border border-line bg-bg px-3 py-2 text-ink placeholder:text-ink-muted';
