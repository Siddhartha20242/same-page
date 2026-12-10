import api, { assumeTrustedRoute, route } from '@forge/api';
import { kvs } from '@forge/kvs';
import { BUILT_IN_RULES } from './core/rules';
import { loadCustomRules } from './core/customRules';
import { loadDrift } from './core/drift';
import { canonDeps } from './canonDeps';
import { createDeps } from './core/atlassianDeps';
import { parseIssueKeys } from './core/mcpInput';
import { checkIssueDocs as check, scanIssues as scan, projectBrief as brief, listRules as rules, canonCheckTool as canonCheck, findingHistory as history, ruleHealth as health, impactSummary as impact, whatIfVersionTool as whatIf } from './core/tools';

// Forge action functions receive declared inputs as the payload. The manifest binds these handlers to Rovo and rovo:mcp.
const rulesNow = async () => [...BUILT_IN_RULES, ...(await loadCustomRules({ get: (k) => kvs.get(k), set: (k, v) => kvs.set(k, v) }))];
const baseDeps = () => createDeps({
  requestJira: (p) => api.asUser().requestJira(assumeTrustedRoute(p)),
  requestConfluence: (p) => api.asUser().requestConfluence(assumeTrustedRoute(p)),
});
const deps = async () => ({ ...baseDeps(), rules: await rulesNow() });

// Keep transient Forge/API/KVS errors useful to clients without exposing response bodies or page content.
const safely = async (tool: string, run: () => Promise<unknown>) => {
  try { return await run(); } catch (error) {
    // Forge must see this sentinel to trigger its product-consent flow; do not turn it into a normal tool result.
    if ((error as { name?: string } | null)?.name === 'NEEDS_AUTHENTICATION_ERR') throw error;
    const status = Number((error as { status?: number } | null)?.status);
    const retryable = status === 429 || status >= 500 || status === 0;
    const reason = status === 401 || status === 403
      ? 'Atlassian denied access for the signed-in user. Check product access and app consent.'
      : status === 404
        ? 'The requested Atlassian item was not found or is not visible to the signed-in user.'
        : status === 429
          ? 'Atlassian rate-limited this request. Retry later or with fewer items.'
          : status >= 500
            ? 'An Atlassian service is temporarily unavailable. Retry later.'
            : 'The check could not be completed. Retry later; if it continues, ask an administrator to review the app installation.';
    console.warn(`same-page tool ${tool} failed${Number.isFinite(status) && status ? ` (HTTP ${status})` : ''}`);
    return { status: 'error', tool, reason, retryable };
  }
};

// Logging only names the tool and the keys asked about, never page text.
export const checkIssueDocs = async (payload?: { issueKey?: string }) => {
  console.log("same-page tool check-issue-docs");
  return safely('check-against-decisions', async () => check({ issueKey: payload?.issueKey }, await deps()));
};
export const scanIssues = async (payload?: { issueKeys?: unknown }) => {
  console.log("same-page tool scan-issues");
  const input = parseIssueKeys(payload?.issueKeys);
  if (!input.ok) return { status: 'invalid_input', error: input.error, notice: 'No Atlassian data was read.' };
  return safely('scan-issues', async () => scan({ issueKeys: input.issueKeys }, await deps()));
};

export const projectBrief = async (payload?: { projectKey?: string; fixVersion?: string }) => {
  console.log('same-page tool project-brief');
  return safely('project-brief', async () => brief({ projectKey: payload?.projectKey, fixVersion: payload?.fixVersion }, {
    ...(await deps()),
    searchIssues: async (jql, limit) => {
      const res = await api.asUser().requestJira(route`/rest/api/3/search/jql?jql=${jql}&fields=summary&maxResults=${limit}`);
      if (!res.ok) { const e = new Error(`search failed (HTTP ${res.status})`) as Error & { status?: number }; e.status = res.status; throw e; }
      return (((await res.json()) as { issues?: { key: string; fields?: { summary?: string } }[] }).issues ?? []).map((i) => ({ key: i.key, summary: i.fields?.summary }));
    },
  }, /^[A-Z][A-Z0-9_]*$/.test(String(payload?.projectKey ?? '')) ? await loadDrift({ get: (k) => kvs.get(k), set: (k, v) => kvs.set(k, v) }, String(payload?.projectKey)) : null));
};
export const whatIfVersionAction = async (payload?: { issueKey?: string; proposedVersion?: string }) => {
  console.log("same-page tool what-if-version");
  return safely('what-if-version', async () => whatIf({ issueKey: payload?.issueKey, proposedVersion: payload?.proposedVersion }, await deps()));
};
export const listRules = async () => safely('list-rules', async () => rules());

const kv = { get: (k: string) => kvs.get(k), set: (k: string, v: unknown) => kvs.set(k, v) };
// Reads the work item as the caller: Jira's own permissions decide whether the caller may see its history.
const canSee = async (issueKey: string): Promise<boolean> => {
  try { await baseDeps().loadIssue(issueKey); return true; } catch (e) {
    const status = (e as { status?: number } | null)?.status;
    if (status === 401 || status === 403 || status === 404) return false;
    throw e;
  }
};
export const findingHistory = async (payload?: { issueKey?: string }) => {
  console.log("same-page tool finding-history");
  return safely('finding-history', async () => history({ issueKey: payload?.issueKey }, kv, canSee));
};
export const ruleHealth = async () => safely('rule-health', async () => { console.log('same-page tool rule-health'); return health(kv); });
export const impactSummary = async () => safely('impact-summary', async () => { console.log('same-page tool impact-summary'); return impact(kv); });
export const canonCheckAction = async () => safely('canon-check', async () => { console.log('same-page tool canon-check'); return canonCheck(kv, canonDeps()); });
