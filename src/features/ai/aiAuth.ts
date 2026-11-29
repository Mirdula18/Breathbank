import { useMemo } from 'react';
import type { AiAuth } from '@/ai/shared/transport';
import { getKey } from '@/services/gemini/keyStore';
import { useUiStore } from '@/stores/ui';

/** The user's own key first, then the site's server key, else no AI (built-in templates). */
export function useAiAuth(): AiAuth | null {
  const hasKey = useUiStore((s) => s.hasKey);
  const serverAi = useUiStore((s) => s.serverAi);
  const apiKey = hasKey ? getKey() : null;
  return useMemo((): AiAuth | null => {
    if (apiKey) return { mode: 'key', apiKey };
    return serverAi ? { mode: 'server' } : null;
  }, [apiKey, serverAi]);
}
