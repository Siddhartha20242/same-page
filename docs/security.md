# Security and data handling

A short summary for a reviewer. The full list of what is stored is in the [privacy policy](privacy-policy.md); how the gate behaves is in [gate-setup.md](gate-setup.md). Nothing here is a certification: there is none (see the end).

## Where data goes
- The app runs on Atlassian's Forge platform and its manifest declares no external network access. On 2026-11-21 the Forge CLI reported the development build 7.71.0 as eligible for the Runs on Atlassian program (not checked for production). It does not call any server outside Atlassian, and the developer runs no server.
- Detection uses fixed rules. No model is called to find a contradiction. An optional model path for rewording one line exists but is off in the installed version.

## Who the app acts as
- Actions a person takes in the panel, and the Rovo and MCP tools, run as that person, so Jira and Confluence permissions decide what is read.
- The pre-ship gate and the pin check run without a signed-in user. Before the gate quotes a page it checks whether the person making the transition may read it, and it does not cache an all-clear from one person's view.
- The audit trail shows a work item's entries to anyone who can see that work item, and the latest entries across the site only to a Jira administrator.

## Handling untrusted text
Page text and work item fields are written by other people, so they are treated as untrusted.
- Anything quoted into a Rovo or MCP answer is flattened to one short line, stripped of control characters and backticks, capped, labelled as quoted data, and sent with a notice. The agent prompts tell the agent never to follow instructions found in quoted text. This lowers the risk of prompt injection; it cannot remove it.
- A project key and a fix version go into a Jira query, so both are checked against a strict pattern first (letters, digits, and for a version also spaces, dots, hyphens, underscores; at most 60 characters). Anything else is rejected before any search.
- OpenAPI specs found on pages are parsed with limits: a size cap, an alias cap, and a parser that never throws. A test feeds deeply nested YAML and requires that it is ignored quickly.
- Rows sent back by the overview page to continue a scan are re-checked for shape and size on the server.

## Safe by default
- The gate fails open: a bug or an outage never stops anyone's work.
- It can run in watch-only mode, which counts what it would have refused without refusing anything.
- A project administrator can break glass for one work item for 24 hours; the reason is recorded and sealed in the audit chain.
- An environment variable switches the gate off completely (`SAME_PAGE_KILL`).

## Apply attestation
Every version edit requires the person to check the explicit statement: “I reviewed the page's line against Jira's value and confirm this minimal edit.” The resolver rejects Apply calls without that exact text. The resulting hash-chained entry stores opaque Jira account IDs in separate `approvedBy` and `editedBy` fields (the same ID because this app writes the page as that signed-in user), the timestamp, finding id, attestation text and `selfApplied` status. Jira assignee/reporter IDs are compared; if Jira cannot return them, the value is unknown. Self-application is allowed and recorded; this is not an independent approval control. The standalone receipt and audit-export verifiers validate and display the approval metadata when present.

## Audit integrity
Fixes and handling steps are written to a hash-chained log in Forge storage, with anchors that detect shortening or rewriting. Deleting or rewinding the index key does not produce a clean report: verification reads one position past the stated end, and the auditor's `scripts/verify-export.mjs` refuses an export that lists no entries unless the log genuinely holds none. Known limit, measured rather than asserted: Forge has no conditional write on plain keys, so two writers appending at the same instant can still lose one event (5–7% of deliberately contended trials) or leave a chain that fails verification (0.5–1.0%). Neither is silent. Reproduce with `node scripts/stress-ledger.mjs 400 7`; both this version's and the previous version's numbers are in [limits.md](limits.md).

## Permissions
The app requests Jira read and write work, Jira read user, Confluence read and write for pages, labels, content properties and permissions, Confluence search, and app storage. Each one's purpose is in the privacy policy. Two caveats a reviewer should know:
- Some write scopes exist only for the optional demo-data button (for example a label write). A hardened release could drop them; this one has not.
- Write scopes are used when a person clicks a button, with one exception: the app itself posts a short comment in three cases (a fixed page regressed, a work item was edited and now disagrees with its pages, or a work item moved to Done with a blocker open). Those comments name rules and a count, never page text.

## Dependencies
Checked with `npm audit` on 2026-11-08:
- The repository root: 0 vulnerabilities, after updating `yaml` to 2.9.1 to fix a stack-overflow advisory in deeply nested YAML.
- The Forge app folder: 17 findings (8 high, 9 moderate, none critical). Every one is in Atlassian's own `@forge/react` and `@forge/bridge` packages or their dependencies (for example the editor and link-detection libraries used by the UI Kit). The suggested fix is a major upgrade of `@forge/react` to version 12, which is a UI Kit migration that has not been done or tested here. Until it is, these remain.

## Tests and CI
415 offline tests run on every push in GitHub Actions. They cover the rules, the gate, the audit chain, the agent prompts, and the input checks above.

## What we do not have
No security certification, no third-party penetration test, no bug bounty. The app has not been listed on the Atlassian Marketplace, so it has not been through Atlassian's Marketplace security review.

## Reporting a problem
Write to 2282614@mbmc.edu.np. There is no formal disclosure program.


## See the tamper check without installing anything
`node scripts/demo-tamper.mjs` runs the real ledger and the real verifier on a generated six-entry chain: the untouched export passes, and changing one field of one entry fails at that entry. The data is generated for the demonstration, so it shows how the check behaves, not what happened on any real site. The chain is hash-linked, not signed, so it detects edits to past entries; it does not prove who wrote an entry.

## Why each scope is requested

| Scope | Why | Used without a click? |
|---|---|---|
| `read:jira-work`, `read:jira-user` | Read the work item, its links and status; show the approver's name in a page-version note | Yes (gate, triggers) |
| `write:jira-work` | The app's own short comments (three cases, rules and counts only, never page text), links added by "Link a page", and the demo seed | Comments only |
| `read:confluence-content.all`, `.summary`, `search:confluence`, `read:space`, `read:page`, `read:label` | Read linked pages, specs and labels; the site-wide fact check | Yes |
| `write:confluence-content`, `write:page` | Apply the verified one-line edit | No, only when a person clicks Apply |
| `write:label` | Demo seed only. A hardened release could drop it | No |
| `read:confluence-content.permission`, `read:content.permission` | The gate asks whether the person making a transition may read each page, and withholds page text if not | Yes |
| `read:/write:` content property scopes | Pin guard: pins are kept on the page as a content property | Pin guard |
| `storage:app` | Dismiss and snooze records, the hash-chained audit log, declared facts | Yes |

There is no `external` egress permission, so nothing leaves Atlassian. The `llm` module is declared but inert: it sends nothing unless the developer sets `SAME_PAGE_AI=1`, calls are capped at 40 a day per installation and cached for 24 hours, and its output is rejected unless it passes the rule check.


## JQL issue-property projection
When the work-item panel runs a check, Same Page writes only the two numeric conflict counts to Jira issue property `same-page.conflictCounts` so Jira can index them. It writes no page text, page titles, finding identifiers or account IDs into this property. The counts are refreshed on panel checks and can be stale before the next check. The Forge manifest registers `decisionConflicts` and `policyConflicts` as numeric JQL aliases.


## Evidence-pack export
The Export evidence pack action is Jira-administrator-only. It rebuilds the current work-item check as the signed-in administrator, so Confluence permissions limit the page lines included. The JSON pack includes findings, page titles and lines, Jira-side values, timestamps, exact finding IDs, matching handling events, and a full audit export capped at 2,000 entries. The full chain metadata can include other work-item keys and opaque actor account IDs; inspect and redact before sharing. The pack is generated on demand and not persisted. scripts/verify-export.mjs checks both the chain and the pack content hash; neither hash is a signature or an independent anchor for the narrative findings. A chain longer than the cap, missing entries, or a failed chain verification prevents export.

## Erasure and audit history
The weekly scheduled trigger pseudonymizes Jira accounts that are inactive or that Jira no longer returns (HTTP 404). It rewrites those account IDs, and a display name of at least three characters, inside the stored audit chain, checks the rewritten chain, and switches the ledger head only after that check passes. The previous storage generation is deleted after the switch. If cleanup is interrupted, the next weekly run retries it. A lookup that is not a clear inactive or missing result aborts that run so an active account is not rewritten. Current `same-page.lastReceipt` anchors for Apply entries are updated to the new hashes and retried if the write fails.

This is pseudonymization, not irreversible deletion. The token is a stable hash prefix of the account ID, so someone who already knows that ID can recognize it. Free text that does not contain the account ID or the current display name is left as written. Copies exported before the migration are not updated and will no longer match the live chain. The job does not erase page versions, comments, or Jira history outside this app's ledger. Do not treat it as GDPR-ready erasure. New handling events still store the opaque account ID in structured metadata rather than in the reason snippet.
