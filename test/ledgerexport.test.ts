import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildAuditExport } from '../src/ledgerExport.ts';
import { recordHandling } from '../src/handling.ts';
import { appendToStore } from '../src/ledgerStore.ts';
import { APPLY_ATTESTATION_TEXT } from '../src/applyAttestation.ts';

const mem = () => { const m = new Map<string, unknown>(); return { m, get: async (k: string) => m.get(k), set: async (k: string, v: unknown) => { m.set(k, v); } }; };

test('the audit export holds hashes and no evidence text, covers the latest entries, and verifies offline', async () => {
  const s = mem();
  for (let i = 0; i < 6; i++) await recordHandling(s, { event: i % 2 ? 'DISMISSED' : 'DISCOVERED', ruleId: 'R1_VERSION_MISMATCH', issueKey: 'PAY-1', note: i % 2 ? 'reason: secret reason text' : undefined, by: 'acct-9' });
  const full = await buildAuditExport(s as never);
  assert.equal(full.entries.length, 6);
  assert.doesNotMatch(JSON.stringify(full), /secret reason text|evidence"/);
  assert.equal(full.entries.some((entry) => entry.handling?.actorAccountId === 'acct-9'), true, 'actor IDs belong in structured audit metadata');
  const part = await buildAuditExport(s as never, { max: 3 });
  assert.equal(part.from, 3);
  assert.equal(part.entries.length, 3);
  assert.notEqual(part.startPrevHash, '0'.repeat(64));
  const dir = mkdtempSync(join(tmpdir(), 'sp-'));
  const good = join(dir, 'good.json');
  writeFileSync(good, JSON.stringify(part));
  assert.match(execFileSync('node', ['scripts/verify-export.mjs', good], { encoding: 'utf8' }), /^OK: 3 entries/);
  const bad = join(dir, 'bad.json');
  writeFileSync(bad, JSON.stringify({ ...part, entries: part.entries.map((e, i) => (i === 1 ? { ...e, ruleId: 'R4_STATUS_CLAIM_STALE:APPLIED' } : e)) }));
  assert.throws(() => execFileSync('node', ['scripts/verify-export.mjs', bad], { encoding: 'utf8', stdio: 'pipe' }));
});


test('audit export includes approval and edit identities so the verifier validates and reports them', async () => {
  const s = mem();
  await appendToStore(s as never, {
    ruleId: 'R1_VERSION_MISMATCH:APPLIED',
    evidence: { page: { id: '1', snippet: 'v1 -> v2' }, workItem: { key: 'PAY-9' } },
    audit: { approvedBy: 'opaque-account-1', editedBy: 'opaque-account-1', approvedAt: '2026-12-09T00:00:00.000Z', findingId: 'f-1', attestation: APPLY_ATTESTATION_TEXT, selfApplied: false },
  });
  const out = await buildAuditExport(s as never);
  assert.equal(out.entries[0]!.approval?.approvedBy, 'opaque-account-1');
  assert.equal(out.entries[0]!.approval?.editedBy, 'opaque-account-1');
  const dir = mkdtempSync(join(tmpdir(), 'sp-')); const file = join(dir, 'approval.json');
  writeFileSync(file, JSON.stringify(out));
  assert.match(execFileSync('node', ['scripts/verify-export.mjs', file], { encoding: 'utf8' }), /1 Apply approval record/);
});
