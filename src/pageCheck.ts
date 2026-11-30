import { check } from './engine.ts';
import { deriveTargetVersion } from './adapters.ts';
import type { Issue, Page, WorkItem } from './types.ts';
import type { PageBody } from './release.ts';
import { ruleInfo } from './ruleCatalog.ts';

// Confluence byline: does the page being viewed contradict a work item it names? Pairs the viewed page with up to MAX_KEYS work item keys
// found in its own text, using the same rules as the Jira panel. Read-only. It reports only rule, plain summary and work item key.

const KEY = /(?<![A-Za-z0-9-])[A-Z][A-Z0-9_]+-\d+(?![0-9])/g;
export const MAX_KEYS = 5;
const NAMES_NONE = /does not name any Jira work item/;

export const ruleName = (id: string) => ruleInfo(id)?.name ?? 'Rule';

export interface PageIssue { ruleId: string; rule: string; severity: 'block' | 'warn'; summary: string; key: string }
export type PageCheck =
  | { status: 'issues'; issues: PageIssue[]; checked: string[]; skipped: { key: string; reason: string }[] }
  | { status: 'clean'; checked: string[]; skipped: { key: string; reason: string }[] }
  | { status: 'unchecked'; reason: string };

export interface PageCheckDeps {
  loadPage: (pageId: string) => Promise<PageBody | null>;
  loadIssue: (key: string) => Promise<Issue>;
  getTransition: (key: string) => Promise<{ at: string; by: string | null; basis?: 'status' | 'created' } | null>;
}

export async function checkPage(pageId: string, d: PageCheckDeps): Promise<PageCheck> {
  const body = await d.loadPage(pageId);
  if (body == null) return { status: 'unchecked', reason: 'this page could not be read with your permissions' };
  const b = typeof body === 'string' ? { text: body } : body;
  const text = `${(b as { title?: string }).title ?? ''}\n${b.text}`;
  const keys = [...new Set(text.match(KEY) ?? [])].slice(0, MAX_KEYS);
  if (!keys.length) return { status: 'unchecked', reason: 'this page does not name any Jira work item' };
  const page: Page = { id: pageId, title: '', modifiedAt: '', ...(b as object), text: b.text } as Page;

  const loaded = new Map<string, Issue>();
  const skipped: { key: string; reason: string }[] = [];
  for (const k of keys) {
    try { loaded.set(k, await d.loadIssue(k)); } catch (e) {
      const s = (e as { status?: number } | null)?.status;
      if (s === 429 || (e as { name?: string } | null)?.name === 'NEEDS_AUTHENTICATION_ERR') throw e;
      skipped.push({ key: k, reason: s === 404 || s === 403 ? 'not found or not visible to you' : 'could not be read' });
    }
  }
  const issues: PageIssue[] = [];
  const checked: string[] = [];
  // Each loaded ticket's last status change, read once up front: the work item under test needs its own, and R6 needs the closing time of the others.
  const transitions = new Map<string, { at: string; by: string | null; basis?: 'status' | 'created' } | null>(await Promise.all([...loaded.keys()].map(async (k) => [k, await d.getTransition(k)] as const)));
  for (const [key, issue] of loaded) {
    const apiVersion = deriveTargetVersion(issue);
    const transition = transitions.get(key) ?? null;
    if (!apiVersion) { skipped.push({ key, reason: 'no target version on the work item' }); continue; }
    if (!transition) { skipped.push({ key, reason: 'no status change recorded' }); continue; }
    const workItem: WorkItem = { ...issue, apiVersion, statusChangedAt: transition.at, statusChangedBy: transition.by, statusChangedBasis: transition.basis, text: [issue.summary, issue.description].filter(Boolean).join('\n') };
    const cited = Object.fromEntries([...loaded].filter(([k, i]) => k !== key && i.status).map(([k, i]) => [k, { status: i.status, ...(transitions.get(k)?.at ? { changedAt: transitions.get(k)!.at } : {}) }]));
    checked.push(key);
    for (const f of check({ workItem, page, siblings: [page], cited }).findings) {
      if (f.severity === 'info') continue;
      issues.push({ ruleId: f.ruleId, rule: ruleName(f.ruleId), severity: f.severity, summary: f.summary, key });
    }
  }
  return issues.length ? { status: 'issues', issues, checked, skipped } : checked.length ? { status: 'clean', checked, skipped } : { status: 'unchecked', reason: skipped.map((s) => `${s.key}: ${s.reason}`).join('; ') || 'nothing to compare' };
}

/** The byline title for a result. */
export function bylineTitle(r: PageCheck | { status: 'error' }): string {
  if (r.status === 'issues') return `Same Page: ${r.issues.length} issue${r.issues.length === 1 ? '' : 's'}`;
  if (r.status === 'clean') return 'Same Page: no issues';
  if (r.status === 'unchecked') return NAMES_NONE.test(r.reason) ? 'Same Page: names no work item' : 'Same Page: not checked';
  return 'Same Page: could not check';
}

/** What the tooltip says, so a visitor learns what the label means and what to do about it. Short on purpose. */
export function bylineTooltip(r: PageCheck | { status: 'error' }): string {
  if (r.status === 'issues') return 'This page disagrees with a Jira work item it names. Click for the details.';
  if (r.status === 'clean') return 'Checked against the Jira work items this page names. The fixed rules found no contradiction.';
  if (r.status === 'unchecked') return NAMES_NONE.test(r.reason)
    ? 'Write a Jira work item key such as PAY-123 on this page and Same Page will check the page against that work item.'
    : 'Not checked. Click to see why. This is not a clean result.';
  return 'Checked against the Jira work items this page names';
}
