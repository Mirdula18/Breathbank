// Live evaluation of the explainSwaps prompt against sample households.
// Usage: GEMINI_API_KEY=... npm run ai:eval   — the key is read from the shell, never from a file.
import { runExplainSwaps } from '../src/ai/explainSwaps/run';
import { hourlyIndex } from '../src/domain/aqi/hourlyIndex';
import { buildLedger } from '../src/domain/ledger/buildLedger';
import { round } from '../src/domain/shared/units';
import { generateSwaps } from '../src/domain/swaps/generateSwaps';
import { swapText } from '../src/domain/templates/swapText';
import { DEFAULT_MODEL } from '../src/services/gemini/models';
import { SAMPLE_HOUSEHOLDS } from '../src/features/household/samples';
import aq from '../tests/fixtures/aq-delhi-winter.synthetic.json' with { type: 'json' };

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.error('Set GEMINI_API_KEY in your shell to run the evaluation.');
  process.exit(1);
}

const outdoor = aq.hourly.pm2_5.slice(24, 48);
const hourly = hourlyIndex(outdoor);

for (const sample of SAMPLE_HOUSEHOLDS) {
  const scenario = { household: { members: sample.members }, home: sample.home };
  const base = buildLedger({ scenario, outdoor });
  const swaps = generateSwaps({ scenario, outdoor, hourly, base, nowMinute: 0 });
  const context = {
    language: 'en' as const,
    place: sample.place.name,
    air: {
      aqi: null,
      band: 'very_poor',
      dominant: 'pm25',
      pm25Now: null,
      cleanestHours: [],
      stillAirUntil: null,
    },
    members: base.members.map((m) => ({
      id: m.member.id,
      nickname: m.member.nickname,
      ageBand: m.member.ageBand,
      sensitive: false,
      doseUg: round(m.dose.doseUg),
      whoDayMultiple: round(m.dose.multiple, 1),
      biggestActivity: m.biggest?.block.kind ?? 'none',
    })),
    swaps: swaps.map((s) => ({
      id: s.id,
      kind: s.kind,
      memberIds: s.memberIds,
      title: swapText(s, { scenario, outdoor, hourly, language: 'en' }).title,
      doseSavedUg: round(s.impact.doseSavedUg),
      doseSavedPct: 0,
      co2SavedKg: round(s.impact.co2SavedKg, 1),
    })),
  };
  const started = Date.now();
  const result = await runExplainSwaps({
    auth: { mode: 'key', apiKey },
    model: DEFAULT_MODEL,
    context,
  });
  const ms = Date.now() - started;
  const summary = result.ok
    ? `kept ${String(result.value.swaps.size)}/${String(swaps.length)} swap texts, rejected ${String(result.value.rejected)}`
    : `error ${result.error.kind}`;
  console.log(`${sample.title.padEnd(30)} ${String(ms).padStart(6)} ms  ${summary}`);
  await new Promise((resolve) => setTimeout(resolve, 21_000));
}
