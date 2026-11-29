import type * as ExplainRun from '@/ai/explainSwaps/run';
import type { RoutineDraft } from '@/ai/parseRoutine/guard';
import type * as RoutineRunModule from '@/ai/parseRoutine/run';
import type { Member } from '@/domain/household/types';

// The AI layer (prompts, JSON schemas, guards) is only downloaded when a Gemini key is used.

type ExplainModule = typeof ExplainRun;
type RoutineRun = (typeof RoutineRunModule)['runParseRoutine'];

/** Lazily loads the swap-explanation task. */
export const loadExplain = (): Promise<ExplainModule> => import('@/ai/explainSwaps/run');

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

/** Clears cached AI explanations (after the key changes). */
export const resetAi = (): void => {
  void loadExplain().then((m) => {
    m.resetExplainState();
  });
};
