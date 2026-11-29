// Source: docs/AI_DESIGN.md §2. Re-check Google's models page before each submission.
export const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const QUALITY_MODEL = 'gemini-3.8-flash';
export const MODELS = [DEFAULT_MODEL, QUALITY_MODEL] as const;
export type ModelId = (typeof MODELS)[number];
