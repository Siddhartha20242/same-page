import { getLedgerEntry, headOf } from './ledgerStore.ts';
import type { KV } from './ledgerStore.ts';
import type { LedgerEntry } from './ledger.ts';

// An export of the audit chain an auditor can verify without trusting the app: entries with their hashes, the hash that precedes the first one,
// and the head. It holds no page text (evidence is represented by its hash). It is hash-chained, not signed: it proves the listed entries are intact
// and in order, and a release's head hash can be compared with the copy anchored on the Jira work item. Verify it with scripts/verify-export.mjs.

export interface AuditExport {
  samePageAudit: 1; exportedAt: string; totalEntries: number; from: number; startPrevHash: string; head: string;
  entries: Pick<LedgerEntry, 'seq' | 'prevHash' | 'at' | 'ruleId' | 'issueKey' | 'evidenceHash' | 'entryHash' | 'approval' | 'handling' | 'privacyErasure'>[];
  /** Positions the log claims to hold that storage could not produce. An export has to state its own holes: dropping an unreadable
   *  entry and saying nothing turns a gap into a shorter list, and a shorter list looks exactly like a complete one. */
  missing: number[];
  /** Set when an entry exists past the end the index claims. An export is built FROM the index, so a lost or rewound index would
   *  otherwise produce a small, perfectly valid-looking bundle — and a deleted history would export as "an empty log". */
  beyondIndex?: number;
}

export async function buildAuditExport(kv: KV, { max = 200, now = () => new Date().toISOString() }: { max?: number; now?: () => string } = {}): Promise<AuditExport> {
  const { length, head, generation = 0 } = await headOf(kv);
  const from = Math.max(0, length - Math.min(Math.max(1, max), 2000));
  const entries: AuditExport['entries'] = [];
  const missing: number[] = [];
  for (let i = from; i < length; i++) {
    const e = await getLedgerEntry(kv, i, generation);
    if (e) entries.push({ seq: e.seq, prevHash: e.prevHash, at: e.at, ruleId: e.ruleId, issueKey: e.issueKey, evidenceHash: e.evidenceHash, entryHash: e.entryHash, ...(e.approval ? { approval: e.approval } : {}), ...(e.handling ? { handling: e.handling } : {}), ...(e.privacyErasure ? { privacyErasure: e.privacyErasure } : {}) });
    else missing.push(i);
  }
  const past = await getLedgerEntry(kv, length, generation).catch(() => null);
  return { samePageAudit: 1, exportedAt: now(), totalEntries: length, from, startPrevHash: entries[0]?.prevHash ?? '0'.repeat(64), head, entries, missing, ...(past ? { beyondIndex: length } : {}) };
}
