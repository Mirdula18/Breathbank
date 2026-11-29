import { useId, useState, type JSX } from 'react';
import { en } from '@/i18n/en';
import { useHouseholdStore } from '@/stores/household';
import { useLocationStore } from '@/stores/location';
import { useUiStore } from '@/stores/ui';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { DescribeDay } from '../describeDay/DescribeDay';
import { HouseholdEditor } from '../household/HouseholdEditor';
import { SamplePicker } from '../household/SamplePicker';
import { LocationPicker } from '../location/LocationPicker';

/** First screen: place, then a sample household, a hand-built one, or a described day. */
export function StartView(): JSX.Element {
  const titleId = useId();
  const [editing, setEditing] = useState(false);
  const hasPlace = useLocationStore((s) => s.place !== null);
  const hasMembers = useHouseholdStore((s) => s.members.length > 0);
  const setView = useUiStore((s) => s.setView);
  const toLedger = (): void => {
    setView('ledger');
  };
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">{en.start.title}</h1>
      <p>{en.start.intro}</p>
      <LocationPicker />
      <SamplePicker />
      <Card title={en.start.buildTitle} titleId={titleId}>
        <div className="flex flex-col gap-4">
          <Button
            onClick={() => {
              setEditing((e) => !e);
            }}
            aria-expanded={editing}
          >
            {hasMembers ? en.start.edit : en.start.build}
          </Button>
          {editing ? (
            <HouseholdEditor
              onDone={() => {
                setEditing(false);
              }}
            />
          ) : null}
          <DescribeDay onAccepted={toLedger} />
        </div>
      </Card>
      {hasMembers ? (
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="primary" disabled={!hasPlace} onClick={toLedger}>
            {en.start.continue}
          </Button>
          {hasPlace ? null : <p className="text-sm">{en.start.needPlace}</p>}
        </div>
      ) : null}
    </div>
  );
}
