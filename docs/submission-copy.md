# Submission copy

## Same Page

**Main category: Software Teams.** Same Page is for developers, release owners and documentation owners keeping Jira delivery work aligned with its Confluence runbooks and API decisions.

**Catch documentation drift before a team relies on it.**

A Jira work item changes, but the linked Confluence runbook keeps the old API version, timeout, limit or date. Same Page compares explicit facts with fixed rules, quotes both sides, and can stop a move to Done while a blocking contradiction is open.

### What happens

1. Same Page reads a Jira work item and the linked Confluence pages the signed-in person can access.
2. Fixed rules find supported hard-fact disagreements. The result shows the page line beside the Jira value and names the rule.
3. A person chooses what to do: apply a mechanically verified version-only edit, hand the finding to an owner, dismiss it with a reason, or leave it open.
4. For a company-managed Jira project, a workflow validator can refuse a guarded transition while a blocker remains. A watch-only mode lets a team review findings before enforcement.
5. Rovo agents and nine read-only MCP tools can run the same checks before a person or agent acts.

Detection does not call a model. An optional Forge-hosted rewording path is off by default; any proposed edit must pass the same verification, and a person still applies it.

### Why it matters

Runbooks, tickets and API decisions change at different times. A stale line can send someone to a retired endpoint or make them follow an outdated limit. Same Page makes the contradiction visible at the point a team is preparing to ship, and gives the person a traceable choice about what to do next.

### What we have verified

The app has run on real Jira and Confluence demo sites. The Audit Trail can generate an on-demand Markdown packet for one work item, with checked coverage and visible evidence lines; it is not signed and needs human review/redaction before sharing. Built-in severity changes are recorded in the tamper-evident chain, but full policy versioning is not implemented. On seeded demo content, we observed stale-version, deprecated-decision, OpenAPI, duration, limit and date findings; an Apply changed only the proposed line; and a company-managed workflow gate refused a transition with the matching evidence. Rovo checks returned the same quoted evidence.

### Bonus entry: Best Agents — Rovo/Assignable agents

Same Page includes five purpose-specific `rovo:agent` modules: release check, audit trail, docs owner, on-call check and developer check. They use the app's read-only Forge actions and the same deterministic checks as the Jira panel. They report quoted evidence and when an item could not be checked; they do not decide which side is correct or apply a page edit. The agent modules and prompts are in `same-page-app/manifest.yml`; the agent-by-agent test record and limits are in [docs/agent.md](agent.md) and [docs/live-results.md](live-results.md).

### Bonus entry: Best app with Atlassian MCP

Same Page declares a `rovo:mcp` server with nine read-only tools, exposed through Atlassian's Forge MCP endpoint. The tools cover one-item checks, multi-item scans, project readiness, rule catalog/health, finding history, declared-fact checks, version what-if previews and impact counts. They call the same deterministic handlers used by the Rovo agents. A judge/site admin must enable external MCP exposure for the installed app, then connect a client through Atlassian OAuth 2.1; setup is in [docs/mcp.md](mcp.md). The endpoint has been observed returning OAuth metadata, but we have not yet recorded a successful signed-in third-party client call, so that last end-to-end step remains to be demonstrated.

### Limits we want judges to know

No real team has used Same Page, so real-world accuracy, recall and time saved are unknown. Our fixtures were written by us. The public Apache probe produced no true findings and provides no recall estimate. The checks are intentionally narrow and can miss contradictions that need meaning or context. The MCP endpoint is live, but we have not recorded a signed-in third-party client call. The audit log is tamper-evident, not signed or tamper-proof. R11 only warns on explicit, conservatively matched environment names and has no real-team validation. The gate requires a company-managed project. The app is not on the Marketplace.

**The next step is a small pilot** that records real and false-alarm judgments, misses and sample size before anyone makes an accuracy claim.

### Links for the reviewer

- [Three-minute product demo](demo-script.md) · [3:45 external MCP demo](mcp-demo-script.md) · [visual walkthrough](demo-visuals.html)
- [Judge brief](judge-brief.md) · [judging map](judging-map.md)
- [Live implementation log](live-results.md) · [limits](limits.md) · [pilot kit](pilot-kit.md)
