import { DEFAULT_MODEL, MODELS } from '../src/services/gemini/models';
import type { Env } from './env';

const isKnownModel = (value: unknown): value is (typeof MODELS)[number] =>
  MODELS.some((m) => m === value);

/** The model the server uses when the browser does not pick one. */
export const serverModel = (env: Env): string => {
  const configured = env.GEMINI_MODEL?.trim() ?? '';
  return configured === '' ? DEFAULT_MODEL : configured;
};

/** The browser's model if it is on the allow-list, otherwise the server default. */
export const pickModel = (requested: unknown, env: Env): string =>
  isKnownModel(requested) ? requested : serverModel(env);
