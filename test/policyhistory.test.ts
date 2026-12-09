import test from 'node:test';
import assert from 'node:assert/strict';
import { recordSeverityChange } from '../src/policyHistory.ts';
import { headOf, verifyStored } from '../src/ledgerStore.ts';

test('built-in severity changes are added to the tamper-evident chain with before, after and actor', async () => {
  const values = new Map<string, unknown>();
  const store = { get: async (key: string) => values.get(key), set: async (key: string, value: unknown) => { values.set(key, value); } };
  const recorded = await recordSeverityChange(store, { ruleId: 'R1_VERSION_MISMATCH', before: 'block', after: 'warn', actor: 'account-7', now: () => '2026-12-09T00:00:00.000Z' });
  assert.equal(recorded, true);
  assert.deepEqual(await headOf(store), { length: 1, head: (values.get('ledger:e:0') as { entryHash: string }).entryHash });
  assert.equal((await verifyStored(store)).ok, true);
  const entry = values.get('ledger:e:0') as { ruleId: string; issueKey: string; evidence: { page?: { snippet?: string } } };
  assert.equal(entry.ruleId, 'R1_VERSION_MISMATCH:POLICY_CHANGED');
  assert.equal(entry.issueKey, 'POLICY');
  assert.match(entry.evidence.page?.snippet ?? '', /block → warn; actor account-7/);
});

test('an unchanged severity does not add a policy-history entry', async () => {
  const values = new Map<string, unknown>();
  const store = { get: async (key: string) => values.get(key), set: async (key: string, value: unknown) => { values.set(key, value); } };
  assert.equal(await recordSeverityChange(store, { ruleId: 'R1_VERSION_MISMATCH', before: 'block', after: 'block', actor: 'account-7' }), false);
  assert.equal((await headOf(store)).length, 0);
});
