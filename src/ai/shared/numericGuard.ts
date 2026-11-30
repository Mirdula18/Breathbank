// Source: docs/AI_DESIGN.md §5.1 — AI text may only contain numbers it was given.
const DEVANAGARI_DIGITS = '०१२३४५६७८९';

/** Numbers every explanation may use: PM2.5, PM10, WHO 15, 24 h, N95/N99. */
const ALWAYS_ALLOWED = ['2.5', '10', '15', '24', '95', '99'];

const normaliseDigits = (text: string): string =>
  text.replace(/[०-९]/g, (d) => String(DEVANAGARI_DIGITS.indexOf(d))).replace(/(\d),(?=\d)/g, '$1');

const canonical = (n: string): string => String(Number(n));

/** Every number written in a text, normalised ("1,234" → "1234", "०५" → "5"). */
export const numbersIn = (text: string): string[] =>
  (normaliseDigits(text).match(/\d+(?:\.\d+)?/g) ?? []).map(canonical);

/** The set of numbers allowed in model output: those in the context plus a few constants. */
export const allowedNumbers = (contextText: string): Set<string> => {
  const allowed = new Set(ALWAYS_ALLOWED);
  for (const n of numbersIn(contextText)) {
    const value = Number(n);
    allowed.add(n);
    allowed.add(canonical(value.toFixed(0)));
    allowed.add(canonical(value.toFixed(1)));
    if (value >= 13 && value <= 23 && Number.isInteger(value)) allowed.add(String(value - 12));
  }
  return allowed;
};

/** True when every number in `text` is in `allowed`. */
export const passesNumericGuard = (text: string, allowed: ReadonlySet<string>): boolean =>
  numbersIn(text).every((n) => allowed.has(n));
