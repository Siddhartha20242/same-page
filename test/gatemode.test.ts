import test from 'node:test';
import assert from 'node:assert/strict';
import { applyGateMode, toGateMode } from '../src/gate.ts';
import { buildPilotReport, pilotRuleCounts } from '../src/pilotReport.ts';
import { loadImpact } from '../src/impact.ts';
import { markFinding, loadReviewCounts } from '../src/review.ts';
import { bump } from '../src/metrics.ts';

const mem = () => { const m = new Map<string, unknown>(); return { get: async (k: string) => m.get(k), set: async (k: string, v: unknown) => { m.set(k, v); } }; };

test('watch mode allows every transition and says it would have refused; enforce is the default and refuses', () => {
  const refuse = { result: false, errorMessage: 'blocked', basis: 'live' as const };
  const allow = { result: true, basis: 'live' as const };
  assert.deepEqual(applyGateMode(refuse, 'watch'), { result: true, watched: true });
  assert.deepEqual(applyGateMode(refuse, 'enforce'), { result: false, errorMessage: 'blocked', watched: false });
  assert.deepEqual(applyGateMode(allow, 'watch'), { result: true, watched: false });
  assert.equal(toGateMode(undefined), 'enforce');
  assert.equal(toGateMode('nonsense'), 'enforce');
  assert.equal(toGateMode('watch'), 'watch');
});

test('the impact line and the pilot report carry the watch-only count, per-rule marks and the caveats, and no page text or keys', async () => {
  const s = mem();
  await bump(s, 'seen', 4); await bump(s, 'gateWouldBlock', 3);
  await markFinding(s, { id: 'a', ruleId: 'R1_VERSION_MISMATCH', verdict: 'real' });
  await markFinding(s, { id: 'b', ruleId: 'R1_VERSION_MISMATCH', verdict: 'false' });
  const impact = await loadImpact(s as never);
  assert.match(impact.line, /3 would have been refused in watch-only mode/);
  const reviews = await loadReviewCounts(s);
  const text = buildPilotReport({ impact, reviews, seenByRule: { R1_VERSION_MISMATCH: 4 }, gateMode: 'watch', customRules: 2, on: '2026-11-06' });
  assert.match(text, /Gate: watch only; transitions refused: 0; would have been refused in watch-only mode: 3/);
  assert.match(text, /R1 Stale version: 1 real, 1 false alarm, 2 undecided; precision 50\.0% \(sample under 10 — not a measurement\)/);
  assert.match(text, /Recall is unavailable/);
  assert.match(text, /Fewer than 10 marked findings for a rule is not a measurement/);
  assert.match(text, /Time saved: not stated\./);
  assert.doesNotMatch(text, /PAY-\d|acct-|https?:/);
});

test('per-rule pilot counts clamp the denominator to reviewed marks and calculate precision only from decided findings', () => {
  const [r1] = pilotRuleCounts({ R1_VERSION_MISMATCH: 12 }, { R1_VERSION_MISMATCH: { real: 8, false: 2 } });
  assert.deepEqual([r1!.real, r1!.falseAlarm, r1!.undecided, r1!.sampleSize, r1!.precision], [8, 2, 2, 10, 0.8]);
  const r2 = pilotRuleCounts({}, { R2_DEPRECATED_DECISION_ACTIVE_WORK: { real: 1, false: 1 } }).find((r) => r.ruleId === 'R2_DEPRECATED_DECISION_ACTIVE_WORK')!;
  assert.deepEqual([r2.undecided, r2.sampleSize, r2.precision], [0, 2, 0.5]);
});
