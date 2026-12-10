export type IssueKeyInput = { ok: true; issueKeys: string[] } | { ok: false; error: string };

/** Parse the Forge action's scalar string representation for MCP issueKeys. */
export function parseIssueKeys(value: unknown): IssueKeyInput {
  let parsed = value;
  if (typeof value === 'string') {
    try { parsed = JSON.parse(value); } catch {
      return { ok: false, error: 'issueKeys must be a JSON-encoded array string, for example ["PAY-1","PAY-2"].' };
    }
  }
  if (!Array.isArray(parsed) || parsed.length < 1 || parsed.length > 10 || parsed.some((key) => typeof key !== 'string')) {
    return { ok: false, error: 'issueKeys must be an array of 1–10 Jira issue key strings.' };
  }
  return { ok: true, issueKeys: parsed as string[] };
}
