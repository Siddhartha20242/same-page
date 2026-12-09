import type { Impact } from './impact.ts';
import type { ReviewCounts } from './review.ts';
import { RULE_CATALOG } from './ruleCatalog.ts';

// A plain-text report a pilot team can paste into a message: what Same Page found on their site and what they said about it.
// Counts only. No page text, titles, work item keys or names. It repeats the caveats so the numbers cannot be quoted without them.

export interface PilotInput { impact: Impact; reviews: ReviewCounts; seenByRule: Record<string, number>; gateMode: 'enforce' | 'watch'; customRules: number; on: string }

export interface PilotRuleCounts { ruleId: string; short: string; name: string; real: number; falseAlarm: number; undecided: number; sampleSize: number; precision: number | null }

export function pilotRuleCounts(seenByRule: Record<string, number>, reviews: ReviewCounts): PilotRuleCounts[] {
  return RULE_CATALOG.map((r) => {
    const real = Math.max(0, Math.floor(Number(reviews[r.ruleId]?.real) || 0));
    const falseAlarm = Math.max(0, Math.floor(Number(reviews[r.ruleId]?.false) || 0));
    const seen = Math.max(real + falseAlarm, Math.floor(Number(seenByRule[r.ruleId]) || 0));
    const sampleSize = real + falseAlarm;
    return { ruleId: r.ruleId, short: r.short, name: r.name, real, falseAlarm, undecided: seen - sampleSize, sampleSize, precision: sampleSize ? real / sampleSize : null };
  });
}

export function buildPilotReport({ impact, reviews, seenByRule, gateMode, customRules, on }: PilotInput): string {
  const c = impact.counts;
  const perRule = pilotRuleCounts(seenByRule, reviews).map((r) => {
    const precision = r.precision === null ? 'not available' : `${(100 * r.precision).toFixed(1)}%`;
    const sample = r.sampleSize < 10 ? 'sample under 10 — not a measurement' : `sample n=${r.sampleSize}`;
    return `  ${r.short} ${r.name}: ${r.real} real, ${r.falseAlarm} false alarm, ${r.undecided} undecided; precision ${precision} (${sample})`;
  });
  const lines = [
    `Same Page pilot report (${on})`,
    '',
    `Contradictions found: ${c.seen}`,
    `Fixed on the page: ${c.applied}   Sent to a page owner: ${c.reviewTasks}   Dismissed: ${c.dismissed}   Snoozed: ${c.snoozed}`,
    `Gate: ${gateMode === 'watch' ? 'watch only' : 'enforcing'}; transitions refused: ${c.gateBlocks}; would have been refused in watch-only mode: ${c.gateWouldBlock}`,
    `Team rules written: ${customRules}`,
    '',
    `Reviewed by the team: ${impact.review.line}`,
    'By rule (first-shown findings counted since the per-rule counter was introduced):', ...perRule,
    '',
    impact.estimatedHoursSaved === null ? 'Time saved: not stated.' : `Time saved: ${impact.estimatedHoursSaved} hours, the administrator's own estimate of ${impact.minutesPerFix} minutes per applied fix (not measured by Same Page).`,
    '',
    'Precision is real / (real + false alarm); sample size is the number of findings marked real or false alarm. Fewer than 10 marked findings for a rule is not a measurement. Recall is unavailable: the app does not enumerate all contradictions that were missed. Undecided is first-shown count minus marked findings. Earlier history may predate the per-rule counter.',
  ];
  return lines.join('\n');
}
