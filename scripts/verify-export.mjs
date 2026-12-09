// Verifies an audit export produced by Same Page ("Export for an auditor") without the app: node scripts/verify-export.mjs export.json
// It re-computes every entry hash, checks each entry links to the one before it and that the last entry matches the stated head.
// Hash-chained, not signed: compare the head with the copy anchored on the Jira work item to detect a rewritten history.
import { readFileSync } from 'node:fs';
import { canonicalize, verifyChain } from '../src/ledger.ts';
import { createHash } from 'node:crypto';
import { APPLY_ATTESTATION_TEXT } from '../src/applyAttestation.ts';

const file = process.argv[2];
if (!file) { console.error('usage: node scripts/verify-export.mjs export.json'); process.exit(2); }
const input = JSON.parse(readFileSync(file, 'utf8'));
const pack = input.samePageEvidencePack === 1 ? input : null;
const bundle = pack ? input.auditExport : input;
if (bundle?.samePageAudit !== 1 || !Array.isArray(bundle.entries)) { console.error('not a Same Page audit export or evidence pack'); process.exit(2); }
if (pack) {
  const { packHash, ...packCore } = pack;
  const calculatedPackHash = createHash('sha256').update(canonicalize(packCore)).digest('hex');
  if (packHash !== calculatedPackHash) { console.error('BROKEN: evidence-pack content does not match its packHash.'); process.exit(1); }
  if (pack.footer?.chainHead !== bundle.head || !Array.isArray(pack.findings) || !pack.issueKey) { console.error('BROKEN: invalid evidence-pack footer or findings.'); process.exit(1); }
  for (const f of pack.findings) {
    if (!f.evidenceId || !f.ruleId || !Array.isArray(f.handlingHistory)) { console.error('BROKEN: evidence pack contains an incomplete finding.'); process.exit(1); }
    for (const event of f.handlingHistory) {
      const entry = bundle.entries.find((e) => e.seq === event.seq);
      const exactFinding = entry?.approval?.findingId === f.evidenceId || entry?.handling?.findingId === f.evidenceId;
      const expectedActor = entry?.approval?.approvedBy ?? entry?.handling?.actorAccountId;
      if (!entry || entry.entryHash !== event.entryHash || entry.issueKey !== pack.issueKey || !exactFinding ||
          entry.at !== event.at || !entry.ruleId.endsWith(`:${event.event}`) || event.actorAccountId !== expectedActor) {
        console.error(`BROKEN: finding ${f.evidenceId} has an unlinked handling event at entry ${event.seq}.`); process.exit(1);
      }
    }
  }
}
const GENESIS = '0'.repeat(64);
// An export that lists no entries used to skip every check below and print OK. That is the worst possible answer: an emptied or
// rewound log exports as zero entries, and the auditor's own tool blesses it. Nothing is OK unless the export says so and proves it.
if (Array.isArray(bundle.missing) && bundle.missing.length) {
  console.error(`BROKEN: the log claims ${bundle.totalEntries} entries but storage could not produce ${bundle.missing.length} of them: ${bundle.missing.slice(0, 20).join(', ')}${bundle.missing.length > 20 ? ', …' : ''}`);
  process.exit(1);
}
if (bundle.beyondIndex != null) {
  console.error(`BROKEN: entry ${bundle.beyondIndex} is in storage but the index says the log ends before it. The index was rewound or lost, so this export does not show the whole log.`);
  process.exit(1);
}
for (const entry of bundle.entries) {
  const a = entry.approval;
  if (a && (!a.approvedBy || !a.editedBy || !a.findingId || !a.approvedAt || a.attestation !== APPLY_ATTESTATION_TEXT || !(a.selfApplied === null || typeof a.selfApplied === 'boolean'))) {
    console.error(`BROKEN: entry ${entry.seq} has incomplete Apply approval metadata.`);
    process.exit(1);
  }
  const h = entry.handling;
  if (h && (!(h.findingId || h.actorAccountId) || (h.findingId != null && typeof h.findingId !== 'string') || (h.actorAccountId != null && typeof h.actorAccountId !== 'string'))) { console.error(`BROKEN: entry ${entry.seq} has incomplete finding-history metadata.`); process.exit(1); }
}
if (!bundle.entries.length) {
  if (bundle.totalEntries === 0 && bundle.head === GENESIS) { console.log('OK: an empty log (no entries have ever been recorded).'); process.exit(0); }
  console.error(`BROKEN: this export lists no entries but claims a log of ${bundle.totalEntries} with head ${String(bundle.head).slice(0, 12)}…`);
  process.exit(1);
}
const r = verifyChain(bundle.entries, { startSeq: bundle.from, startPrevHash: bundle.startPrevHash });
if (!r.ok) { console.error(`BROKEN at entry ${r.brokenAt}: ${r.reason}`); process.exit(1); }
if (bundle.from + bundle.entries.length !== bundle.totalEntries) { console.error(`BROKEN: the export ends at entry ${bundle.from + bundle.entries.length - 1} but the log claims ${bundle.totalEntries} entries.`); process.exit(1); }
if (r.head !== bundle.head) { console.error('BROKEN: the last entry does not match the stated head.'); process.exit(1); }
const approvals = bundle.entries.filter((e) => e.approval).length;
console.log(`OK: ${bundle.entries.length} entries (${bundle.from} to ${bundle.from + bundle.entries.length - 1} of ${bundle.totalEntries}), ${approvals} Apply approval record(s), head ${bundle.head.slice(0, 12)}…${pack ? `; evidence pack has ${pack.findings.length} finding(s) for ${pack.issueKey}` : ''}`);
