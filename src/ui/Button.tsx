import type { ButtonHTMLAttributes, JSX } from 'react';
import { cx } from './cx';

type Variant = 'primary' | 'secondary' | 'ghost';

const VARIANTS: Readonly<Record<Variant, string>> = {
  primary: 'bg-accent text-accent-ink border-accent hover:opacity-90',
  secondary: 'bg-surface text-ink border-line hover:bg-surface-2',
  ghost: 'bg-transparent text-accent border-transparent underline underline-offset-2',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variant?: Variant;
}

/** Button with a 44 px minimum height (WCAG 2.5.8 target size). */
export function Button({
  variant = 'secondary',
  className,
  type = 'button',
  ...rest
}: Readonly<ButtonProps>): JSX.Element {
  return (
    <button
      type={type}
      className={cx(
        'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border px-4 py-2 font-medium disabled:cursor-not-allowed disabled:opacity-50',
        VARIANTS[variant],
        className,
      )}
      {...rest}
    />
  );
}
