import { appendToStore } from './ledgerStore.ts';
import type { KV } from './ledgerStore.ts';

/** Record a built-in severity change in the same hash chain as handling events. This is tamper-evident, not signed. */
export async function recordSeverityChange(
  store: KV,
  { ruleId, before, after, actor, now = () => new Date().toISOString() }: { ruleId: string; before: string; after: string; actor: string; now?: () => string },
) {
  if (before === after) return false;
  const at = now();
  const snippet = `Severity changed ${before} → ${after}; actor ${String(actor || 'unknown').slice(0, 80)}`;
  await appendToStore(store, {
    ruleId: `${ruleId}:POLICY_CHANGED`,
    evidence: { page: { modifiedAt: at, snippet }, workItem: { key: 'POLICY' } },
  });
  return true;
}
