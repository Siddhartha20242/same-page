# Same Page

[![CI](https://github.com/Siddhartha20242/same-page/actions/workflows/ci.yml/badge.svg)](https://github.com/Siddhartha20242/same-page/actions/workflows/ci.yml)

Same Page is a Forge app for Jira and Confluence that catches stale runbooks and API docs before someone follows them. If an epic targets API v2 while its linked runbook still says `POST /api/v1/charge`, Same Page shows both statements, offers a one-line version edit when it can verify one, and can block a move to Done until the contradiction is handled. A person reviews and applies every edit.

## The problem

Tickets change while the pages that repeat their facts often do not. A developer may implement against an old endpoint, or an on-call engineer may follow a timeout that the team changed weeks ago. Linking a page to a ticket makes it easier to find; it does not keep their facts in step.

Same Page checks a narrow set of facts that can be compared with evidence. It does not judge whether a procedure is sensible or decide which of two conflicting values is correct.

## What it does

The same fixed checks run in the Jira panel, project overview, weekly scan, transition gate, Rovo actions and MCP tools.

Five read-only Rovo agents and nine read-only MCP tools let people ask those checks before they follow a runbook or implement an API change.

| Step | What happens |
|---|---|
| Discover | Find candidate Confluence pages through Jira links, Confluence search, or a page URL entered in the panel. |
| Detect | Compare Jira and page facts with deterministic rules. No model call decides whether a contradiction exists. |
| Show evidence | Put the page line beside Jira's value, with the page and ticket timestamps and what was checked. |
| Propose a fix | Offer a mechanical version-only change when it can be verified. An optional Forge-hosted rewording path is off by default and its suggestion must pass the same check. |
| Human decides | Apply after attesting to the line and minimal edit, create a review task, snooze, or dismiss with a reason. Ambiguous conflicts get no automatic edit. |
| Record | Seal handling events in a hash-chained audit log. A Jira administrator can export a per-work-item JSON evidence pack and verify it offline. |
| Guard | After Apply, watch the page for the old version returning and comment on the Jira item if it does. |
| Gate | Optionally refuse a transition to Done while a blocking contradiction is open. The validator fails open on errors and is available only in company-managed projects. |

### Built-in rules

The eleven rules ship with the following defaults. A Jira administrator can change a rule to Draft, Warning or Blocker.
Draft findings are counted but hidden, Warning findings are shown, and Blocker findings can stop the gate.

| Rule | Checks | Default |
|---|---|---|
| R1 · Stale version | A linked page has an older API version than its work item. | Blocker |
| R2 · Deprecated decision | A decision page is marked Deprecated or Superseded while linked work remains active. | Blocker |
| R3 · Missing field | A required field is empty when the work item is Done. | Warning |
| R4 · Stale status claim | A page says work is planned or shipped when Jira says otherwise. | Warning |
| R5 · API spec mismatch | A documented endpoint disagrees with a linked OpenAPI 3 JSON or YAML spec. | Blocker |
| R6 · Closed ticket cited as open | A page describes another completed Jira item as still open. | Warning |
| R7 · Pages disagree | Linked pages give different versions for the same endpoint or API. | Warning |
| R8 · Duration differs | Jira and a page give different times for the same subject. | Warning |
| R9 · Limit or port differs | Jira and a page give different limits, sizes, counts, ports or percentages for the same subject. | Warning |
| R10 · Date differs | Jira and a page give different dates for the same milestone. | Warning |
| R11 · Environment differs | Jira and a page explicitly name different environments for the same subject. | Warning |

For JQL, `decisionConflicts > 0` finds active built-in conflicts other than R2, while `policyConflicts > 0` finds active R2 findings. The numeric issue property refreshes when the panel checks that work item, so it may be stale until then. See [docs/jql.md](docs/jql.md).

## What has been verified on a real site

The project team has installed and exercised the app on Jira and Confluence developer and seeded demo sites. The dated record is in [docs/live-results.md](docs/live-results.md); it is not an independent audit or a customer pilot.

- The panel found a stale version and a deprecated decision; Apply changed the runbook to page version 2 and changed only the flagged line.
- The company-managed transition validator refused a move to Done with a blocking finding and allowed it after the page was fixed. It also withheld page text from a user who could not read that page.
- R8, R9 and R10 fired on seeded demo work items for a timeout, rate limit and code-freeze date. This shows those paths running end to end, not accuracy on a team's own documents.
- The Rovo agents have been exercised in chat. On a two-product installation, each appeared twice in the picker and both entries returned the same answer where both were tried. One entry per product installation is a plausible explanation, not a confirmed Atlassian behavior.
- The MCP endpoint and OAuth metadata are live, but no signed-in call from a third-party MCP client has been recorded. That path remains unverified; see [docs/mcp.md](docs/mcp.md).

## Limits

- **No real-team data.** No team has piloted the app. The [accuracy results](docs/accuracy.md) use author-written fixtures: after tuning, 100 pairs scored 1.00 precision and 0.84 recall. That is a regression check, not a real-world measurement. A public-data probe over 559 page/work-item pairs found no true finding; it does not establish recall.
- **Pilot figures need review.** The report shows decided counts and per-rule precision; samples under ten are labeled “not a measurement.” Recall requires reviewers to sample pages or work items that the rules did not flag. The app's finding buttons alone cannot measure misses.
- **Detection is narrow.** Rules match explicit versions, statuses, dates, durations, limits, endpoints and environment names. They do not interpret process, intent or policy quality. Lines needing semantic judgment may be missed; precision and recall on real documents are unknown.
- **Coverage is bounded.** A work-item check reads at most five linked pages. The weekly scan checks up to 20 recently updated open epics across the site. The site-wide fact check reads at most eight pages per fact and five facts per run. A clean result describes only what was checked.
- **R1 needs a recognizable target.** It reads a version from the summary, a component or a value saved in the panel. Without one it is skipped; free-form names and three-part numbers such as `v1.2.3` are not matched. The byline finds Jira work items only when their keys appear in page text.
- **Other matching limits.** R5 reads OpenAPI 3 specs in linked Confluence pages, not attachments; a spec without a base path may not match a documented path. R6 checks at most five cited tickets per page. Number and date matching needs the same units and overlapping subject words. R11 can detect explicit environment-name differences but cannot tell which environment is intended. Team rules use three plain-text templates, not a general pattern language. Declared facts cover explicit times, limits and dates only.
- **Gate limits.** Jira validators are unavailable in team-managed projects. The validator has a short runtime budget and allows transitions on errors, timeouts, unreadable pages or missing data. The panel and review tasks remain available without the gate.
- **Audit limits.** The chain is tamper-evident, not tamper-proof or signed. Forge storage cannot make appends atomic; simultaneous writes can rarely lose an event or break verification. Apply does not require a second approver, and policy history does not cover custom rules, declared facts or gate settings. Evidence packs include the full chain, are capped at 2,000 entries, can expose other issue keys and account IDs, and should be reviewed and redacted before sharing.
- **Privacy work is pseudonymization, not erasure.** A weekly job replaces inactive or missing Jira account IDs and known display names in the ledger with stable tokens, rebuilds and verifies the chain, and refreshes current Apply receipts. It does not rewrite old exports, page versions, comments or text that does not contain those identifiers. Do not treat the ledger as GDPR-ready.
- **Optional AI is separate from detection.** Detection never calls a model. The rewording path is off by default and capped at 40 calls per installation per day; if it is unavailable, an ambiguous line gets no automatic edit.
- The app is not listed on the Atlassian Marketplace. The MCP third-party client path is unverified, and no real-world precision, recall, time saved or incident prevention is claimed.

The detailed budgets and failure behavior are in [docs/limits.md](docs/limits.md). The pilot method and reporting rules are in [docs/pilot-kit.md](docs/pilot-kit.md).

## Security and privacy

The Forge manifest declares no external network domains. The optional LLM module, when deliberately enabled, uses Forge's hosted service. Panel and agent actions use the signed-in person's Jira and Confluence permissions. The transition validator checks page-read permission before quoting text and fails open when it cannot complete the check. Quoted page and ticket content is flattened, capped and treated as untrusted data in agent responses.

The deterministic detection path has no model call. If an administrator enables the optional AI rewording path, only a candidate edit is produced; it must pass the same rule verification and a person still applies it. Account IDs in audit entries are opaque Jira IDs. Weekly pseudonymization rewrites closed accounts in the stored chain, but the token remains linkable to someone who knows the original ID. The audit chain and evidence pack are not signed, and prior exports are not rewritten.

See [docs/security.md](docs/security.md) and [docs/privacy-policy.md](docs/privacy-policy.md) for the full data-handling details.

## Try it

The current installation link is in the Devpost submission; the app has no Marketplace listing.

1. Install Same Page for both Jira and Confluence and accept the consent screens.
2. Open a Jira item, choose **Same Page** from its apps menu and, as a Jira administrator, select **Create demo data**.
3. Open the epic named by the success message. It has three seeded contradictions: a stale API version, a deprecated decision and a token-expiry mismatch.
4. Review the stale-version finding, attest to the proposed edit and click **Apply**. In Confluence page history, confirm the runbook is now version 2.
5. To try the gate, use a company-managed Jira project and follow [docs/gate-setup.md](docs/gate-setup.md). The optional gate demo is separate from the seeded epic.

For the click-by-click timed version, see [docs/demo.md](docs/demo.md). Demo content is generated; it is not pilot data.

## Architecture

```mermaid
flowchart LR
  J[Jira work item] --> C[Candidate linked pages]
  P[Confluence pages and specs] --> E[Shared TypeScript engine]
  C --> E
  E --> R[Fixed rules and evidence]
  R --> UI[Jira panel and overview]
  R --> G[Optional workflow gate]
  R --> A[Read-only Rovo and MCP actions]
  UI -->|person attests and applies| W[Verified page update]
  W --> P
  W --> L[Hash-chained audit log]
```

`src/` contains the plain TypeScript detection and support code. `same-page-app/` contains the Forge manifest, resolvers, UI Kit panels and triggers. `same-page-app/src/core/` is generated from `src/` by `npm run sync`, so the panel, weekly scan, gate, Rovo actions and MCP tools share the same rules. No model decides whether a finding exists.

## Tests

The offline suite uses fixtures and fakes for Atlassian APIs. It does not replace a live Forge check. On Node 22, run:

```bash
NODE_OPTIONS="--experimental-strip-types --disable-warning=ExperimentalWarning" npm test
npm run typecheck
npx tsc --noEmit -p same-page-app/tsconfig.json
```

See [docs/tests.md](docs/tests.md) for coverage and limits. Deployments are manual and require a Forge login; see [docs/deploy.md](docs/deploy.md).

## License

MIT. See [LICENSE](LICENSE).

## Connect an external MCP client (judge setup, about 5 minutes)

Same Page exposes nine read-only tools through Atlassian's Forge-hosted Rovo MCP endpoint. The site/org administrator must enable external access for this app installation first: **Atlassian Administration → Apps → Sites → [judge site] → Connected apps → Same Page → enable the MCP tools**. Repeat for each site installation. The connected user then authorizes through Atlassian OAuth 2.1; calls use that user's Jira/Confluence permissions. Install/upgrade Same Page for the Jira and Confluence products used by the demo. Jira-to-Confluence cross-product compatibility remains a migration check for this app; see [the MCP notes](docs/mcp.md) before using a fresh judge site.

Endpoint (Forge-hosted; replace only if using a different registered app ID):

```text
https://mcp.atlassian.com/forge/bfaa94fa-5d7a-44a3-b41f-1cd0aa6cc462
```

### Claude Desktop

In Claude Desktop, open **Customize → Connectors → Add custom connector**, paste the endpoint above, continue through Atlassian OAuth, then enable the Same Page tools in a chat. Claude Desktop uses its connector UI for a remote MCP URL; it does not require a local server command.

### Cursor

Add this to Cursor's MCP configuration (`.cursor/mcp.json` in a project or the global MCP settings):

```json
{
  "mcpServers": {
    "same-page": {
      "url": "https://mcp.atlassian.com/forge/bfaa94fa-5d7a-44a3-b41f-1cd0aa6cc462"
    }
  }
}
```

Save and restart/reload MCP servers. Complete the Atlassian OAuth prompt when Cursor requests it.

### VS Code with GitHub Copilot

Add to the workspace `.mcp.json` (or the Copilot MCP configuration file at `~/.copilot/mcp-config.json`):

```json
{
  "mcpServers": {
    "same-page": {
      "type": "http",
      "url": "https://mcp.atlassian.com/forge/bfaa94fa-5d7a-44a3-b41f-1cd0aa6cc462",
      "tools": ["*"]
    }
  }
}
```

Reload the window, start a Copilot Agent session, and complete Atlassian OAuth.

### Verify the connection

Ask the client: `Call check-against-decisions for <a Jira issue key I can access> and report the status, pages checked, one evidence line if present, and any unchecked reason.` Use a demo issue with a linked Confluence page. A successful endpoint handshake alone is not an end-to-end tool test; record the signed-in tool call in [docs/mcp.md](docs/mcp.md).
