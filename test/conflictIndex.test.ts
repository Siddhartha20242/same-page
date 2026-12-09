import test from 'node:test';
import assert from 'node:assert/strict';
import { conflictIndex } from '../src/conflictIndex.ts';

test('hard-fact findings and deprecated-decision findings are independently indexed', () => {
  assert.deepEqual(conflictIndex([
    { ruleId: 'R1_VERSION_MISMATCH', severity: 'block' },
    { ruleId: 'R9_LIMIT_DIFFERS', severity: 'warn' },
    { ruleId: 'R2_DEPRECATED_DECISION_ACTIVE_WORK', severity: 'block' },
    { ruleId: 'R2_DEPRECATED_DECISION_ACTIVE_WORK', severity: 'info' },
    { ruleId: 'C1_CUSTOM', severity: 'warn' },
  ]), { decisionConflicts: 2, policyConflicts: 1 });
});

test('clean work items produce zero searchable conflicts', () => {
  assert.deepEqual(conflictIndex([]), { decisionConflicts: 0, policyConflicts: 0 });
});
