// Source: docs/AI_DESIGN.md §6 — strip control and invisible format characters
// (incl. zero-width and bidi overrides), collapse whitespace, cap length.

/** Cleans user free text before it is sent to a model. */
export const sanitize = (text: string, maxLength: number): string =>
  text
    .normalize('NFC')
    .replace(/[\t\n\r]+/g, ' ')
    .replace(/[\p{Cc}\p{Cf}]/gu, '')
    .replace(/ {2,}/g, ' ')
    .trim()
    .slice(0, maxLength);

const TAG = /<\/?[a-z_]+>/gi;

/**
 * Removes our delimiter tags so user text cannot close or open a data block.
 * Repeats until nothing changes, so nested input such as `<<a>b>` cannot rebuild a tag.
 */
export const stripTags = (text: string): string => {
  let result = text;
  let previous: string;
  do {
    previous = result;
    result = result.replace(TAG, '');
  } while (result !== previous);
  return result;
};
