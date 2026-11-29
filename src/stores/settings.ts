import * as z from 'zod/mini';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Language } from '@/domain/templates/labels';
import { DEFAULT_MODEL, MODELS, type ModelId } from '@/services/gemini/models';
import { validatedPersist } from './persist';

interface SettingsState {
  readonly language: Language;
  readonly model: ModelId;
  readonly rememberKey: boolean;
  setLanguage: (language: Language) => void;
  setModel: (model: ModelId) => void;
  setRememberKey: (remember: boolean) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      language: 'en',
      model: DEFAULT_MODEL,
      rememberKey: false,
      setLanguage: (language) => {
        set({ language });
      },
      setModel: (model) => {
        set({ model });
      },
      setRememberKey: (rememberKey) => {
        set({ rememberKey });
      },
    }),
    validatedPersist({
      name: 'settings',
      version: 1,
      schema: z.object({
        language: z.enum(['en', 'hi']),
        model: z.enum(MODELS),
        rememberKey: z.boolean(),
      }),
      pick: (s: SettingsState) => ({
        language: s.language,
        model: s.model,
        rememberKey: s.rememberKey,
      }),
    }),
  ),
);
