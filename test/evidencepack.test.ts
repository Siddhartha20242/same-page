import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { canonicalize } from '../src/ledger.ts';
import { buildEvidencePack } from '../src/evidencePack.ts';
import type { PanelModel } from '../src/panelModel.ts';

const fixturePath = new URL('./fixtures/evidence-pack.json', import.meta.url).pathname;
const verifier = new URL('../scripts/verify-export.mjs', import.meta.url).pathname;

test('evidence pack includes each finding, timestamps, viewer-visible lines and exact history references', () => {
  const pack = JSON.parse(readFileSync(fixturePath, 'utf8'));
  const model: PanelModel = {
    issueKey: 'PAY-7', status: 'findings', verdict: 'BLOCKED', pagesChecked: 1,
    pageTitles: ['Runbook'], readFromTicket: ['target API version v2'], skippedRules: ['R4'],
    findings: [{ id: 'evidence-1', ruleId: 'R1_VERSION_MISMATCH', severity: 'block', summary: 'Page documents v1 but PAY-7 targets v2', why: 'The page is stale.', pageId: '123', pageTitle: 'Runbook', evidence: { docLine: 'Call POST /api/v1/charge', docLineNumber: 4, ticket: 'PAY-7 targets v2', sourceLabel: 'Jira says', docModifiedAt: '2026-01-01T00:00:00Z', ticketChangedAt: '2026-01-02T00:00:00Z' } }],
    notes: [],
  };
  const out = buildEvidencePack(model, pack.auditExport, '2026-02-03T00:00:00.000Z');
  const f = out.findings[0]!;
  assert.deepEqual([f.evidenceId, f.ruleId, f.pageTitle, f.pageLine, f.pageLineNumber, f.jiraValue, f.pageTimestamp, f.jiraTimestamp], ['evidence-1', 'R1_VERSION_MISMATCH', 'Runbook', 'Call POST /api/v1/charge', 4, 'PAY-7 targets v2', '2026-01-01T00:00:00Z', '2026-01-02T00:00:00Z']);
  assert.equal(f.handlingHistory[0]?.event, 'DISCOVERED');
  assert.equal(out.footer.chainHead, pack.auditExport.head);
  assert.equal(out.packHash.length, 64);
});

test('fixture evidence pack verifies offline and edits to its narrative content are detected', () => {
  const valid = execFileSync('node', [verifier, fixturePath], { encoding: 'utf8' });
  assert.match(valid, /evidence pack has 1 finding/);
  const pack = JSON.parse(readFileSync(fixturePath, 'utf8'));
  pack.findings[0].pageLine = 'edited after export';
  const dir = mkdtempSync(join(tmpdir(), 'evidence-pack-')); const changed = join(dir, 'changed.json');
  writeFileSync(changed, JSON.stringify(pack));
  const result = spawnSync('node', [verifier, changed], { encoding: 'utf8' });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /evidence-pack content does not match its packHash/);
});

test('verifier rejects a handling-history link changed and rehashed at the pack level', () => {
  const pack = JSON.parse(readFileSync(fixturePath, 'utf8'));
  pack.findings[0].handlingHistory[0].actorAccountId = 'different-actor';
  const { packHash: _oldHash, ...packCore } = pack;
  pack.packHash = createHash('sha256').update(canonicalize(packCore)).digest('hex');
  const dir = mkdtempSync(join(tmpdir(), 'evidence-pack-link-')); const changed = join(dir, 'changed.json');
  writeFileSync(changed, JSON.stringify(pack));
  const result = spawnSync('node', [verifier, changed], { encoding: 'utf8' });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /unlinked handling event/);
});
