import { err, ok, type Result } from '@/domain/shared/result';
import type { GeminiError } from '@/services/gemini/client';
import { allowedNumbers, passesNumericGuard } from '../shared/numericGuard';
import type { ExplainContext } from './prompt';
import { ExplainResponseSchema } from './schema';

/** Validated AI text. Fields that failed a check are absent, so the UI uses templates for them. */
export interface ExplainText {
  readonly headline: string | null;
  readonly members: ReadonlyMap<string, string>;
  readonly swaps: ReadonlyMap<string, string>;
  /** Number of fields rejected by the guard (for dev diagnostics). */
  readonly rejected: number;
}

const keepValid = (
  items: readonly { id: string; text: string }[],
  check: { ids: ReadonlySet<string>; allowed: ReadonlySet<string> },
): { kept: Map<string, string>; rejected: number } => {
  const kept = new Map<string, string>();
  for (const item of items) {
    if (
      check.ids.has(item.id) &&
      !kept.has(item.id) &&
      passesNumericGuard(item.text, check.allowed)
    )
      kept.set(item.id, item.text);
  }
  return { kept, rejected: items.length - kept.size };
};

/** Schema check, id checks and the numeric guard (AI_DESIGN §5.3). */
export const guardExplain = (
  raw: unknown,
  ctx: ExplainContext,
): Result<ExplainText, GeminiError> => {
  const parsed = ExplainResponseSchema.safeParse(raw);
  if (!parsed.success) return err({ kind: 'bad-json' });
  const allowed = allowedNumbers(JSON.stringify(ctx));
  const swaps = keepValid(
    parsed.data.swaps.map((s) => ({ id: s.id, text: s.caveat ? `${s.why} ${s.caveat}` : s.why })),
    { ids: new Set(ctx.swaps.map((s) => s.id)), allowed },
  );
  const members = keepValid(
    parsed.data.members.map((m) => ({ id: m.id, text: m.summary })),
    { ids: new Set(ctx.members.map((m) => m.id)), allowed },
  );
  const headlineOk =
    passesNumericGuard(parsed.data.headline, allowed) && parsed.data.headline.trim() !== '';
  return ok({
    headline: headlineOk ? parsed.data.headline : null,
    members: members.kept,
    swaps: swaps.kept,
    rejected: swaps.rejected + members.rejected + (headlineOk ? 0 : 1),
  });
};
