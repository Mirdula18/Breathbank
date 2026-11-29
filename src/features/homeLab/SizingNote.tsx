import type { JSX } from 'react';
import { purifierCheck } from '@/domain/homeAir/purifierSizing';
import type { Home } from '@/domain/household/types';
import { round } from '@/domain/shared/units';
import { en } from '@/i18n/en';

const ratio = (
  indoor: readonly (number | null)[],
  outdoor: readonly (number | null)[],
): number | null => {
  const pairs = indoor.flatMap((v, h) => {
    const o = outdoor[h] ?? null;
    return v !== null && o !== null && o > 0 ? [v / o] : [];
  });
  return pairs.length === 0 ? null : pairs.reduce((a, b) => a + b, 0) / pairs.length;
};

/** Purifier sizing (⅔ rule), purifier air changes and the indoor/outdoor ratio. */
export function SizingNote(props: {
  readonly home: Home;
  readonly indoor: readonly (number | null)[];
  readonly outdoor: readonly (number | null)[];
}): JSX.Element {
  const check = purifierCheck(props.home);
  const io = ratio(props.indoor, props.outdoor);
  const required = `${String(round(check.requiredCfm))} CFM (${String(round(check.requiredCfm * 1.699))} m³/h)`;
  return (
    <ul className="flex flex-col gap-1 text-sm">
      {!check.hasPurifier ? (
        <li>
          {en.home.sizingNone} {required}.
        </li>
      ) : null}
      {check.hasPurifier && check.passes ? (
        <li className="font-medium text-ok">
          ✓ {en.home.sizingPass} ({required}).
        </li>
      ) : null}
      {check.hasPurifier && !check.passes ? (
        <li className="font-medium text-danger">
          {en.home.sizingShort} {String(round(check.shortByCfm))} CFM (needs {required}).
        </li>
      ) : null}
      {check.hasPurifier ? (
        <li>
          {en.home.ach}: {round(check.ach, 1).toFixed(1)}
        </li>
      ) : null}
      {io === null ? null : (
        <li>
          {en.home.ratio}: {round(io, 2).toFixed(2)}
        </li>
      )}
    </ul>
  );
}
