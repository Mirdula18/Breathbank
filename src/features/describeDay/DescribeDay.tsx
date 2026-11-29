import { useId, type JSX } from 'react';
import { en } from '@/i18n/en';
import { useUiStore } from '@/stores/ui';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { Field, INPUT_CLASS } from '@/ui/Field';
import { useAiAuth } from '../ai/aiAuth';
import { DraftPreview } from './DraftPreview';
import { useDescribeDay, type DescribeDay as Model } from './useDescribeDay';

function DescribeForm({ d }: { readonly d: Model }): JSX.Element {
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        d.submit();
      }}
    >
      <Field label={en.describe.label} hint={en.describe.hint}>
        {(control) => (
          <textarea
            {...control}
            rows={4}
            maxLength={d.max}
            value={d.text}
            onChange={(e) => {
              d.setText(e.target.value);
            }}
            className={INPUT_CLASS}
          />
        )}
      </Field>
      <Button
        type="submit"
        variant="primary"
        disabled={d.status === 'working' || d.text.trim() === ''}
      >
        {d.status === 'working' ? en.describe.working : en.describe.submit}
      </Button>
    </form>
  );
}

function NeedKey(): JSX.Element {
  const openSettings = useUiStore((s) => s.setSettingsOpen);
  return (
    <>
      <p className="mb-2 text-sm">{en.describe.needKey}</p>
      <Button
        onClick={() => {
          openSettings(true);
        }}
      >
        {en.settings.open}
      </Button>
    </>
  );
}

/** Optional AI entry: describe the household's day in plain words (needs the site's AI or the user's own Gemini key). */
export function DescribeDay({ onAccepted }: { readonly onAccepted: () => void }): JSX.Element {
  const titleId = useId();
  const auth = useAiAuth();
  const d = useDescribeDay(onAccepted);
  return (
    <Card title={en.describe.title} titleId={titleId} level={3}>
      {auth ? <DescribeForm d={d} /> : <NeedKey />}
      <div role="status" className="mt-3">
        {d.status === 'error' ? (
          <p className="text-sm font-medium text-danger">{en.describe.error}</p>
        ) : null}
      </div>
      {d.status === 'preview' && d.draft ? (
        <DraftPreview draft={d.draft} onAccept={d.accept} />
      ) : null}
    </Card>
  );
}
