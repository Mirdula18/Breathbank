// Bring-your-own-key storage (SECURITY.md §3): memory by default, sessionStorage only on opt-in.
const SESSION_KEY = 'breathbank.geminiKey';
const KEY_FORMAT = /^[A-Za-z0-9_-]{30,60}$/;

let memoryKey: string | null = null;

const session = (): Storage | null => {
  try {
    return globalThis.sessionStorage;
  } catch {
    return null;
  }
};

/** True when a string looks like a Gemini API key (format only, not validity). */
export const looksLikeKey = (value: string): boolean => KEY_FORMAT.test(value.trim());

/** Stores the key in memory, and in this tab's sessionStorage when `remember` is true. */
export const setKey = (value: string, remember: boolean): void => {
  memoryKey = value.trim();
  const store = session();
  if (remember) store?.setItem(SESSION_KEY, memoryKey);
  else store?.removeItem(SESSION_KEY);
};

/** The current key, restoring it from sessionStorage after a reload if it was remembered. */
export const getKey = (): string | null => {
  memoryKey ??= session()?.getItem(SESSION_KEY) ?? null;
  return memoryKey;
};

/** Forgets the key everywhere. */
export const clearKey = (): void => {
  memoryKey = null;
  session()?.removeItem(SESSION_KEY);
};

/** Replaces every occurrence of the key in a message (for errors shown or logged). */
export const redactKey = (message: string, key: string | null = memoryKey): string =>
  key ? message.split(key).join('[redacted]') : message;
