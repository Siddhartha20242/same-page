# Same Page: judge brief

**A pre-flight check for Jira work items and the Confluence pages people rely on.** Same Page looks for hard facts that drifted apart, shows the exact lines, and can stop a Jira move to Done while a blocking contradiction is open.

## See it in three minutes

1. Open **MOBL-58**: its runbook says `POST /api/v1/charge`; the Jira work item targets `v2`. The Same Page card shows both statements and a mechanically checked one-line proposal.
2. Open **What was checked**: see the linked pages, values taken from the work item, and rules run.
3. On **SPGT-4** in the company-managed project, attempt the guarded transition to Done. The validator refuses it with the rule and evidence id.
4. Return to the finding. A person can apply the proposed version-only edit. The Audit trail shows the hash chain status.
5. In Rovo, ask **Same Page on-call check**: “Can I trust the runbook for this work item right now?” The agent returns quoted evidence and cannot apply a fix.

The demo uses seeded content on a real Atlassian site. The walkthrough and presenter cues are in [demo-script.md](demo-script.md) and [demo-visuals.html](demo-visuals.html).

## What is implemented

- Eleven deterministic rules for versions, deprecated decisions, missing fields, status claims, OpenAPI mismatches, cited work items, page-to-page differences, durations, limits, dates and explicit environment mismatches.
- Jira and Confluence Forge app, a transition validator for company-managed projects, five read-only Rovo agents, and nine read-only MCP tools.
- Human-approved, version-only edits when the app can verify the replacement; a hash-chained handling log and an offline verifier.
- Draft, Warning and Blocker stages, a watch-only gate, custom phrase rules, declared facts, and real / false-alarm review marks.

## What the evidence does and does not show

- The app and selected rules have been exercised on real Atlassian developer and seeded demo sites. The live log records observed behavior, failures, fixes and what was not checked: [live-results.md](live-results.md).
- **No real team has piloted Same Page.** All labelled accuracy cases were written by the authors. The 559-pair public Apache probe found no true finding; it provides no recall estimate. The 1.00 / 0.84 fixture result is not real-world precision or recall: [accuracy.md](accuracy.md), [public-data-probe.md](public-data-probe.md).
- Detection is deliberately narrow and lexical. It does not understand procedures, intent, whether a policy is wise, or vague references that need human interpretation. See [limits.md](limits.md).
- MCP is deployed, but no signed-in request from a third-party MCP client has been recorded. The MCP bonus should be treated as unverified; Rovo calls have been observed live: [mcp.md](mcp.md).
- Built-in severity changes now record the rule, prior and new severity, and actor in the existing hash chain. This is partial policy history: custom rules, facts and gate settings are not versioned. The chain is not signed or tamper-proof; concurrent writes can rarely lose an event, and it is not an independent attestation. Jira administrators can export an on-demand JSON evidence pack with current viewer-readable lines, finding-specific handling events and the full chain. It is not signed; the chain metadata can include other issue keys and account IDs, so review/redact before sharing.
- The app is not listed on the Atlassian Marketplace. Its current try-it path uses a live demo/install link.

## Fast review path

- Start here, then open the [judging map](judging-map.md).
- For scope and technical boundaries: [limits](limits.md) and [privacy policy](privacy-policy.md).
- For the date-by-date implementation log: [live results](live-results.md).
- For a compact project description suitable for a submission form: [submission copy](submission-copy.md).

## Next evidence needed

A 1–3 team pilot over 1–2 weeks, with findings labelled by the teams, is the next step for real-world precision and miss data. A signed-in third-party MCP call and Marketplace submission are separate release activities. Neither has been completed.
