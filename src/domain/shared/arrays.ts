/** Element at index; throws RangeError for out-of-range access (a programming error). */
export const at = <T>(items: readonly T[], index: number): T => {
  const value = items[index];
  if (value === undefined) throw new RangeError(`Index ${String(index)} out of range`);
  return value;
};

/** Array of `length` items produced by `make(index)`. */
export const times = <T>(length: number, make: (index: number) => T): T[] =>
  Array.from({ length }, (_, index) => make(index));
