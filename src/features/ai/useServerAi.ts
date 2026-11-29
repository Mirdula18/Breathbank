import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { fetchAiStatus } from '@/services/gemini/proxy';
import { useUiStore } from '@/stores/ui';

/** Asks the site once per session whether it provides AI, and records the answer in the UI store. */
export function useServerAi(): void {
  const setServerAi = useUiStore((s) => s.setServerAi);
  const { data } = useQuery({
    queryKey: ['ai-status'],
    queryFn: ({ signal }) => fetchAiStatus(signal),
    staleTime: Infinity,
    gcTime: Infinity,
  });
  const enabled = data?.enabled ?? false;
  useEffect(() => {
    setServerAi(enabled);
  }, [enabled, setServerAi]);
}
