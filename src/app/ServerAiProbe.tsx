import { useServerAi } from '@/features/ai/useServerAi';

/** Renders nothing; runs the one-off "does this site provide AI?" check inside the query provider. */
export function ServerAiProbe(): null {
  useServerAi();
  return null;
}
