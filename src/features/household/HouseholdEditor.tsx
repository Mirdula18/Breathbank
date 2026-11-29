import { useId, type JSX } from 'react';
import { en } from '@/i18n/en';
import { useUiStore } from '@/stores/ui';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { MemberEditor } from './MemberEditor';
import { useHouseholdDraft } from './useHouseholdDraft';

/** Build or edit the household by hand. */
export function HouseholdEditor({ onDone }: { readonly onDone: () => void }): JSX.Element {
  const titleId = useId();
  const draft = useHouseholdDraft();
  const announce = useUiStore((s) => s.announce);
  const save = (): void => {
    if (draft.save()) {
      announce('Household saved.');
      onDone();
    }
  };
  return (
    <Card title={en.household.title} titleId={titleId}>
      <div className="flex flex-col gap-4">
        {draft.members.map((member, i) => (
          <MemberEditor
            key={member.id}
            member={member}
            index={i}
            error={draft.errors.get(member.id) ?? null}
            onChange={draft.update}
            onRemove={() => {
              draft.remove(member.id);
            }}
          />
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button onClick={draft.add} disabled={!draft.canAdd}>
          {en.household.add}
        </Button>
        <Button variant="primary" onClick={save} disabled={draft.members.length === 0}>
          {en.household.save}
        </Button>
      </div>
    </Card>
  );
}
