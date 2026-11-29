import type * as ExplainRun from '@/ai/explainSwaps/run';
import type { RoutineDraft } from '@/ai/parseRoutine/guard';
import type * as RoutineRunModule from '@/ai/parseRoutine/run';
import type { Member } from '@/domain/household/types';

// The AI layer (prompts, JSON schemas, guards) is only downloaded when AI (site or own key) is used.

type ExplainModule = typeof ExplainRun;
type RoutineRun = (typeof RoutineRunModule)['runParseRoutine'];

let explainModule: Promise<ExplainModule> | null = null;

/** Lazily loads the swap-explanation task (once). */
export const loadExplain = (): Promise<ExplainModule> =>
  (explainModule ??= import('@/ai/explainSwaps/run'));

/** Lazily loads the routine-parsing task and its converter. */
export const loadRoutine = async (): Promise<{
  runParseRoutine: RoutineRun;
  draftToMembers: (draft: RoutineDraft) => Member[];
}> => {
  const [run, convert] = await Promise.all([
    import('@/ai/parseRoutine/run'),
    import('@/ai/parseRoutine/toHousehold'),
  ]);
  return { runParseRoutine: run.runParseRoutine, draftToMembers: convert.draftToMembers };
};

/** Clears cached AI explanations (after the key changes). Never downloads the AI chunk just to reset it. */
export const resetAi = (): void => {
  void explainModule?.then((m) => {
    m.resetExplainState();
  });
};
