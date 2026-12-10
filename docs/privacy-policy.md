# Same Page: Privacy Policy

Last updated: 2026-11-05

Same Page is a Forge app for Jira Cloud and Confluence Cloud. This page says what it reads, what it keeps, and how to remove it.

## Where your data goes
Same Page runs on Atlassian's Forge platform inside your Atlassian site. The app declares no external egress in its manifest, so it cannot send data to any server outside Atlassian. We do not run a server, and we do not receive your Jira or Confluence content.

## What the app reads
It reads the Jira work item you open (summary, status history, labels, links, components) and the Confluence pages linked to it or found by search (title, text, labels, last edit time and editor). Panel actions run as the person using the app, so Jira and Confluence permissions decide what it can see. The pre-ship gate and the pin check run without a signed-in user and read as the app. Before the gate quotes any page text in a refusal message, it asks Confluence whether the person making the transition can read that page. If the answer is unclear, the text is withheld.

## Detection never uses a model
Contradictions are found by fixed rules. No model is called to detect anything.

## The optional AI fix is off by default
For one ambiguous line, the app can ask a model to reword that single line. This uses Forge LLM, a service on the Atlassian platform. It is off unless the app's developer sets the variable SAME_PAGE_AI=1, and it is off in the version you install. When on, it sends one line of page text with the request, makes at most 40 calls per day per installation, and keeps answers for 24 hours. A reworded line is shown only if it passes the same rule check, and nothing is written until a person clicks Apply.

## What is stored
In Forge storage for your installation:
- Dismiss and snooze records: an identifier for the finding, the reason a person typed, their account ID, and the date.
- The Audit trail tab lists the latest entries for the work item you are viewing. A Jira administrator sees the latest entries across the site. The chain's length, head hash and counters are shown to everyone.
- An audit chain: one entry for each fix a person applied and for each step in a finding's handling (first shown, dismissed with the reason, snoozed, review task created). New handling entries keep the actor's opaque account ID in structured metadata, separate from any reason snippet. Nothing records who merely viewed a finding. Each entry holds the rule, the work item key, the page ID, a short snippet (up to 200 characters) of the old and new line (or of the reason or task key for a handling step), a timestamp, and hashes.
- Facts a Jira administrator declared (a short subject and a value, for example "access token expiry" and "1 hour"), and nothing found by checking them. A site check reads Confluence pages as the person who runs it, shows the matching lines to that person, and stores nothing from them.
- Custom rules a Jira administrator wrote: the rule name, one of three templates, a phrase and a status or label. Treat them as visible to every user of the app on your site.
- Break-glass overrides: for a work item, the written reason (up to 200 characters), who granted it, and when it expires. Each grant and use is also sealed in the audit chain.
- Draft-rule counts: how many findings a rule in draft would have raised, per rule, and a marker per finding so each is counted once.
- The gate mode (enforce or watch only) and, in watch only, a count of transitions it would have refused. No work item keys or names.
- Review marks: for each finding a person marked, whether they said it was a real contradiction or a false alarm, kept under an identifier for the finding, plus a count per rule. No person is recorded with a mark.
- One number if an administrator sets it: how many minutes they estimate one applied fix saves. It is used only to show their own estimate on the overview page.
- Rule severity settings: if a Jira administrator moves a rule between Blocker and Warning, which rule and which setting. No names or text.
- Soft-gate markers: for a work item that was moved to Done with a blocking contradiction, a short marker (which findings the notice covered and when), so the same notice is not posted twice.
- A weekly scan summary: per project, how many open epics had contradictions, which work item keys, and when the scan ran. No page text or titles.
- Counters: how many findings were shown, applied, dismissed, snoozed, turned into review tasks, and how many transitions were blocked. The counters hold no page text, titles, or names.
- A short cache for the pre-ship gate, per work item: the blocking finding, page title, and the flagged line. The panel keeps an entry only when it holds a blocker; an all-clear is never cached from a person's view, because that person may not be able to read every linked page.
- A cache of AI-reworded lines, only if the optional AI path is on.
- Demo data identifiers, only if you click Create demo data.

On your Jira and Confluence content:
- A Confluence content property named same-page.pins on a page the app fixed, listing the work item keys it is pinned to.
- Jira work item properties: same-page.lastReceipt (the audit entry number and hash) and same-page.targetVersion (if you save a target version).
- Page versions, review tasks, and comments the app creates when a person clicks a button. The comment from the pin check names no page title or text. The soft-gate comment, posted by the app when a work item is moved to Done with a blocking contradiction open, names the rules and a count, never a page title or text.

## Why each permission is requested
- Read Jira work and users: read work items, and show the approver's name in the page version message.
- Write Jira work: create review tasks and demo data, store the properties above, and comment when a fixed page regresses.
- Read Confluence content, spaces, pages, labels, and search: find and read linked pages.
- Write Confluence content, pages, and labels: save an applied fix as a new page version, and create demo pages.
- Read content permissions: check whether a person may read a page before the gate quotes it.
- Read and write content properties: keep the pin on the page.
- Storage: keep the records listed above.

## Deleting data
Audit entries are not expired on a timer. Once a week, the app checks account IDs stored in the audit chain. If Jira reports the account inactive, or the account no longer exists, the app replaces that account ID in the chain with a stable pseudonym and removes the current display name from stored free-text fields when Jira still provides it. It then updates the current Same Page receipt on each affected work item. The pseudonym is derived from the account ID, so it is not irreversible deletion. Text that never contained the account ID or that display name stays in the chain. Page versions, comments, and previously downloaded audit exports are not rewritten. Sites with erasure or retention obligations must assess this before installation; do not treat the ledger as GDPR-ready.

What happens to the app's own storage after you uninstall is set by Atlassian's Forge platform rules, not by this app. See Atlassian's Forge documentation for the current terms. The app has no uninstall step of its own, so these remain in your site until you delete them: the page versions it saved (they can be reverted from page history), the same-page.pins and same-page.lastReceipt properties, the same-page.targetVersion property, review tasks, comments, and any demo pages or work items. To remove the properties, delete them with the Jira and Confluence property APIs or ask us for help.

## Certifications
We have not obtained any security certification or compliance attestation for this app. Same Page relies on the security of the Atlassian platform it runs on.

## Contact
Questions or deletion help: 2282614@mbmc.edu.np

We will update this page if the app's data handling changes.

## Added since the first version of this page
- **Change notices.** When a work item's summary or description is edited, the app checks it against its linked pages as the app, and may post one comment on the work item. The comment names rules and a count, never a page title or text. The app stores a short marker of what it noted, per work item, so it does not repeat itself.
- **Linking a page.** If a person pastes a Confluence page address in the panel, the app reads that page as the person and, if they can read it, adds it to the work item as a web link. Nothing is sent outside Atlassian.


## Evidence pack

A Jira administrator can generate a JSON pack on demand for the current work item. It includes the current check's findings, page titles and short lines visible to that signed-in administrator, Jira-side values, timestamps, finding IDs, handling events linked to those IDs, and the full audit-chain metadata. The chain metadata can include issue keys and opaque account IDs for other work items in the same installation. The app does not persist the exported file; the administrator controls any copy or sharing and should review/redact it first. The pack is not signed or compliance-certified.


Apply also stores the applier's opaque Jira account ID in the audit chain as the approver and editor (separate fields), plus the attestation, finding id, timestamp and whether the applier matched the Jira assignee or reporter. If Jira cannot return those fields, self-application is recorded as unknown. This acknowledgement does not prevent self-approval. The page version comment may contain the display name already used by the current Apply flow.


The Jira issue property `same-page.conflictCounts` contains only numeric counts for active built-in hard-fact and deprecated-decision findings. It contains no page text, finding identifiers or user IDs and is refreshed when the work-item panel checks the item.
