import type { JSX } from 'react';
import type { Language } from '@/domain/templates/labels';
import { en } from '@/i18n/en';
import { MODELS, type ModelId } from '@/services/gemini/models';
import { useSettingsStore } from '@/stores/settings';
import { Field, INPUT_CLASS } from '@/ui/Field';

const LANGUAGES: readonly { value: Language; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'हिन्दी (Hindi)' },
];

/** Explanation language and Gemini model. */
export function PreferencesSection(): JSX.Element {
  const { language, model, setLanguage, setModel } = useSettingsStore();
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label={en.settings.language}>
        {(control) => (
          <select
            {...control}
            className={INPUT_CLASS}
            value={language}
            onChange={(e) => {
              setLanguage(e.target.value as Language);
            }}
          >
            {LANGUAGES.map((l) => (
              <option key={l.value} value={l.value} lang={l.value}>
                {l.label}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field label={en.settings.model}>
        {(control) => (
          <select
            {...control}
            className={INPUT_CLASS}
            value={model}
            onChange={(e) => {
              setModel(e.target.value as ModelId);
            }}
          >
            {MODELS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        )}
      </Field>
    </div>
  );
}
