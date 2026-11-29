import { useState } from 'react';
import { en } from '@/i18n/en';
import { generateJson } from '@/services/gemini/client';
import { clearKey, looksLikeKey, setKey } from '@/services/gemini/keyStore';
import { useSettingsStore } from '@/stores/settings';
import { useUiStore } from '@/stores/ui';
import { resetAi } from '../ai/loadAi';

export interface KeyForm {
  readonly value: string;
  readonly setValue: (v: string) => void;
  readonly message: string | null;
  readonly checking: boolean;
  readonly submit: () => void;
  readonly forget: () => void;
}

/** Validates a key with a tiny request before keeping it; the key itself is never shown or logged. */
export function useKeyForm(): KeyForm {
  const [value, setValue] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const remember = useSettingsStore((s) => s.rememberKey);
  const model = useSettingsStore((s) => s.model);
  const refreshKey = useUiStore((s) => s.refreshKey);

  const submit = (): void => {
    const key = value.trim();
    if (!looksLikeKey(key)) {
      setMessage(en.settings.keyInvalid);
      return;
    }
    setChecking(true);
    void generateJson({
      apiKey: key,
      model,
      system: 'Reply with {"ok":true}.',
      user: 'ping',
      jsonSchema: { type: 'object' },
    }).then((result) => {
      setChecking(false);
      const rejected = !result.ok && result.error.kind === 'rejected';
      if (!rejected) {
        setKey(key, remember);
        resetAi();
        refreshKey();
        setValue('');
      }
      setMessage(rejected ? en.settings.keyRejected : en.settings.keySaved);
    });
  };

  const forget = (): void => {
    clearKey();
    resetAi();
    refreshKey();
    setMessage(null);
  };

  return { value, setValue, message, checking, submit, forget };
}
