import { nextEntry, verifyChain, compactEntry, GENESIS } from './ledger.ts';
import type { LedgerEntry, VerifyResult } from './ledger.ts';
import type { Finding } from './types.ts';

/** Forge KVS get/set. Stored values are dynamic JSON, so they are typed `any` at this boundary only. */
export interface KVSetOptions { keyPolicy?: 'OVERRIDE' | 'FAIL_IF_EXISTS'; ttl?: { value: number; unit: 'SECONDS' | 'MINUTES' | 'HOURS' | 'DAYS' } }
export interface KV { get(key: string): Promise<any>; set(key: string, value: unknown, options?: KVSetOptions): Promise<unknown>; delete?(key: string): Promise<void> } // eslint-disable-line @typescript-eslint/no-explicit-any
export interface LedgerHead { length: number; head: string; generation?: number }
export interface AnchorRecord { ledgerLength: number; ledgerHead: string }

// The ledger on Forge KVS, one entry per key. Checked against the docs: a single value is limited to 240 KiB
// (so the whole chain in one array breaks after a few hundred entries), keys are limited to 500 characters,
// and there is no hard total-storage cap (storage is billed above a free allowance). `kv` is { get, set }.
// Writes are entry first, then head: a crash between them leaves an orphan entry that the next append overwrites.

const HEAD = 'ledger:head';
const ACTIVE_GENERATION = 'ledger:active-generation';
const LOCK = 'ledger:write-lock';
const CLEANUP = 'ledger:erasure-cleanup';
const entryKey = (seq: number, generation = 0) => generation === 0 ? `ledger:e:${seq}` : `ledger:g${generation}:e:${seq}`;
const localLocks = new WeakMap<object, Promise<void>>();
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Serializes writers with a per-invocation queue and, on Forge KVS, a shared fail-if-exists lease. */
async function withLedgerLock<T>(kv: KV, action: () => Promise<T>): Promise<T> {
  const key = kv as object;
  const previous = localLocks.get(key) ?? Promise.resolve();
  let releaseLocal!: () => void;
  const turn = new Promise<void>((resolve) => { releaseLocal = resolve; });
  localLocks.set(key, previous.then(() => turn));
  await previous;
  let acquired = false;
  try {
    if (kv.delete) {
      for (let attempt = 0; attempt < 60; attempt++) {
        try {
          await kv.set(LOCK, { at: new Date().toISOString() }, { keyPolicy: 'FAIL_IF_EXISTS', ttl: { value: 5, unit: 'MINUTES' } });
          acquired = true;
          break;
        } catch {
          if (attempt === 59) throw new Error('audit log is busy; retry the action');
          await pause(50);
        }
      }
    }
    return await action();
  } finally {
    if (acquired) await kv.delete?.(LOCK).catch(() => undefined);
    releaseLocal();
  }
}

export async function getLedgerEntry(kv: KV, seq: number, generation = 0): Promise<LedgerEntry | undefined> {
  return (await kv.get(entryKey(seq, generation))) as LedgerEntry | undefined;
}

// Two requests can append at once. Forge storage has no conditional write on plain keys, so a writer reads its entry back and publishes the head
// pointer ONLY after confirming that the entry in storage is its own. Order matters: writing the head first and checking afterwards leaves the loser
// holding a head key that names an entry which no longer exists, and on its next try it chains onto that vanished hash — a previous-hash mismatch
// that never heals and reads, forever, as tampering. So a writer that lost the race chains onto the entry that actually landed, never onto the head key.
// A narrow window remains (an overwrite landing between the read-back and the head write), in which one event can be lost; docs/limits.md says so.
const APPEND_TRIES = 5;
const MAX_SCAN = 12;
export async function appendToStore(kv: KV, finding: Pick<Finding, 'ruleId' | 'evidence'> & { audit?: import('./applyAttestation.ts').ApplyAudit; handling?: { findingId?: string; actorAccountId?: string } }, now?: () => string): Promise<LedgerEntry> {
  return withLedgerLock(kv, async () => {
  let at = 0;
  let scans = 0;
  for (let attempt = 0; attempt < APPEND_TRIES;) {
    const head: LedgerHead = (await kv.get(HEAD)) ?? { length: 0, head: GENESIS };
    const generation = head.generation ?? Number(await kv.get(ACTIVE_GENERATION) ?? 0);
    const seq = Math.max(at, head.length);

    // Never write over a position somebody else has taken. Overwriting loses their event, and worse, a later entry may already
    // link to the entry being replaced, which breaks the log for good. An occupied position means "move along", not "push past".
    // Stepping over a taken position is not a failed attempt, or a busy moment would spend all the tries before writing anything.
    if (await kv.get(entryKey(seq, generation))) { at = seq + 1; if (++scans > MAX_SCAN) break; continue; }
    attempt++;

    // The index gives the POSITION; the hash to link to is read from the entry itself, because an index key can be left naming
    // an entry a concurrent writer has since replaced. Storage is the authority. When the previous entry is missing the log is
    // already broken, so the index's hash is all there is: verification then reports the gap rather than this append hiding it.
    let prevHash = seq === 0 ? GENESIS : head.head;
    if (seq > 0) {
      const prev: LedgerEntry | undefined = await kv.get(entryKey(seq - 1, generation));
      if (typeof prev?.entryHash === 'string') prevHash = prev.entryHash;
    }
    const entry = nextEntry({ seq, prevHash }, finding, now);
    await kv.set(entryKey(seq, generation), entry);
    if ((await kv.get(entryKey(seq, generation)))?.entryHash !== entry.entryHash) { at = seq + 1; continue; }
    await kv.set(HEAD, { length: seq + 1, head: entry.entryHash, ...(generation ? { generation } : {}) });
    // Looked at once more on purpose. A writer that passed its own occupancy check just before ours can still land on top of us
    // after we read back, and without this the event would be reported as recorded while no longer being in the log.
    if ((await kv.get(entryKey(seq, generation)))?.entryHash !== entry.entryHash) { at = seq + 1; continue; }
    return entry;
  }
  // Never hand back an entry that is not in the log. The Apply path anchors the hash it gets back onto the Jira work item as a receipt, and a
  // receipt pointing at an entry no auditor can find reads later as a rewritten history. Callers treat sealing as best effort and log the failure.
  throw new Error('could not append to the audit log: another writer took the same position three times');
  });
}

export async function headOf(kv: KV): Promise<LedgerHead> {
  const head = await kv.get(HEAD) as LedgerHead | undefined;
  if (head) return head;
  const generation = Number(await kv.get(ACTIVE_GENERATION) ?? 0);
  return { length: 0, head: GENESIS, ...(generation ? { generation } : {}) };
}

// Walks the log in pages so verification never loads it all at once.
export async function verifyStored(kv: KV, { pageSize = 100 }: { pageSize?: number } = {}): Promise<VerifyResult | { ok: false; reason: string } | { ok: true; length: number; head: string }> {
  const { length, head, generation = 0 } = await headOf(kv);
  let prevHash = GENESIS;
  for (let from = 0; from < length; from += pageSize) {
    const page: LedgerEntry[] = await Promise.all(Array.from({ length: Math.min(length, from + pageSize) - from }, (_, k) => kv.get(entryKey(from + k, generation))));      // a page is read together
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
  try { past = await kv.get(entryKey(length, generation)); } catch { past = undefined; }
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
  const { generation = 0 } = await headOf(kv);
  for (let seq = from; seq <= to; seq++) {
    const e = await kv.get(entryKey(seq, generation));
    if (e && e.evidence !== undefined) await kv.set(entryKey(seq, generation), compactEntry(e));
  }
}

export async function verifyAnchorStored(kv: KV, record: AnchorRecord): Promise<{ ok: true } | { ok: false; reason: string }> {
  const v = await verifyStored(kv);
  if (!v.ok) return { ok: false, reason: `ledger invalid: ${v.reason}` };
  if (v.length < record.ledgerLength) return { ok: false, reason: 'history was shortened since the anchor' };
  const { generation = 0 } = await headOf(kv);
  const at = record.ledgerLength === 0 ? GENESIS : (await kv.get(entryKey(record.ledgerLength - 1, generation))).entryHash;
  return at === record.ledgerHead ? { ok: true } : { ok: false, reason: 'history was rewritten since the anchor' };
}

/** Stage and verify a replacement chain, atomically switch the head, then remove the superseded generation. */
export async function replaceStoredChain(kv: KV, entries: LedgerEntry[], expected?: LedgerHead): Promise<{ oldGeneration: number; newGeneration: number; oldLength: number }> {
  return withLedgerLock(kv, async () => {
    // Remove any abandoned stage from an earlier interrupted attempt before reusing its generation number.
    await cleanupPendingErasure(kv);
    const oldHead = await headOf(kv);
    const oldGeneration = oldHead.generation ?? 0;
    if (expected && (expected.length !== oldHead.length || expected.head !== oldHead.head || (expected.generation ?? 0) !== oldGeneration)) throw new Error('audit history changed during anonymization; retry on the next scheduled run');
    const verified = verifyChain(entries);
    if (!verified.ok || verified.length !== entries.length || entries.length < oldHead.length) throw new Error('replacement audit chain is invalid or incomplete');
    if (!kv.delete) throw new Error('storage delete is unavailable; refusing to switch to anonymized history');
    const newGeneration = oldGeneration + 1;
    // Record the stage before writing any entries so a later invocation can remove a partial stage.
    await kv.set(CLEANUP, { oldGeneration, oldLength: oldHead.length, targetGeneration: newGeneration, targetLength: entries.length });
    for (let from = 0; from < entries.length; from += 25) {
      await Promise.all(entries.slice(from, from + 25).map((entry) => kv.set(entryKey(entry.seq, newGeneration), entry)));
    }
    const staged: LedgerEntry[] = [];
    for (let from = 0; from < entries.length; from += 25) {
      const batch = await Promise.all(Array.from(
        { length: Math.min(25, entries.length - from) },
        (_, offset) => kv.get(entryKey(from + offset, newGeneration)),
      ));
      staged.push(...batch);
    }
    const stagedResult = verifyChain(staged);
    if (!stagedResult.ok || stagedResult.head !== verified.head) throw new Error('staged audit chain did not verify');
    await kv.set(ACTIVE_GENERATION, newGeneration);
    await kv.set(HEAD, { length: entries.length, head: verified.head, generation: newGeneration });
    // Cleanup is idempotent and retried by the weekly trigger if this invocation is interrupted.
    await cleanupPendingErasure(kv).catch(() => undefined);
    return { oldGeneration, newGeneration, oldLength: oldHead.length };
  });
}

export async function cleanupPendingErasure(kv: KV): Promise<void> {
  const pending = await kv.get(CLEANUP) as { oldGeneration?: number; oldLength?: number; targetGeneration?: number; targetLength?: number } | undefined;
  if (!pending || ![pending.oldGeneration, pending.oldLength, pending.targetGeneration, pending.targetLength].every(Number.isInteger)) return;
  const current = await headOf(kv);
  const switched = (current.generation ?? 0) === pending.targetGeneration && current.length >= pending.targetLength!;
  if (!switched) await kv.set(ACTIVE_GENERATION, current.generation ?? 0);
  const generation = switched ? pending.oldGeneration! : pending.targetGeneration!;
  const length = switched ? pending.oldLength! : pending.targetLength!;
  if (!kv.delete) throw new Error('storage delete is unavailable; old audit records could not be removed');
  for (let from = 0; from < length; from += 25) {
    await Promise.all(Array.from({ length: Math.min(25, length - from) }, (_, offset) => kv.delete!(entryKey(from + offset, generation))));
  }
  await kv.delete(CLEANUP);
}

/** The latest ledger entries a viewer may see, oldest first. Entries name work items, so a Jira administrator sees the latest site-wide and anyone else only the
 *  entries for the work item they are looking at. */
export function recentForViewer<T extends { issueKey?: string | null }>(entries: (T | undefined | null)[], { admin, current, max = 8 }: { admin: boolean; current?: string; max?: number }): T[] {
  return entries.filter((e): e is T => Boolean(e) && (admin || (current !== undefined && e!.issueKey === current))).slice(-max);
}

