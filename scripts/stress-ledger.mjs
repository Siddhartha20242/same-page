// Measures what concurrent writers actually do to the audit log: node scripts/stress-ledger.mjs [trials] [seed]
//
// Forge key-value storage has no conditional write, so two requests appending at the same moment can collide. This harness
// does not argue about that in prose: it runs the real appendToStore against a store that yields at random points, with two
// to five writers racing on every trial, and counts what went wrong. The numbers in docs/limits.md come from this script,
// and the seed is printed so any run can be reproduced. The store here yields far more aggressively than a network call
// would, so these figures are a pessimistic upper bound, not an expected rate.
//
//   broken      trials whose stored entries no longer form a valid hash chain
//   lost        trials where an append reported success but its entry is not in the log
//   rejected    appends that gave up and threw rather than return an entry they could not store
//   indexStale  trials where the entries are intact but ledger:head is behind them
import { appendToStore, headOf, verifyStored } from '../src/ledgerStore.ts';
import { verifyChain } from '../src/ledger.ts';

const TRIALS = Number(process.argv[2] ?? 400);
let seed = Number(process.argv[3] ?? 7);
const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);

const racy = () => {
  const m = new Map();
  const yieldTimes = async () => { for (let i = Math.floor(rnd() * 4); i >= 0; i--) await new Promise((r) => setImmediate(r)); };
  return {
    m,
    get: async (k) => { await yieldTimes(); return m.has(k) ? structuredClone(m.get(k)) : undefined; },
    set: async (k, v) => { await yieldTimes(); m.set(k, structuredClone(v)); },
  };
};

const startSeed = seed;
let broken = 0; let lost = 0; let rejected = 0; let indexStale = 0;
for (let t = 0; t < TRIALS; t++) {
  const kv = racy();
  const names = Array.from({ length: 2 + Math.floor(rnd() * 4) }, (_, i) => `w${i}`);
  const ok = await Promise.all(names.map((n) => appendToStore(kv, { ruleId: `R:${n}`, evidence: { workItem: { key: 'PAY-1' } } })
    .then(() => true).catch(() => { rejected++; return false; })));
  const { length } = await headOf(kv);
  const stored = Array.from({ length }, (_, i) => kv.m.get(`ledger:e:${i}`)).filter(Boolean);
  const chain = stored.length === length && verifyChain(stored).ok;
  if (!chain) broken++;
  const seen = new Set(stored.map((e) => e.ruleId));
  if (names.some((n, i) => ok[i] && !seen.has(`R:${n}`))) lost++;
  if (chain && !(await verifyStored(kv)).ok) indexStale++;
}
console.log(JSON.stringify({ trials: TRIALS, seed: startSeed, broken, lost, rejected, indexStale }));
