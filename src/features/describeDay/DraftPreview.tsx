import type { JSX } from 'react';
import type { RoutineDraft } from '@/ai/parseRoutine/guard';
import { toHhmm } from '@/domain/shared/time';
import { KIND_LABELS, MODE_LABELS } from '@/domain/templates/labels';
import { en } from '@/i18n/en';
import { Button } from '@/ui/Button';
import { DataTable } from '@/ui/DataTable';

/** Shows the parsed draft for checking before it is used. */
export function DraftPreview(props: {
  readonly draft: RoutineDraft;
  readonly onAccept: () => void;
}): JSX.Element {
  const rows = props.draft.blocks.map((b) => [
    b.memberRef,
    KIND_LABELS.en[b.kind],
    `${toHhmm(b.start)}–${toHhmm(b.end)}`,
    b.mode ? MODE_LABELS.en[b.mode] : '—',
    b.distanceKm === undefined ? '—' : `${String(b.distanceKm)} km`,
  ]);
  return (
    <div className="flex flex-col gap-3">
      <DataTable
        caption={en.describe.preview}
        columns={['Who', 'Activity', 'Time', 'By', 'Distance']}
        rows={rows}
      />
      {props.draft.unparsed.length > 0 ? (
        <div className="text-sm">
          <p className="font-medium">{en.describe.unparsed}</p>
          <ul className="list-disc pl-5">
            {props.draft.unparsed.map((u) => (
              <li key={u}>{u}</li>
            ))}
          </ul>
        </div>
      ) : null}
      <Button variant="primary" onClick={props.onAccept}>
        {en.describe.use}
      </Button>
    </div>
  );
}
