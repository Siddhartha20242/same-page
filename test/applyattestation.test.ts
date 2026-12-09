import test from 'node:test';
import assert from 'node:assert/strict';
import { APPLY_ATTESTATION_TEXT, isSelfApplied, isValidApplyAttestation } from '../src/applyAttestation.ts';
import { appendFinding, verifyChain } from '../src/ledger.ts';

test('attestation text is explicit and self-application is detected for assignee or reporter', () => {
  assert.match(APPLY_ATTESTATION_TEXT, /reviewed the page's line against Jira's value/);
  assert.equal(isValidApplyAttestation(APPLY_ATTESTATION_TEXT), true);
  assert.equal(isValidApplyAttestation('yes'), false);
  assert.equal(isSelfApplied('acct-1', 'acct-1', 'acct-2'), true);
  assert.equal(isSelfApplied('acct-1', null, 'acct-1'), true);
  assert.equal(isSelfApplied('acct-1', 'acct-2', 'acct-3'), false);
});

test('approval and edit identities, attestation and finding id are part of the hashed entry core', () => {
  const [entry] = appendFinding([], {
    ruleId: 'R1_VERSION_MISMATCH:APPLIED',
    evidence: { page: { id: '1', snippet: 'v1 -> v2' }, workItem: { key: 'PAY-1' } },
    audit: { approvedBy: 'acct-1', editedBy: 'acct-1', approvedAt: '2026-12-09T00:00:00.000Z', findingId: 'finding-1', attestation: APPLY_ATTESTATION_TEXT, selfApplied: true },
  });
  assert.equal(verifyChain([entry!]).ok, true);
  assert.equal(entry!.approval?.approvedBy, 'acct-1');
  assert.equal(entry!.approval?.editedBy, 'acct-1');
  assert.equal(entry!.approval?.selfApplied, true);
  assert.equal(verifyChain([{ ...entry!, approval: { ...entry.approval!, findingId: 'changed' } }]).ok, false);
});
