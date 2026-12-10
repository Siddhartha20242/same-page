import test from 'node:test';
import assert from 'node:assert/strict';
import { parseIssueKeys } from '../src/mcpInput.ts';

test('parseIssueKeys accepts a Forge scalar containing a JSON array', () => {
  assert.deepEqual(parseIssueKeys('["PAY-1","PAY-2"]'), { ok: true, issueKeys: ['PAY-1', 'PAY-2'] });
});

test('parseIssueKeys accepts an array for direct action invocations', () => {
  assert.deepEqual(parseIssueKeys(['PAY-1']), { ok: true, issueKeys: ['PAY-1'] });
});

test('parseIssueKeys rejects malformed JSON, empty input, non-string members and more than 10 keys', () => {
  assert.equal(parseIssueKeys('PAY-1').ok, false);
  assert.equal(parseIssueKeys('[]').ok, false);
  assert.equal(parseIssueKeys('["PAY-1",7]').ok, false);
  assert.equal(parseIssueKeys(JSON.stringify(Array.from({ length: 11 }, (_, i) => `PAY-${i + 1}`))).ok, false);
});
