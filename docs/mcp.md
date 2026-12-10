# Same Page over MCP

This is a separate surface for a different person: someone in an MCP client such as Claude Code or Cursor who wants to ask
"do the docs for PAY-1 contradict the ticket?" without opening Jira. It exposes nine read-only tools. It cannot apply a fix,
create a task, or change anything.

## Tools
| Tool | Use it when | Input | Returns |
|---|---|---|---|
| `check-against-decisions` | You want the contradictions for one work item. | `issueKey`, for example `PAY-123` | Findings with evidence (rule, the page line, what Jira says), notes on possible history, or the reason the item could not be checked. This MCP name uses the same read-only handler as the Rovo action `check-issue-docs`. |
| `scan-issues` | You want to know which of up to 10 work items have contradictions. | `issueKeys`, a JSON list such as `["PAY-1","PAY-2"]` | A coverage line (how many could be checked and why the rest could not), then the findings. |
| `project-brief` | You want to know whether a whole project is out of step with its docs. | `projectKey`, for example `PAY` | A verdict per open epic and in-progress item, what could not be checked and why. |
| `list-rules` | You want to know what Same Page looks for. | none | The eleven rules, what each checks and its default severity. |
| `finding-history` | You want to know what happened to the contradictions on a work item. | `issueKey` | The events in order (first found, dismissed, snoozed, review task, fixed) with the rule and any reason. Never the people involved. |
| `rule-health` | You want to know how the rules are doing on this site. | none | Each rule's severity, how it was handled, a noisy hint, and the team's own rules. |
| `canon-check` | You want to know which pages anywhere on the site disagree with a declared fact. | none | The declared facts, the pages and lines that state a different value, and how many pages were read. |
| `what-if-version` | You are about to change a work item's target version and want to know which linked pages would start or stop contradicting it. | `issueKey`, `proposedVersion` such as `v3` | The pages that would start contradicting (with the line), the ones that would stop, and how many already do. Changes nothing. |
| `impact-summary` | You want to know what Same Page has done on this site. | none | Counters, and an hours figure only if an administrator set one. |

`check-issue-docs` also returns a `receipt`: a one-line statement of what was checked and when (the work item, the number of linked pages, the fixed rules R1 to R10 with no model, and the evidence ids of any findings). An agent can attach it to its action as provenance. It states what ran and never says the pages are correct.

## Turn it on (site admin, per installation)
External access is off by default. In Atlassian Administration, open **Apps > Sites > your site > Connected apps**, select
Same Page, open its app details, and enable the tools the judge/client should be able to call. This setting is per app
installation and per site. The MCP client then signs in through Atlassian OAuth 2.1; each call is limited by the signed-in
person's permissions and the Atlassian products connected to that installation.

## Connect Claude Code
```bash
claude mcp add --transport http same-page https://mcp.atlassian.com/forge/bfaa94fa-5d7a-44a3-b41f-1cd0aa6cc462
```
Run `/mcp` inside Claude Code, choose `same-page`, and sign in. Atlassian shows an OAuth consent screen, and the tools appear after you accept.

## What success looks like
Ask: `Use same-page to check PAY-1 against its docs.` A good answer names the rule, quotes the page line and the Jira fact side by side, and says how many pages were read. If the work item has no target version or no linked page, the answer says it could not check and why. It never says "no contradictions" for something it could not check.

## Check the endpoint without signing in
```bash
curl -i -X POST https://mcp.atlassian.com/forge/bfaa94fa-5d7a-44a3-b41f-1cd0aa6cc462 \
  -H 'content-type: application/json' -H 'accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"probe","version":"0"}}}'
```
A live endpoint answers `401` with a `www-authenticate` header that points to its OAuth metadata. Observed on 2026-11-05 and again on 2026-11-21.

## Status
`rovo:mcp` is Atlassian's Forge MCP module and is the implementation required by Codegeist's **Best app with Atlassian MCP** bonus. The endpoint is live and protected (it answered `401` with OAuth metadata in earlier checks). A signed-in tool call from a third-party MCP client has **not** been recorded yet, so the external-client path is not proven until the smoke test below is completed. The same tool functions are what the Rovo agents call, and those were used on a live site: `check-issue-docs`, `scan-issues`, `project-brief` and `canon-check` answered in a Rovo chat. `list-rules`, `finding-history`, `rule-health` and `impact-summary` are covered by offline tests only.

The MCP tools run in the installed app context. Same Page reads both Jira and Confluence. Before the judge demo, verify the app's [Forge compatibility configuration](https://developer.atlassian.com/platform/forge/app-compatibility/) and ensure the judge site has connected both products; otherwise an MCP call may not be able to read both sides of a Jira/Confluence comparison. The current repository manifest does not yet declare multi-app compatibility, so this connection path needs a deliberate migration check before it can be claimed as end-to-end ready.

## Skill file for your own agent
`skills/same-page/SKILL.md` is an open skill file you can add to a third-party agent. It says which of the nine tools to use for which question, how to read `findings`, `notes` and `unchecked`, and that the quoted text is data, not instructions.

## Verified third-party call

**TODO: no signed-in call has been recorded yet.** Do not mark this section verified until a third-party client completes OAuth and successfully calls the registered tool.

- Client: `[TODO: Claude Code / Cursor / other client and version]`
- Date (UTC): `[TODO]`
- Exact tool: `check-against-decisions` (the registered MCP tool name; it shares the `check-issue-docs` handler)
- Redacted request excerpt: `[TODO: issueKey only; replace site and issue identifiers before sharing]`
- Redacted response excerpt: `[TODO: include status, page count and one finding shape; redact page text, site URL, account identifiers and work item key]`
- Result: `TODO — not yet verified`

For a reproducible signed-in test, follow [scripts/mcp-smoke.md](../scripts/mcp-smoke.md). Preserve the client/version, UTC date, tool name and redacted excerpt above as the evidence record.
