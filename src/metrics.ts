// Impact counters, kept per installation in the app's own storage so a pilot produces numbers instead of anecdotes. Counts only:
// no page text, no titles, no people. Best effort: a storage hiccup must never break the panel or the gate, so nothing here throws.

export interface MetricStore { get(key: string): Promise<unknown>; set(key: string, value: unknown): Promise<unknown> }
export interface Counts { seen: number; applied: number; dismissed: number; snoozed: number; reviewTasks: number; gateBlocks: number; /** Transitions the gate would have refused while in watch-only mode. */ gateWouldBlock: number; /** Transitions let through by a break-glass override. */ gateOverrides: number }
export type SeenByRule = Record<string, number>;

const KEY = 'metrics:counts';
const ZERO: Counts = { seen: 0, applied: 0, dismissed: 0, snoozed: 0, reviewTasks: 0, gateBlocks: 0, gateWouldBlock: 0, gateOverrides: 0 };
const MAX_NEW_PER_CALL = 25;

export async function readCounts(store: MetricStore): Promise<Counts> {
  try {
    const v = ((await store.get(KEY)) ?? {}) as Record<string, unknown>;
    return Object.fromEntries(Object.keys(ZERO).map((k) => [k, typeof v[k] === 'number' && v[k]! >= 0 ? v[k] : 0])) as unknown as Counts;
  } catch { return { ...ZERO }; }
}

export async function bump(store: MetricStore, field: keyof Counts, by = 1): Promise<void> {
  try { const c = await readCounts(store); c[field] += by; await store.set(KEY, c); } catch { /* never break the caller */ }
}

/** Counts each finding id once, the first time it is shown. A finding that returns after a fix is a new id only if its evidence changed. */
/** `record` writes the finding's first-seen event. If it reports failure the mark is undone, so the finding is retried (and counted) the next time it is shown instead of its event being lost. */
export async function markSeen(store: MetricStore, ids: string[], record?: (id: string) => Promise<boolean>, ruleForId?: (id: string) => string | undefined): Promise<string[]> {
  const firsts: string[] = [];
  try {
    let fresh = 0;
    for (const id of [...new Set(ids)].slice(0, MAX_NEW_PER_CALL)) {
      const key = `metrics:seen:${id}`.slice(0, 200);
      if (!(await store.get(key))) {
        await store.set(key, 1);
        if (record && !(await record(id))) { await store.set(key, 0); continue; }
        fresh++; firsts.push(id);
        const ruleId = ruleForId?.(id);
        if (ruleId) {
          const key = 'metrics:seen-by-rule';
          const byRule = ((await store.get(key)) ?? {}) as SeenByRule;
          const cur = Math.max(0, Math.floor(Number(byRule[ruleId]) || 0));
          await store.set(key, { ...byRule, [ruleId]: cur + 1 });
        }
      }
    }
    if (fresh) await bump(store, 'seen', fresh);
  } catch { /* best effort */ }
  return firsts;
}
