# Same Page over MCP

This is a separate surface for a different person: someone in an MCP client such as Claude Code or Cursor who wants to ask
"do the docs for PAY-1 contradict the ticket?" without opening Jira. It exposes nine read-only tools. It cannot apply a fix,
create a task, or change anything.

## Tools
| Tool | Use it when | Input | Returns |
|---|---|---|---|
| `check-against-decisions` | You want the contradictions for one work item. | `issueKey`, for example `PAY-123` | Findings with evidence (rule, the page line, what Jira says), notes on possible history, or the reason the item could not be checked. This MCP name uses the same read-only handler as the Rovo action `check-issue-docs`. |
| `scan-issues` | You want to know which of up to 10 work items have contradictions. | `issueKeys`, a JSON-encoded array string such as `["PAY-1","PAY-2"]` | A coverage line (how many could be checked and why the rest could not), then the findings. |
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

## Connect clients

The endpoint is `https://mcp.atlassian.com/forge/bfaa94fa-5d7a-44a3-b41f-1cd0aa6cc462`. Claude Desktop uses **Customize → Connectors → Add custom connector** and Atlassian OAuth. Cursor uses `{"mcpServers":{"same-page":{"url":"ENDPOINT"}}}` in its MCP config. VS Code Copilot uses an HTTP server entry with `type: "http"`, `url`, and `tools: ["*"]` in `.mcp.json` or `~/.copilot/mcp-config.json`. Full copy-pasteable instructions are in the root [README](../README.md#connect-an-external-mcp-client-judge-setup-about-5-minutes).

The Forge manifest contains write scopes because the Jira and Confluence UI lets a signed-in user apply an attested page edit, create a review task, and record app state. The MCP action handlers in `same-page-app/src/tools.ts` and `same-page-app/src/canonDeps.ts` use `api.asUser()` and expose read-only operations; they do not invoke those write paths. Forge scopes are declared app-wide, so this is not per-tool scope isolation. A future standalone read-only MCP app would be needed to remove write scopes from the MCP app installation itself.

For Claude Code:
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
`rovo:mcp` is Atlassian's Forge MCP module and is the implementation required by Codegeist's **Best app with Atlassian MCP** bonus. On 2026-12-10, the endpoint completed Atlassian OAuth from MCP Inspector 2.18.0 and a read-only `list-rules` call returned all eleven rules. The wire tool name includes the app environment suffix: `list-rules_development`. This verifies external OAuth and a successful MCP tool call; an LLM client experience (for example Cursor or Claude) has not been tested. The same tool functions are what the Rovo agents call, and those were used on a live site: `check-issue-docs`, `scan-issues`, `project-brief` and `canon-check` answered in a Rovo chat. `finding-history`, `rule-health` and `impact-summary` are covered by offline tests only.

The MCP tools run in the installed app context. Same Page reads both Jira and Confluence. On 2026-12-10, Developer Console showed four active installations: Jira and Confluence in both development and production. The site admin showed the development Jira and Confluence connections separately; **Expose tools to MCP-compatible apps** is enabled on both development connections after explicit owner approval. Production exposure remains unchanged. Forge CLI deployed version 7.83.0 to development, and reported the Jira and Confluence development installs as already at the latest version. The MCP Inspector OAuth screen classified the selected Atlassian site as production, while the Forge app environment remained development; use this site only for the approved test workflow.

The current repository manifest does not declare multi-app compatibility. Atlassian's migration guide requires a required product and says existing installations in the non-required product must be removed before declaring the other product required. Because this app is installed in both Jira and Confluence contexts across its active sites, do not add a required/optional compatibility declaration until the migration plan accounts for those installs and their app data. See [Forge app compatibility](https://developer.atlassian.com/platform/forge/app-compatibility/) and the [migration guide](https://developer.atlassian.com/platform/forge/migrating-a-forge-app-to-support-multiple-atlassian-apps/).

## Agent playbook
The root [skill.md](../skill.md) is the judge-ready playbook for third-party agents. The original [skills/same-page/SKILL.md](../skills/same-page/SKILL.md) remains available and has the same basic tool routing guidance.

## Verified third-party call

The protocol-level signed-in call is verified. The Inspector's OAuth consent showed the `bhattaraiankit2212.atlassian.net` site and read/write/search access; its OAuth request reflected the Forge app's broad app-wide scopes. The MCP tool invocation itself was read-only.

- Client: MCP Inspector CLI 2.18.0
- Date (UTC): 2026-12-10
- Exact tool: `list-rules_development` (Forge adds the environment suffix to the declared `list-rules` tool)
- Request: `tools/call`, no arguments
- Response: success; eleven rule definitions returned; no issue or page content read
- Result: OAuth and MCP invocation verified. This does not verify a chat assistant's use of the tools.

For a real work-item demo in an AI client, follow [scripts/mcp-smoke.md](../scripts/mcp-smoke.md). Use a test issue and redact site and issue identifiers before sharing evidence.
