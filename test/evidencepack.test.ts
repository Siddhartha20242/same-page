import test from 'node:test';
import assert from 'node:assert/strict';
import { buildEvidencePack } from '../src/evidencePack.ts';
import type { PanelModel } from '../src/panelModel.ts';

test('evidence packet includes visible sources, coverage, and an explicit scope warning', () => {
  const model: PanelModel = {
    issueKey: 'PAY-7', status: 'findings', verdict: 'BLOCKED', pagesChecked: 1,
    pageTitles: ['Runbook'], readFromTicket: ['target API version v2'], skippedRules: ['R4'],
    findings: [{ id: 'evidence-1', ruleId: 'R1_VERSION_MISMATCH', severity: 'block', summary: 'Page documents v1 but PAY-7 targets v2', why: 'The page is stale.', pageId: '123', pageTitle: 'Runbook', evidence: { docLine: 'Call POST /api/v1/charge', ticket: 'PAY-7 targets v2', sourceLabel: 'Jira says', docModifiedAt: '2026-01-01' }, suggestion: { before: 'Call POST /api/v1/charge', after: 'Call POST /api/v2/charge' } }],
    notes: [],
  };
  const packet = buildEvidencePack(model, '2026-02-03T00:00:00.000Z');
  assert.match(packet, /Pages read: 1/);
  assert.match(packet, /Runbook/);
  assert.match(packet, /Call POST \/api\/v1\/charge/);
  assert.match(packet, /PAY-7 targets v2/);
  assert.match(packet, /Suggested edit \(not applied\)/);
  assert.match(packet, /not a guarantee that the documentation is correct/);
  assert.match(packet, /Review and redact it before sharing/);
  assert.doesNotMatch(packet, /accountId|full page body/i);
});

test('evidence packet reports unchecked work without turning it into a clean result', () => {
  const packet = buildEvidencePack({ issueKey: 'PAY-8', status: 'unchecked', reason: 'No readable linked pages.' }, '2026-02-03T00:00:00.000Z');
  assert.match(packet, /Check status: unchecked/);
  assert.match(packet, /Not checked: No readable linked pages/);
  assert.doesNotMatch(packet, /## Result\n\nNo contradiction/);
});
