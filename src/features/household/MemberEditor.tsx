import { useId, type JSX } from 'react';
import type { Block, Member } from '@/domain/household/types';
import { makeBlock } from '@/domain/routine/makeBlock';
import { en } from '@/i18n/en';
import { Button } from '@/ui/Button';
import { BlockEditor } from './BlockEditor';
import { MemberFields } from './MemberFields';
import { newId } from './options';

const NEW_ACTIVITY_START = 17 * 60;

function ActivityList(props: {
  readonly blocks: readonly Block[];
  readonly onChange: (blocks: readonly Block[]) => void;
}): JSX.Element {
  return (
    <>
      {props.blocks.map((block, i) => (
        <BlockEditor
          key={block.id}
          block={block}
          index={i}
          onChange={(next) => {
            props.onChange(props.blocks.map((b) => (b.id === next.id ? next : b)));
          }}
          onRemove={() => {
            props.onChange(props.blocks.filter((b) => b.id !== block.id));
          }}
        />
      ))}
    </>
  );
}

/** One household member: details plus their list of activities. */
export function MemberEditor(props: {
  readonly member: Member;
  readonly index: number;
  readonly error: string | null;
  readonly onChange: (m: Member) => void;
  readonly onRemove: () => void;
}): JSX.Element {
  const titleId = useId();
  const { member } = props;
  const setBlocks = (blocks: readonly Block[]): void => {
    props.onChange({ ...member, blocks });
  };
  const addBlock = (): void => {
    setBlocks([
      ...member.blocks,
      makeBlock({
        id: newId('act'),
        kind: 'walk',
        start: NEW_ACTIVITY_START,
        end: NEW_ACTIVITY_START + 30,
      }),
    ]);
  };
  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-3 rounded-xl border border-line bg-bg p-4"
    >
      <h3 id={titleId} className="font-semibold">
        {en.household.member} {props.index + 1}: {member.nickname || '—'}
      </h3>
      <MemberFields member={member} onChange={props.onChange} />
      <h4 className="text-sm font-semibold">{en.household.activities}</h4>
      <ActivityList blocks={member.blocks} onChange={setBlocks} />
      {props.error ? (
        <p role="alert" className="text-sm font-medium text-danger">
          {props.error}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button onClick={addBlock}>{en.household.addActivity}</Button>
        <Button variant="ghost" onClick={props.onRemove}>
          {en.household.remove}{' '}
          {member.nickname || `${en.household.member} ${String(props.index + 1)}`}
        </Button>
      </div>
    </section>
  );
}
