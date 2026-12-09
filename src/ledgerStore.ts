import { nextEntry, verifyChain, compactEntry, GENESIS } from './ledger.ts';
import type { LedgerEntry, VerifyResult } from './ledger.ts';
import type { Finding } from './types.ts';

/** Forge KVS get/set. Stored values are dynamic JSON, so they are typed `any` at this boundary only. */
export interface KV { get(key: string): Promise<any>; set(key: string, value: unknown): Promise<unknown> } // eslint-disable-line @typescript-eslint/no-explicit-any
export interface LedgerHead { length: number; head: string }
export interface AnchorRecord { ledgerLength: number; ledgerHead: string }

// The ledger on Forge KVS, one entry per key. Checked against the docs: a single value is limited to 240 KiB
// (so the whole chain in one array breaks after a few hundred entries), keys are limited to 500 characters,
// and there is no hard total-storage cap (storage is billed above a free allowance). `kv` is { get, set }.
// Writes are entry first, then head: a crash between them leaves an orphan entry that the next append overwrites.

const HEAD = 'ledger:head';
const entryKey = (seq: number) => `ledger:e:${seq}`;

// Two requests can append at once. Forge storage has no conditional write on plain keys, so a writer reads its entry back and publishes the head
// pointer ONLY after confirming that the entry in storage is its own. Order matters: writing the head first and checking afterwards leaves the loser
// holding a head key that names an entry which no longer exists, and on its next try it chains onto that vanished hash — a previous-hash mismatch
// that never heals and reads, forever, as tampering. So a writer that lost the race chains onto the entry that actually landed, never onto the head key.
// A narrow window remains (an overwrite landing between the read-back and the head write), in which one event can be lost; docs/limits.md says so.
const APPEND_TRIES = 5;
const MAX_SCAN = 12;
export async function appendToStore(kv: KV, finding: Pick<Finding, 'ruleId' | 'evidence'> & { audit?: import('./applyAttestation.ts').ApplyAudit; handling?: { findingId?: string; actorAccountId?: string } }, now?: () => string): Promise<LedgerEntry> {
  let at = 0;
  let scans = 0;
  for (let attempt = 0; attempt < APPEND_TRIES;) {
    const head: LedgerHead = (await kv.get(HEAD)) ?? { length: 0, head: GENESIS };
    const seq = Math.max(at, head.length);

    // Never write over a position somebody else has taken. Overwriting loses their event, and worse, a later entry may already
    // link to the entry being replaced, which breaks the log for good. An occupied position means "move along", not "push past".
    // Stepping over a taken position is not a failed attempt, or a busy moment would spend all the tries before writing anything.
    if (await kv.get(entryKey(seq))) { at = seq + 1; if (++scans > MAX_SCAN) break; continue; }
    attempt++;

    // The index gives the POSITION; the hash to link to is read from the entry itself, because an index key can be left naming
    // an entry a concurrent writer has since replaced. Storage is the authority. When the previous entry is missing the log is
    // already broken, so the index's hash is all there is: verification then reports the gap rather than this append hiding it.
    let prevHash = seq === 0 ? GENESIS : head.head;
    if (seq > 0) {
      const prev: LedgerEntry | undefined = await kv.get(entryKey(seq - 1));
      if (typeof prev?.entryHash === 'string') prevHash = prev.entryHash;
    }
    const entry = nextEntry({ seq, prevHash }, finding, now);
    await kv.set(entryKey(seq), entry);
    if ((await kv.get(entryKey(seq)))?.entryHash !== entry.entryHash) { at = seq + 1; continue; }
    await kv.set(HEAD, { length: seq + 1, head: entry.entryHash });
    // Looked at once more on purpose. A writer that passed its own occupancy check just before ours can still land on top of us
    // after we read back, and without this the event would be reported as recorded while no longer being in the log.
    if ((await kv.get(entryKey(seq)))?.entryHash !== entry.entryHash) { at = seq + 1; continue; }
    return entry;
  }
  // Never hand back an entry that is not in the log. The Apply path anchors the hash it gets back onto the Jira work item as a receipt, and a
  // receipt pointing at an entry no auditor can find reads later as a rewritten history. Callers treat sealing as best effort and log the failure.
  throw new Error('could not append to the audit log: another writer took the same position three times');
}

export async function headOf(kv: KV): Promise<LedgerHead> { return (await kv.get(HEAD)) ?? { length: 0, head: GENESIS }; }

// Walks the log in pages so verification never loads it all at once.
export async function verifyStored(kv: KV, { pageSize = 100 }: { pageSize?: number } = {}): Promise<VerifyResult | { ok: false; reason: string } | { ok: true; length: number; head: string }> {
  const { length, head } = await headOf(kv);
  let prevHash = GENESIS;
  for (let from = 0; from < length; from += pageSize) {
    const page: LedgerEntry[] = await Promise.all(Array.from({ length: Math.min(length, from + pageSize) - from }, (_, k) => kv.get(entryKey(from + k))));      // a page is read together
    if (page.some((e) => !e)) return { ok: false, reason: 'an entry is missing' };
    const v = verifyChain(page, { startSeq: from, startPrevHash: prevHash });
    if (!v.ok) return v;
    prevHash = v.head;
  }
  if (prevHash !== head) return { ok: false, reason: 'head pointer does not match the last entry' };
  // The entries ARE the log; `ledger:head` is only an index into them. Without this one read, losing or rewinding that single key
  // would read as a verified EMPTY log: headOf falls back to length 0, the loop above runs zero times, and every surviving entry
  // goes unread and unreported. A clean bill of health for a deleted history is the one answer an audit trail must never give,
  // so we always look one position past the stated end.
  let past: LedgerEntry | undefined;
  try { past = await kv.get(entryKey(length)); } catch { past = undefined; }
  if (past) {
    const continues = past.prevHash === prevHash && past.seq === length;
    return {
      ok: false,
      reason: continues
        ? `the index says the log holds ${length} ${length === 1 ? 'entry' : 'entries'}, but entry ${length} is in storage and links on correctly: the index is behind the log (a lost index key, or an append still in flight)`
        : `entry ${length} is in storage but does not belong at the end of this log: the index was rewound or history was rewritten`,
    };
  }
  return { ok: true, length, head };
}

// After a release is anchored, drop the stored evidence text for old entries. The chain and anchors still verify.
export async function compactStored(kv: KV, { from = 0, to }: { from?: number; to: number }): Promise<void> {
  for (let seq = from; seq <= to; seq++) {
    const e = await kv.get(entryKey(seq));
    if (e && e.evidence !== undefined) await kv.set(entryKey(seq), compactEntry(e));
  }
}

export async function verifyAnchorStored(kv: KV, record: AnchorRecord): Promise<{ ok: true } | { ok: false; reason: string }> {
  const v = await verifyStored(kv);
  if (!v.ok) return { ok: false, reason: `ledger invalid: ${v.reason}` };
  if (v.length < record.ledgerLength) return { ok: false, reason: 'history was shortened since the anchor' };
  const at = record.ledgerLength === 0 ? GENESIS : (await kv.get(entryKey(record.ledgerLength - 1))).entryHash;
  return at === record.ledgerHead ? { ok: true } : { ok: false, reason: 'history was rewritten since the anchor' };
}

/** The latest ledger entries a viewer may see, oldest first. Entries name work items, so a Jira administrator sees the latest site-wide and anyone else only the
 *  entries for the work item they are looking at. */
export function recentForViewer<T extends { issueKey?: string | null }>(entries: (T | undefined | null)[], { admin, current, max = 8 }: { admin: boolean; current?: string; max?: number }): T[] {
  return entries.filter((e): e is T => Boolean(e) && (admin || (current !== undefined && e!.issueKey === current))).slice(-max);
}

