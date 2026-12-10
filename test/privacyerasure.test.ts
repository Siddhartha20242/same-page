import test from 'node:test';
import assert from 'node:assert/strict';
import { appendFinding, verifyChain } from '../src/ledger.ts';
import { anonymizeClosedActors, anonymizedActorToken, closedActorsFromStatus, currentAppliedReceipts } from '../src/privacyErasure.ts';
import { appendToStore, cleanupPendingErasure, headOf, getLedgerEntry, replaceStoredChain, verifyAnchorStored, verifyStored } from '../src/ledgerStore.ts';
import { buildAuditExport } from '../src/ledgerExport.ts';
import type { LedgerEntry } from '../src/ledger.ts';
import type { KV } from '../src/ledgerStore.ts';

const closedId = 'account-closed-123';
const closedName = 'Former Teammate';

test('only explicit inactive Jira users are selected and the actor token is stable', () => {
  assert.deepEqual(closedActorsFromStatus(['closed', 'active', 'unknown', 'gone', 'short'], [
    { accountId: 'closed', active: false, displayName: 'Former Teammate' },
    { accountId: 'active', active: true, displayName: 'Current Teammate' },
    { accountId: 'gone', missing: true },
    { accountId: 'short', active: false, displayName: 'Ed' },
  ]), [
    { accountId: 'closed', displayName: 'Former Teammate' },
    { accountId: 'gone' },
    { accountId: 'short' },
  ]);
  assert.equal(anonymizedActorToken(closedId), anonymizedActorToken(closedId));
  assert.match(anonymizedActorToken(closedId), /^anon-[a-f0-9]{24}$/);
});

test('closed actors and legacy display-name snippets are pseudonymized with a valid recomputed chain', () => {
  const initial = appendFinding([], {
    ruleId: 'R1_VERSION_MISMATCH:APPLIED',
    evidence: { page: { id: '44', modifiedAt: '2026-12-01', snippet: `edited by ${closedName}` }, workItem: { key: 'PAY-1' } },
    audit: { approvedBy: closedId, editedBy: closedId, approvedAt: '2026-12-01T00:00:00Z', findingId: 'f1', attestation: 'I reviewed the page line against Jira.', selfApplied: false },
  }, () => '2026-12-01T00:00:00Z');
  const chain = appendFinding(initial, {
    ruleId: 'R2_DEPRECATED_DECISION_ACTIVE_WORK:DISMISSED',
    evidence: { page: { id: '44', modifiedAt: '2026-12-02', snippet: `reason: asked ${closedName}` }, workItem: { key: 'PAY-1' } },
    handling: { findingId: 'f2', actorAccountId: closedId },
  }, () => '2026-12-02T00:00:00Z');
  assert.equal(verifyChain(chain).ok, true);

  const rewritten = anonymizeClosedActors(chain, [{ accountId: closedId, displayName: closedName }], '2026-12-09T00:00:00Z');
  const token = anonymizedActorToken(closedId);
  assert.equal(rewritten.length, chain.length + 1, 'a privacy event is appended after the preserved business events');
  assert.equal(verifyChain(rewritten).ok, true);
  assert.equal(rewritten[0]?.approval?.approvedBy, token);
  assert.equal(rewritten[0]?.approval?.editedBy, token);
  assert.equal(rewritten[0]?.evidence?.page?.snippet, `edited by ${token}`);
  assert.equal(rewritten[1]?.handling?.actorAccountId, token);
  assert.equal(rewritten[1]?.evidence?.page?.snippet, `reason: asked ${token}`);
  assert.deepEqual(rewritten.at(-1)?.privacyErasure, { actorTokens: [token], entriesChanged: 2 });
  assert.doesNotMatch(JSON.stringify(rewritten), new RegExp(`${closedId}|${closedName}`));
  assert.equal(anonymizeClosedActors(chain, []), chain);
  assert.deepEqual(verifyChain(chain), verifyChain(chain));
  assert.equal(rewritten[0]?.approval?.attestation, 'I reviewed the page line against Jira.');
});

test('active actors stay readable, later Apply receipts follow the rehashed entry, and absent actors do not rewrite history', () => {
  const activeId = 'account-active-456';
  const initial = appendFinding([], {
    ruleId: 'R1_VERSION_MISMATCH:APPLIED',
    evidence: { page: { id: '44', modifiedAt: '2026-12-01', snippet: `edited by ${closedName}` }, workItem: { key: 'PAY-1' } },
    audit: { approvedBy: closedId, editedBy: closedId, approvedAt: '2026-12-01T00:00:00Z', findingId: 'f1', attestation: 'I reviewed the page line against Jira.', selfApplied: false },
  }, () => '2026-12-01T00:00:00Z');
  const chain = appendFinding(initial, {
    ruleId: 'R3_MISSING_REQUIRED_FIELD:APPLIED',
    evidence: { page: { id: '45', modifiedAt: '2026-12-02', snippet: 'owner Active Person' }, workItem: { key: 'PAY-2' } },
    audit: { approvedBy: activeId, editedBy: activeId, approvedAt: '2026-12-02T00:00:00Z', findingId: 'f2', attestation: 'I reviewed the page line against Jira.', selfApplied: true },
  }, () => '2026-12-02T00:00:00Z');
  const oldActiveHash = chain[1]?.entryHash;
  assert.equal(anonymizeClosedActors(chain, [{ accountId: 'not-in-the-log', displayName: 'Not Present' }]), chain);

  const rewritten = anonymizeClosedActors(chain, [{ accountId: closedId, displayName: closedName }], '2026-12-09T00:00:00Z');
  assert.equal(verifyChain(rewritten).ok, true);
  assert.equal(rewritten[1]?.approval?.approvedBy, activeId);
  assert.equal(rewritten[1]?.evidence?.page?.snippet, 'owner Active Person');
  assert.notEqual(rewritten[1]?.entryHash, oldActiveHash);
  const receipts = currentAppliedReceipts(rewritten);
  assert.deepEqual(receipts.map((receipt) => receipt.issueKey), ['PAY-1', 'PAY-2']);
  assert.equal(receipts[1]?.entryHash, rewritten[1]?.entryHash);
  assert.equal(receipts[0]?.entryHash, rewritten[0]?.entryHash);
  assert.doesNotMatch(JSON.stringify(receipts), new RegExp(closedId));
});

test('storage switches only to a verified anonymized generation, removes old keys, and keeps later appends valid', async () => {
  const map = new Map<string, unknown>();
  const kv: KV = {
    get: async (key) => map.has(key) ? structuredClone(map.get(key)) : undefined,
    set: async (key, value, options) => {
      if (options?.keyPolicy === 'FAIL_IF_EXISTS' && map.has(key)) throw new Error('key already exists');
      map.set(key, structuredClone(value));
    },
    delete: async (key) => { map.delete(key); },
  };
  const applied = await appendToStore(kv, {
    ruleId: 'R1_VERSION_MISMATCH:APPLIED', evidence: { page: { id: '44', modifiedAt: '2026-12-01', snippet: `by ${closedName}` }, workItem: { key: 'PAY-1' } },
    audit: { approvedBy: closedId, editedBy: closedId, approvedAt: '2026-12-01T00:00:00Z', findingId: 'f1', attestation: 'I reviewed the page line against Jira.', selfApplied: false },
  }, () => '2026-12-01T00:00:00Z');
  await appendToStore(kv, { ruleId: 'R1_VERSION_MISMATCH:DISMISSED', evidence: { page: { id: '44', modifiedAt: '2026-12-02' }, workItem: { key: 'PAY-1' } }, handling: { findingId: 'f1', actorAccountId: closedId } }, () => '2026-12-02T00:00:00Z');
  const oldHead = await headOf(kv);
  const oldAnchor = { ledgerLength: oldHead.length, ledgerHead: oldHead.head };
  const entries = await Promise.all(Array.from({ length: oldHead.length }, (_, i) => getLedgerEntry(kv, i)));
  const rewritten = anonymizeClosedActors(entries as LedgerEntry[], [{ accountId: closedId, displayName: closedName }], '2026-12-09T00:00:00Z');
  const result = await replaceStoredChain(kv, rewritten, oldHead);
  assert.deepEqual(result, { oldGeneration: 0, newGeneration: 1, oldLength: 2 });
  assert.equal(map.has('ledger:e:0'), false, 'superseded keys containing closed account data are deleted');
  assert.equal((await verifyStored(kv)).ok, true);
  assert.equal((await verifyAnchorStored(kv, oldAnchor)).ok, false, 'an old receipt is detected as stale after the history is rehashed');
  const audit = await buildAuditExport(kv);
  assert.equal(audit.entries.length, 3);
  assert.equal(audit.head, (await headOf(kv)).head);
  assert.doesNotMatch(JSON.stringify(audit), new RegExp(`${closedId}|${closedName}`));
  await appendToStore(kv, { ruleId: 'R3_MISSING_REQUIRED_FIELD', evidence: { workItem: { key: 'PAY-2' } } }, () => '2026-12-10T00:00:00Z');
  assert.equal((await verifyStored(kv)).ok, true);
  assert.equal((await buildAuditExport(kv)).entries.length, 4);
  const fresh = await headOf(kv);
  assert.equal(fresh.generation, 1);
  assert.equal((await verifyAnchorStored(kv, { ledgerLength: fresh.length, ledgerHead: fresh.head })).ok, true);

  map.set('ledger:e:0', { approval: { approvedBy: closedId } });
  map.set('ledger:erasure-cleanup', { oldGeneration: 0, oldLength: 2, targetGeneration: 1, targetLength: 3 });
  await cleanupPendingErasure(kv);
  assert.equal(map.has('ledger:e:0'), false, 'a retry removes an old key left behind by an interrupted cleanup');
  assert.equal(map.has('ledger:erasure-cleanup'), false);
  assert.equal((await verifyStored(kv)).ok, true);
  assert.doesNotMatch(JSON.stringify(await buildAuditExport(kv)), new RegExp(closedId));
});

test('a concurrent append aborts the switch and the closed account id stays in the current generation', async () => {
  const map = new Map<string, unknown>();
  const kv: KV = {
    get: async (key) => map.has(key) ? structuredClone(map.get(key)) : undefined,
    set: async (key, value, options) => {
      if (options?.keyPolicy === 'FAIL_IF_EXISTS' && map.has(key)) throw new Error('key already exists');
      map.set(key, structuredClone(value));
    },
    delete: async (key) => { map.delete(key); },
  };
  await appendToStore(kv, {
    ruleId: 'R1_VERSION_MISMATCH:APPLIED', evidence: { page: { id: '44', modifiedAt: '2026-12-01', snippet: closedName }, workItem: { key: 'PAY-1' } },
    audit: { approvedBy: closedId, editedBy: closedId, approvedAt: '2026-12-01T00:00:00Z', findingId: 'f1', attestation: 'I reviewed the page line against Jira.', selfApplied: false },
  }, () => '2026-12-01T00:00:00Z');
  const expected = await headOf(kv);
  const entries = await Promise.all(Array.from({ length: expected.length }, (_, i) => getLedgerEntry(kv, i)));
  const rewritten = anonymizeClosedActors(entries as LedgerEntry[], [{ accountId: closedId, displayName: closedName }], '2026-12-09T00:00:00Z');
  await appendToStore(kv, { ruleId: 'R3_MISSING_REQUIRED_FIELD', evidence: { workItem: { key: 'PAY-9' } } }, () => '2026-12-03T00:00:00Z');
  await assert.rejects(() => replaceStoredChain(kv, rewritten, expected), /changed during anonymization/);
  assert.equal((await headOf(kv)).generation ?? 0, 0);
  assert.equal((await verifyStored(kv)).ok, true);
  assert.match(JSON.stringify(await getLedgerEntry(kv, 0)), new RegExp(closedId));
});

test('storage that cannot delete old keys does not switch to the anonymized generation', async () => {
  const map = new Map<string, unknown>();
  const kv: KV = {
    get: async (key) => map.has(key) ? structuredClone(map.get(key)) : undefined,
    set: async (key, value) => { map.set(key, structuredClone(value)); },
  };
  await appendToStore(kv, {
    ruleId: 'R1_VERSION_MISMATCH:APPLIED', evidence: { page: { id: '44', modifiedAt: '2026-12-01', snippet: closedName }, workItem: { key: 'PAY-1' } },
    audit: { approvedBy: closedId, editedBy: closedId, approvedAt: '2026-12-01T00:00:00Z', findingId: 'f1', attestation: 'I reviewed the page line against Jira.', selfApplied: false },
  }, () => '2026-12-01T00:00:00Z');
  const expected = await headOf(kv);
  const entries = await Promise.all(Array.from({ length: expected.length }, (_, i) => getLedgerEntry(kv, i)));
  const rewritten = anonymizeClosedActors(entries as LedgerEntry[], [{ accountId: closedId, displayName: closedName }], '2026-12-09T00:00:00Z');
  await assert.rejects(() => replaceStoredChain(kv, rewritten, expected), /delete is unavailable/);
  assert.match(JSON.stringify(map.get('ledger:e:0')), new RegExp(closedId));
  assert.equal([...map.keys()].some((key) => key.startsWith('ledger:g')), false);
  assert.equal((await verifyStored(kv)).ok, true);
});
