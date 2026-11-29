import type { JSX } from 'react';
import { en } from '@/i18n/en';
import { useSettingsStore } from '@/stores/settings';
import { useUiStore } from '@/stores/ui';
import { Button } from '@/ui/Button';
import { Field, INPUT_CLASS } from '@/ui/Field';
import { useKeyForm, type KeyForm } from './useKeyForm';

function RememberToggle(): JSX.Element {
  const remember = useSettingsStore((s) => s.rememberKey);
  const setRemember = useSettingsStore((s) => s.setRememberKey);
  return (
    <label className="flex min-h-11 items-center gap-2 text-sm">
      <input
        type="checkbox"
        className="h-5 w-5"
        checked={remember}
        onChange={(e) => {
          setRemember(e.target.checked);
        }}
      />
      {en.settings.remember}
    </label>
  );
}

function KeyFormView({
  form,
  hasKey,
}: {
  readonly form: KeyForm;
  readonly hasKey: boolean;
}): JSX.Element {
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        form.submit();
      }}
    >
      <Field label={en.settings.keyLabel} hint={en.settings.keyHint}>
        {(control) => (
          <input
            {...control}
            type="password"
            autoComplete="off"
            spellCheck={false}
            maxLength={80}
            value={form.value}
            onChange={(e) => {
              form.setValue(e.target.value);
            }}
            className={INPUT_CLASS}
          />
        )}
      </Field>
      <RememberToggle />
      <div className="flex flex-wrap gap-2">
        <Button
          type="submit"
          variant="primary"
          disabled={form.checking || form.value.trim() === ''}
        >
          {form.checking ? en.settings.checking : en.settings.saveKey}
        </Button>
        {hasKey ? <Button onClick={form.forget}>{en.settings.forget}</Button> : null}
      </div>
    </form>
  );
}

/** Bring-your-own-key form (SECURITY.md §3). */
export function KeySection(): JSX.Element {
  const form = useKeyForm();
  const hasKey = useUiStore((s) => s.hasKey);
  return (
    <section aria-labelledby="key-title" className="flex flex-col gap-3">
      <h3 id="key-title" className="font-semibold">
        {en.settings.keyTitle}
      </h3>
      <p className="text-sm">{en.settings.keyIntro}</p>
      <KeyFormView form={form} hasKey={hasKey} />
      <p role="status" className="text-sm font-medium">
        {form.message}
      </p>
    </section>
  );
}
