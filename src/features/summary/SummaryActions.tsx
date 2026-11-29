import type { JSX } from 'react';
import { en } from '@/i18n/en';
import { useUiStore } from '@/stores/ui';
import { Button } from '@/ui/Button';

const download = (content: string, filename: string): void => {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/calendar;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

/** Copy, share, calendar export and print. */
export function SummaryActions(props: {
  readonly text: string;
  readonly ics: string | null;
  readonly date: string;
}): JSX.Element {
  const announce = useUiStore((s) => s.announce);
  const canShare = typeof navigator.share === 'function';
  return (
    <div className="no-print flex flex-wrap gap-2">
      <Button
        onClick={() => {
          void navigator.clipboard.writeText(props.text).then(() => {
            announce(en.summary.copied);
          });
        }}
      >
        {en.summary.copy}
      </Button>
      {canShare ? (
        <Button
          onClick={() => {
            void navigator.share({ title: 'Breathbank', text: props.text }).catch(() => undefined);
          }}
        >
          {en.summary.share}
        </Button>
      ) : null}
      {props.ics ? (
        <Button
          onClick={() => {
            download(props.ics ?? '', `breathbank-${props.date}.ics`);
          }}
        >
          {en.summary.ics}
        </Button>
      ) : null}
      <Button
        onClick={() => {
          window.print();
        }}
      >
        {en.summary.print}
      </Button>
    </div>
  );
}
