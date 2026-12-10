import { createHash } from 'node:crypto';
import { canonicalize, nextEntry, verifyChain } from './ledger.ts';
import type { LedgerEntry } from './ledger.ts';

export interface ClosedActor { accountId: string; displayName?: string }
export interface JiraActorStatus { accountId?: string; active?: boolean; displayName?: string; missing?: boolean }
export interface ErasureReceipt { issueKey: string; seq: number; entryHash: string; at: string; ruleId: string }

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');
const ISSUE_KEY = /^[A-Z][A-Z0-9_]+-\d+$/;
/** Free-text fields that can hold a legacy display name. Identity fields are listed separately so a name cannot rewrite a finding id or attestation. */
const IDENTITY_KEYS = new Set(['approvedBy', 'editedBy', 'actorAccountId']);
const TEXT_KEYS = new Set(['snippet', 'text', 'note', 'reason', 'summary', 'title', 'message', 'comment']);

/** Stable pseudonym for an actor. This is pseudonymization, not a claim of irreversible anonymization. */
export const anonymizedActorToken = (accountId: string): string => `anon-${sha256(accountId).slice(0, 24)}`;

export function actorAccountIds(chain: LedgerEntry[]): string[] {
  const ids = new Set<string>();
  for (const entry of chain) {
    for (const id of [entry.approval?.approvedBy, entry.approval?.editedBy, entry.handling?.actorAccountId]) {
      if (id && !id.startsWith('anon-')) ids.add(id);
    }
  }
  return [...ids].sort();
}

/**
 * Selects actors the weekly job may pseudonymize.
 * An explicit `active: false` or `missing: true` (Jira 404) closes an actor.
 * Active accounts, and lookups that failed or were omitted, are kept.
 */
export function closedActorsFromStatus(requested: string[], users: JiraActorStatus[]): ClosedActor[] {
  const wanted = new Set(requested);
  const found = new Map<string, ClosedActor>();
  for (const user of users) {
    if (!user.accountId || !wanted.has(user.accountId) || user.accountId.startsWith('anon-')) continue;
    if (user.active !== false && user.missing !== true) continue;
    const displayName = user.displayName && user.displayName.length >= 3 && user.displayName !== user.accountId ? user.displayName : undefined;
    found.set(user.accountId, { accountId: user.accountId, ...(displayName ? { displayName } : {}) });
  }
  return [...found.values()];
}

/** Latest Apply receipt per work item after a rewrite. These are the anchors the weekly job refreshes. */
export function currentAppliedReceipts(chain: LedgerEntry[]): ErasureReceipt[] {
  const latest = new Map<string, ErasureReceipt>();
  for (const entry of chain) {
    if (!entry.issueKey || !ISSUE_KEY.test(entry.issueKey) || !entry.approval || !entry.ruleId.endsWith(':APPLIED')) continue;
    latest.set(entry.issueKey, { issueKey: entry.issueKey, seq: entry.seq, entryHash: entry.entryHash, at: entry.at, ruleId: entry.ruleId });
  }
  return [...latest.values()];
}

const scrubString = (value: string, actors: ClosedActor[], key: string | undefined): { value: string; changed: boolean } => {
  const allowId = key !== undefined && (IDENTITY_KEYS.has(key) || TEXT_KEYS.has(key));
  const allowName = key !== undefined && TEXT_KEYS.has(key);
  if (!allowId && !allowName) return { value, changed: false };
  let out = value;
  for (const actor of actors) {
    const token = anonymizedActorToken(actor.accountId);
    if (allowId && actor.accountId && !actor.accountId.startsWith('anon-')) out = out.split(actor.accountId).join(token);
    if (allowName && actor.displayName) out = out.split(actor.displayName).join(token);
  }
  return { value: out, changed: out !== value };
};

const replaceText = (value: unknown, actors: ClosedActor[], key?: string): { value: unknown; changed: boolean } => {
  if (typeof value === 'string') return scrubString(value, actors, key);
  if (Array.isArray(value)) {
    let changed = false;
    const out = value.map((item) => { const next = replaceText(item, actors, key); changed ||= next.changed; return next.value; });
    return { value: out, changed };
  }
  if (value && typeof value === 'object') {
    let changed = false;
    const out: Record<string, unknown> = {};
    for (const [childKey, item] of Object.entries(value)) {
      const next = replaceText(item, actors, childKey);
      out[childKey] = next.value;
      changed ||= next.changed;
    }
    return { value: out, changed };
  }
  return { value, changed: false };
};

/**
 * Rebuilds a chain-valid history with closed actor IDs replaced by stable tokens.
 * Known display names are removed only from free-text fields. Returns the same array when nothing changes.
 */
export function anonymizeClosedActors(chain: LedgerEntry[], closed: ClosedActor[], at = new Date().toISOString()): LedgerEntry[] {
  const actors = closed.filter((actor) => actor.accountId && !actor.accountId.startsWith('anon-'));
  if (!actors.length || !chain.length) return chain;
  const closedIds = new Set(actors.map((actor) => actor.accountId));
  const rewritten: LedgerEntry[] = [];
  let previous = '0'.repeat(64);
  let entriesChanged = 0;
  for (const entry of chain) {
    const source = structuredClone(entry);
    delete (source as { entryHash?: string }).entryHash;
    const actorFields = replaceText({ approval: source.approval, handling: source.handling }, actors);
    const evidence = source.evidence === undefined ? undefined : replaceText(source.evidence, actors);
    const core = source as unknown as Record<string, unknown>;
    delete core.evidence;
    delete core.entryHash;
    if (actorFields.changed) Object.assign(core, actorFields.value);
    const evidenceValue = evidence?.value as LedgerEntry['evidence'];
    if (evidenceValue !== undefined) {
      core.evidenceHash = evidence?.changed ? sha256(canonicalize(evidenceValue)) : source.evidenceHash;
    }
    core.prevHash = previous;
    const oldActorIds = [entry.approval?.approvedBy, entry.approval?.editedBy, entry.handling?.actorAccountId].filter((id): id is string => Boolean(id));
    if (oldActorIds.some((id) => closedIds.has(id)) || evidence?.changed || actorFields.changed) entriesChanged++;
    const entryHash = sha256(canonicalize(core));
    const next = { ...core, ...(evidenceValue !== undefined ? { evidence: evidenceValue } : {}), entryHash } as LedgerEntry;
    rewritten.push(next);
    previous = entryHash;
  }
  if (!entriesChanged || !verifyChain(rewritten).ok) return chain;
  const tokens = [...new Set(actors.map((actor) => anonymizedActorToken(actor.accountId)))].sort();
  const erasure = nextEntry({ seq: rewritten.length, prevHash: previous }, {
    ruleId: 'PRIVACY:ACTOR_ANONYMIZATION',
    evidence: { workItem: {} },
    privacyErasure: { actorTokens: tokens, entriesChanged },
  }, () => at);
  const withEvent = [...rewritten, erasure];
  return verifyChain(withEvent).ok ? withEvent : chain;
}

export function verifyAnonymizedChain(chain: LedgerEntry[]): boolean {
  return verifyChain(chain).ok;
}
