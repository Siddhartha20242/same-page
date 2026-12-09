import test from 'node:test';
import assert from 'node:assert/strict';
import { environmentDiffers } from '../src/rules.ts';
import type { Page, Pair } from '../src/types.ts';

const pair = (ticket: string, pageText: string): Pair => ({
  workItem: { key: 'PAY-17', status: 'In Progress', text: ticket },
  page: { id: 'p1', title: 'Deployment guide', modifiedAt: '2026-01-01T00:00:00Z', text: pageText } as Page,
});

test('R11 flags different explicit environments for the same named work', () => {
  const [finding] = environmentDiffers.run(pair('Deploy the Payments API in production.', 'Deploy the Payments API in staging.'));
  assert.ok(finding);
  assert.equal(finding.ruleId, 'R11_ENVIRONMENT_DIFFERS');
  assert.match(finding.summary, /staging.*production/);
  assert.equal(finding.evidence.page?.snippet, 'Deploy the Payments API in staging.');
  assert.equal(finding.evidence.environment?.ticketLine, 'Deploy the Payments API in production.');
});

test('R11 stays silent for the same environment and for unrelated subjects', () => {
  assert.deepEqual(environmentDiffers.run(pair('Deploy the Payments API in production.', 'Deploy the Payments API in prod.')), []);
  assert.deepEqual(environmentDiffers.run(pair('Deploy the Payments API in production.', 'Run the Search API in staging.')), []);
});

test('R11 stays silent for ambiguous, historical, example and underspecified lines', () => {
  assert.deepEqual(environmentDiffers.run(pair('Deploy the Payments API in production.', 'Deploy the Payments API in staging and production.')), []);
  assert.deepEqual(environmentDiffers.run(pair('Deploy the Payments API in production.', 'Previously, deploy the Payments API in staging.')), []);
  assert.deepEqual(environmentDiffers.run(pair('Deploy the Payments API in production.', 'Example: deploy the Payments API in staging.')), []);
  assert.deepEqual(environmentDiffers.run(pair('Target is production.', 'Target is staging.')), []);
});
