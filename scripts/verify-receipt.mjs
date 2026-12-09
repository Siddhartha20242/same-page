#!/usr/bin/env node
// Re-verifies a Same Page audit receipt WITHOUT the app, a network or a login. A receipt is one ledger entry as JSON:
//   { seq, prevHash, at, ruleId, issueKey, evidenceHash, entryHash, evidence }
// It checks, with plain SHA-256 over canonical JSON (keys sorted):
//   1. sha256(canonical(evidence)) equals evidenceHash        -> the evidence was not altered
//   2. sha256(canonical(entry core)) equals entryHash         -> the entry was not altered
// and, when you pass the PREVIOUS receipt too, that this entry's prevHash is that receipt's entryHash (the chain link).
// What it cannot prove: that the app never skipped recording something, or that nobody with storage access rewrote the whole chain.
//
// Usage:  node scripts/verify-receipt.mjs receipt.json [previous-receipt.json]
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { APPLY_ATTESTATION_TEXT } from '../src/applyAttestation.ts';

const sha256 = (s) => createHash('sha256').update(s).digest('hex');
// Must stay identical to canonicalize() in src/ledger.ts: keys sorted at every level, undefined values dropped.
const canonical = (v) => {
  if (Array.isArray(v)) return `[${v.map(canonical).join(',')}]`;
  if (v && typeof v === 'object') return `{${Object.keys(v).sort().filter((k) => v[k] !== undefined).map((k) => `${JSON.stringify(k)}:${canonical(v[k])}`).join(',')}}`;
  return JSON.stringify(v);
};

const [file, prevFile] = process.argv.slice(2);
if (!file) { console.error('usage: node scripts/verify-receipt.mjs receipt.json [previous-receipt.json]'); process.exit(2); }
const { entryHash, evidence, ...core } = JSON.parse(readFileSync(file, 'utf8'));
let bad = 0;
const check = (name, ok) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`); if (!ok) bad++; };

if (evidence !== undefined) check('evidence matches evidenceHash', sha256(canonical(evidence)) === core.evidenceHash);
else console.log('SKIP  evidence was dropped to save storage; only the entry itself can be checked');
if (core.approval) {
  const a = core.approval;
  check('approval includes separate approver/editor account IDs', Boolean(a.approvedBy && a.editedBy));
  check('approval records timestamp, finding id and exact attestation', Boolean(a.approvedAt && a.findingId && a.attestation === APPLY_ATTESTATION_TEXT));
  check('self-applied status is boolean or unknown', a.selfApplied === null || typeof a.selfApplied === 'boolean');
} else if (String(core.ruleId).endsWith(':APPLIED')) {
  console.log('LEGACY  this Apply entry predates recorded attestations');
}
if (core.handling) check('handling metadata has a finding id or actor account ID', Boolean(core.handling.findingId || core.handling.actorAccountId));
check('entry matches entryHash', sha256(canonical(core)) === entryHash);
if (prevFile) {
  const prev = JSON.parse(readFileSync(prevFile, 'utf8'));
  check('previous receipt is the one this entry points back to', prev.entryHash === core.prevHash && prev.seq + 1 === core.seq);
}
console.log(bad ? `\n${bad} check(s) FAILED: this receipt was altered or is not what it claims.` : `\nReceipt #${core.seq} (${core.ruleId}, ${core.issueKey ?? 'no issue'}) verifies.`);
process.exit(bad ? 1 : 0);
