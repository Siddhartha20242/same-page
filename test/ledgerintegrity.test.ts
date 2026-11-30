import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { appendToStore, verifyStored, headOf } from '../src/ledgerStore.ts';
import { buildAuditExport } from '../src/ledgerExport.ts';
import { verifyChain, GENESIS } from '../src/ledger.ts';
import type { LedgerEntry } from '../src/ledger.ts';
import { recordHandling } from '../src/handling.ts';
import { buildPageUpdate } from '../src/apply.ts';

// The audit trail is the claim this app stakes its word on, so these tests all ask the same question:
// can it ever report a clean, verified log when the log is not clean? A false "broken" wastes someone's afternoon.
// A false "verified" is the only answer that is worth nothing at all, because it is the answer an attacker wants.

const kvOf = (m = new Map<string, unknown>()) => ({
  m,
  get: async (k: string) => (m.has(k) ? structuredClone(m.get(k)) : undefined) as never,
  set: async (k: string, v: unknown) => { m.set(k, structuredClone(v)); },
});
const finding = (n: string) => ({ ruleId: `R1:${n}`, evidence: { workItem: { key: `PAY-${n}` } } }) as never;
const fill = async (kv: ReturnType<typeof kvOf>, n: number) => { for (let i = 0; i < n; i++) await appendToStore(kv, finding(String(i)), () => '2026-11-30T00:00:00Z'); };

test('losing the index key is never reported as a verified log, however many entries remain', async () => {
  const kv = kvOf();
  await fill(kv, 4);
  assert.equal((await verifyStored(kv)).ok, true);

  kv.m.delete('ledger:head');                       // one key gone: headOf now reports an empty log
  assert.equal((await headOf(kv)).length, 0);       // ... which is exactly how this used to pass as "verified, 0 entries"
  const v = await verifyStored(kv);
  assert.equal(v.ok, false, 'a log whose index is gone but whose entries remain must never verify');
  assert.match((v as { reason: string }).reason, /index/);
});

test('an index rewound to hide the newest entries is reported, not accepted', async () => {
  const kv = kvOf();
  await fill(kv, 5);
  const third = kv.m.get('ledger:e:2') as LedgerEntry;
  await kv.set('ledger:head', { length: 3, head: third.entryHash });   // entries 3 and 4 are still in storage

  const v = await verifyStored(kv);
  assert.equal(v.ok, false, 'entries past the stated end mean the index was rewound');
  assert.match((v as { reason: string }).reason, /index is behind|rewound/);
});

test('entries written at the same time always chain, across many interleavings', async () => {
  // A store that yields at unpredictable points, so two appends really race. The property under test is the one that matters:
  // the ENTRIES always form a valid chain. (The index can be momentarily stale after a race; the next append reads the real
  // predecessor out of storage and carries on, which is why a race can no longer break the log for good.)
  let seed = 12345;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const racy = () => { const m = new Map<string, unknown>();
    const yieldTimes = async () => { for (let i = Math.floor(rnd() * 3); i >= 0; i--) await new Promise((r) => setImmediate(r)); };
    return { m, get: async (k: string) => { await yieldTimes(); return (m.has(k) ? structuredClone(m.get(k)) : undefined) as never; },
      set: async (k: string, v: unknown) => { await yieldTimes(); m.set(k, structuredClone(v)); } }; };

  for (let trial = 0; trial < 40; trial++) {
    const kv = racy();
    await Promise.all(['a', 'b', 'c'].map((n) => appendToStore(kv, finding(n)).catch(() => null)));
    await appendToStore(kv, finding('after')).catch(() => null);        // a later, ordinary append must still link on
    const { length } = await headOf(kv);
    const stored = Array.from({ length }, (_, i) => kv.m.get(`ledger:e:${i}`) as LedgerEntry).filter(Boolean);
    assert.equal(stored.length, length, `trial ${trial}: an entry the index counts is missing`);
    const v = verifyChain(stored);
    assert.equal(v.ok, true, `trial ${trial}: the stored entries do not chain (${JSON.stringify(v)})`);
  }
});

test('an entry that could not be stored is never handed back as a sealed receipt', async () => {
  // The Apply path anchors the hash it gets back onto the Jira work item as a receipt. A receipt for an entry that is not in
  // the log reads, later, as a rewritten history, so losing the position has to be an error and not a confident return value.
  const m = new Map<string, unknown>();
  const hostile = {
    get: async (k: string) => (m.has(k) ? structuredClone(m.get(k)) : undefined) as never,
    // Every entry write is immediately replaced by another writer's entry, so our read-back never matches.
    set: async (k: string, v: unknown) => { m.set(k, structuredClone(v)); if (k.startsWith('ledger:e:')) m.set(k, { ...(v as LedgerEntry), entryHash: 'f'.repeat(64), ruleId: 'SOMEONE_ELSE' }); },
  };
  await assert.rejects(() => appendToStore(hostile, finding('x')), /could not append/);
  assert.equal(await recordHandling(hostile, { event: 'DISMISSED', ruleId: 'R1', issueKey: 'PAY-1' }), false, 'a failed seal must be reported to the caller, not swallowed as success');
});

const runVerifier = (bundle: unknown): { code: number; out: string } => {
  const file = join(mkdtempSync(join(tmpdir(), 'sp-audit-')), 'export.json');
  writeFileSync(file, JSON.stringify(bundle));
  try { return { code: 0, out: execFileSync(process.execPath, [new URL('../scripts/verify-export.mjs', import.meta.url).pathname, file], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) }; }
  catch (e) { const err = e as { status: number; stderr: string; stdout: string }; return { code: err.status, out: `${err.stdout}${err.stderr}` }; }
};

test('the auditor\'s own verifier refuses an export that lists no entries but claims a log', async () => {
  const kv = kvOf();
  await fill(kv, 6);
  const healthy = await buildAuditExport(kv);
  assert.deepEqual(healthy.missing, []);
  assert.equal(runVerifier(healthy).code, 0, 'a healthy export must still verify');

  // An emptied or rewound log exports as zero entries. The verifier used to skip every check in that case and print OK:
  // the one place an auditor looks, blessing a deleted history.
  const emptied = { ...healthy, entries: [], totalEntries: 6 };
  const r = runVerifier(emptied);
  assert.equal(r.code, 1);
  assert.match(r.out, /BROKEN/);

  // A log that genuinely holds nothing is still fine to say so.
  assert.equal(runVerifier({ samePageAudit: 1, entries: [], missing: [], totalEntries: 0, from: 0, startPrevHash: GENESIS, head: GENESIS }).code, 0);
});

test('an export built after the index was lost says so, instead of looking like an empty log', async () => {
  // An export is built FROM the index, so losing that one key would otherwise produce a small, perfectly valid-looking bundle:
  // zero entries, head at genesis, and the auditor's tool printing OK over a history that is all still in storage.
  const kv = kvOf();
  await fill(kv, 6);
  kv.m.delete('ledger:head');

  const bundle = await buildAuditExport(kv);
  assert.equal(bundle.entries.length, 0);
  assert.equal(bundle.beyondIndex, 0, 'the export must notice that entry 0 is in storage past the end the index claims');
  const r = runVerifier(bundle);
  assert.equal(r.code, 1);
  assert.match(r.out, /index was rewound or lost/);
});

test('an export states the entries storage could not produce, and the verifier stops on them', async () => {
  const kv = kvOf();
  await fill(kv, 5);
  kv.m.delete('ledger:e:2');

  const bundle = await buildAuditExport(kv);
  assert.deepEqual(bundle.missing, [2], 'a hole must be named in the export, not quietly closed up');
  const r = runVerifier(bundle);
  assert.equal(r.code, 1);
  assert.match(r.out, /could not produce 1 of them: 2/);
});

test('an applied fix sends the page\'s current parent back, so an edit cannot also move the page', () => {
  // PUT /wiki/api/v2/pages/{id} does not document what an omitted parentId means, and one reading is "move to the space root".
  // Stating the parent we just read makes the answer irrelevant: the request asks for the parent the page already has.
  const sent = buildPageUpdate({ page: { id: 7, title: 'Runbook', parentId: '4063200' }, newHtml: '<p>x</p>', currentVersion: 4, issueKey: 'PAY-1', approver: 'dana' });
  assert.equal((sent as { parentId?: string }).parentId, '4063200');

  for (const parentId of [null, undefined, '']) {       // unknown parent: left out rather than guessed at
    const out = buildPageUpdate({ page: { id: 7, title: 'Runbook', parentId }, newHtml: '<p>x</p>', currentVersion: 4, issueKey: 'PAY-1', approver: 'dana' });
    assert.equal('parentId' in out, false, `parentId ${String(parentId)} should be omitted, never sent as a value`);
  }
});
