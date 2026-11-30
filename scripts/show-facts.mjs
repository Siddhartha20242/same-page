// Prints what the fact rules actually read out of a line, which is the first thing to look at when a rule fires
// when it should not, or stays quiet when it should fire. Replaces three unnamed debug scripts.
//
//   node scripts/show-facts.mjs "Timeout is 30 seconds."        a line of text
//   node scripts/show-facts.mjs --case R-012 H-004              fixture cases, by id, from any fixture set
//
// Each fact prints as kind/unit=value with the subject words it was tied to, because a fact that shares fewer than
// two subject words with the other side is deliberately not compared.
import { extractFacts } from '../src/factRules.ts';

const args = process.argv.slice(2);
const byId = args[0] === '--case';
const rest = byId ? args.slice(1) : args;
if (!rest.length) { console.error('usage: node scripts/show-facts.mjs "some line"   |   node scripts/show-facts.mjs --case <id>…'); process.exit(2); }

const show = (text) => extractFacts(text).flatMap((e) =>
  e.facts.map((f) => `  ${f.kind}/${f.unit}=${f.value} ${JSON.stringify([...f.subject])}${f.qual ? ` qual=${f.qual}` : ''}  | ${e.lines[0].trim().slice(0, 70)}`));

if (!byId) {
  for (const text of rest) { console.log(JSON.stringify(text)); const out = show(text); console.log(out.length ? out.join('\n') : '  (no facts)'); }
} else {
  const { realistic } = await import('../fixtures/realistic.ts');
  const { heldout } = await import('../fixtures/heldout.ts');
  const { heldout2 } = await import('../fixtures/heldout2.ts');
  const all = [...realistic, ...heldout, ...heldout2];
  for (const id of rest) {
    const c = all.find((x) => x.id === id);
    if (!c) { console.log(`${id}: not found in any fixture set`); continue; }
    for (const [side, text] of [['ticket', c.ticket], ['page', c.page]]) {
      console.log(`${id} ${side}`);
      const out = show(text);
      console.log(out.length ? out.join('\n') : '  (no facts)');
    }
  }
}
