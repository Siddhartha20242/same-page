# Same Page

[![CI](https://github.com/Siddhartha20242/same-page/actions/workflows/ci.yml/badge.svg)](https://github.com/Siddhartha20242/same-page/actions/workflows/ci.yml)

Keep your docs and tickets on the same page.

![Jira refusing a move to Done because the linked docs contradict the ticket](docs/images/gate-refusal.png)

*Same Page just stopped a move to Done on PAY-3. The message names the rule and carries an evidence id, the same one the panel shows for that finding.*

## In one minute

**Judge path:** [three-minute brief](docs/judge-brief.md) · [60-second demo](docs/demo-60s.md) · [three-minute demo script](docs/demo-script.md) · [visual walkthrough](docs/demo-visuals.html) · [known gaps](docs/gap-register.md)


A ticket changes a hard fact. The runbook that repeats that fact does not change. Weeks later, someone follows the runbook.

Same Page reads the Confluence pages linked to a Jira work item and looks for contradictions it can prove: a version, a timeout, a limit, a port, a percentage, a date, a declared owner, a ticket status. It shows the page's own line beside what Jira says, and it can refuse the move to Done until someone deals with it.

![The Same Page panel on a Jira work item: the page's line beside the ticket's, and the one-line edit it proposes](docs/images/finding-apply.png)

*One finding on MOBL-58, on the live site. The runbook says `POST /api/v1/charge`; the epic targets v2. The proposed edit changes that line's version and nothing else, and the page is not touched until somebody clicks Apply.*

Four things to know before you read on:

- No model decides what counts as a contradiction. Fixed rules do, so the same work item and pages always give the same findings, and a refusal can be explained to the person it stopped.
- A person applies every fix. Same Page never edits a page by itself.
- Every Apply is sealed into a hash-chained log you can export and check with your own copy of the verifier.
- It runs on real Jira and Confluence sites today, and the same nine checks are also five Rovo agents and nine Atlassian MCP tools.

## What it is

Same Page is a pre-flight check for runbooks and API docs, built on Forge for Jira and Confluence. It covers hard facts only, and it knows it: a runbook that still says `v1` when the epic targets `v2`, a timeout that differs from the ticket, a ticket cited as open that closed last week. It does not check steps, process descriptions, or whether what the page says is a good idea. If a fact cannot be pinned to a number, a version, a date, a name or a status, Same Page has nothing to say about it.

![A finding in the Jira panel in dark mode: the page's line on the left, the OpenAPI spec's line on the right](docs/images/finding-card.png)

*A different rule, on a different site, in dark mode. A charge guide documents `DELETE /api/v2/charge/42`; the OpenAPI spec held on a linked page marks that operation deprecated. Nothing here can be mechanically fixed, so Same Page offers a review task instead of an edit.*

Think of it as CI for documentation truth. A ticket states facts, pages repeat them, and the check fails when the two disagree, the way a build fails when a test does. Three things make it more than a link checker.

The check can stop a Jira transition. When it refuses a move to Done, the message names the rule and shows the evidence. In an emergency a project admin can let one work item through for 24 hours. That needs a written reason, which goes into the audit log.

People and agents can ask before they act. Confluence is now context for AI agents as well as for people, and a stale runbook turns into a wrong action. The same nine checks are Rovo actions and Atlassian MCP tools, and there is an open skill file at [skills/same-page/SKILL.md](skills/same-page/SKILL.md). `check-issue-docs` also returns a one-line receipt with the work item, the number of pages, the fixed rules and the evidence ids. An agent or a person can paste it next to what they did. It says what ran and never says the docs are correct.

The rules prove and a person approves. We offer a suggested edit only after checking that it changes nothing except the version references on that line, and applying it is refused unless it lands exactly where proposed. New rules start as Draft (counted but hidden), then move to Warning, then Blocker, like a feature flag rollout. A noisy rule can be tried before it blocks anyone.

No model decides what counts as a contradiction. Fixed rules do, so a finding can be repeated and explained afterwards.

## Where it stands

- It runs on real Jira and Confluence sites and in Rovo.
- It catches a stale API version, a deprecated decision, a closed ticket still cited as open, differing times, limits and dates, and explicit environment-name mismatches for the same subject. Admins can add their own rules and declare facts that every page on the site should agree on.
- It reads OpenAPI specs written in YAML as well as JSON, and it skips sections headed Legacy, Deprecated, Archive or Previous versions.
- No real team has used it yet, so its accuracy on real documents is unmeasured. Every finding has "real" and "false alarm" buttons so that a pilot can measure it.
- This is our entry for Codegeist 2026 in Apps for Software Teams. We are exploring the Atlassian MCP and Best Agents bonuses; the MCP endpoint is live, but no signed-in third-party client call has been recorded, so MCP bonus eligibility is unverified. Five Rovo agents and an MCP module are included. Follow the [signed-in MCP smoke procedure](scripts/mcp-smoke.md) and record evidence in [docs/mcp.md](docs/mcp.md).
- To try it, see [Try it](#try-it). Short on time? [docs/judging-map.md](docs/judging-map.md) lists, per judging criterion, what to look at and what we have not shown. To find your way around the documentation, start at [docs/README.md](docs/README.md).

## The problem

At 2:00 AM an on-call engineer follows a runbook that says the timeout is 30 seconds. The epic changed it to 10 seconds three sprints ago. Or a runbook says `/api/v1/charge`, the epic targets `v2`, and the engineer calls a retired endpoint. Anyone could have caught the contradiction weeks earlier, but docs and tickets live in different tools and nobody looked.

Stale runbooks are a known part of real incidents. Slack's own engineering post on a January 2024 Kibana failure says its runbook was out of date and the old backup failed when they tried to restore ([Slack Engineering](https://slack.engineering/break-stuff-on-purpose/)). That post does not say which fact in the runbook was stale, so we do not claim Same Page would have prevented it. It targets this class of problem: a ticket changes a hard fact and the linked runbook does not.

### Isn't this solved by keeping one source of truth?

Good advice, and teams that follow it have fewer contradictions: keep each fact in one place, embed live Jira macros instead of typing dates and versions, and put a "last verified" date on critical runbooks. It depends on every person doing it every time. A macro helps with a status or a fix version, but it does nothing for "the timeout is 30 seconds" typed into a paragraph two years ago, and nothing tells you when someone copied a value anyway. Same Page is the safety net for the pages that did not follow the advice. It is the automated drift check that advice recommends, so no team has to write and maintain its own script.

### How a fixed rule finds a fact in a paragraph

It does not read meaning. It looks for a number with a unit (`30 seconds`, `1h30m`, `25 MB`, `port 8443`, `5%`, an ISO date after a milestone word), then takes the few words before it as the subject. A ticket value and a page value are compared only when the subjects share at least two words, the units match, and neither line is history ("was 60s before the rewrite"), an example, a default, a range or a different environment. When in doubt it stays silent, because a false alarm costs more than a miss. On 100 pairs we wrote, two rounds of first runs on unseen wording found 40% and then 67% of the contradictions with at most 1 false alarm, and after fixes there are no false alarms and 84% are found. That is our own wording, not real data ([docs/accuracy.md](docs/accuracy.md)).

### A person stays in charge

Same Page never rewrites a page by itself. It blocks the move to Done, shows the page's line beside Jira's, and offers a one-line fix only after checking that the edit changes nothing but the version. A person applies it, and the audit log records who did.

You can also see what it read, which matters when it finds nothing. The "What was checked" tab names every page it opened and every value it took out of the ticket, so a clean result is something you can check rather than something you have to trust.

![The What was checked tab: the two pages it read, 11 of 11 rules run, and the one value it took from the work item](docs/images/what-was-checked.png)

## Why detection has no model

We kept AI out of the decision on purpose, for three reasons a team can check.

- The same work item and pages always give the same findings, so a refusal can be reproduced and explained to the person it stopped.
- No model reads page text during detection, so wiki content cannot steer a finding. The agent and MCP tools do hand page text back to a model. Those outputs are flattened, capped and marked as data, which lowers the risk without removing it. That is why the tools are read-only.
- A finding does not change because a model changed.

A model has a place here, but not where a mistake blocks someone. Detection and the gate use fixed rules. A model may explain or summarise afterwards, as the Rovo agents do, and its words never decide a finding. Teams that want a model to find contradictions can run one beside this; we make the blocking part checkable.

This is what makes a transition gate defensible. When Same Page stops a transition, the evidence is the page's own line next to Jira's own field. As far as we can tell no other app stops a Jira transition on this evidence. Linked Docs Review is a close neighbour that starts from a field change and asks people to review. We compared listings only, not installs ([docs/alternatives.md](docs/alternatives.md)).

## Who it is for

Three moments in a software team's week, each with a different person.

A release owner deciding to ship. The gate refuses a move to Done while a blocking contradiction is open, and the release-check agent answers "is project PAY ready to ship?" and says what it could not check.

An on-call engineer about to follow a runbook. The on-call agent answers "can I trust the runbook for PAY-1 right now?" with the page line next to what Jira says.

<img src="docs/images/on-call-agent.png" alt="The on-call agent in Rovo chat answering that a contradiction was found for MOBL-58, with the page line and what Jira says" width="420">

A developer implementing against an API version. The panel shows a page that still says v1 against a v2 target, the number or date that differs, and what Same Page read from the ticket.

The audit trail helps a fourth reader, a compliance lead, and the spec and duplicate rules help the API team. We lead with the first three.

| Reader | Rules that matter most | What they get |
|---|---|---|
| Release owner, on-call lead | R1 stale version, R4 stale status claim, R6 closed ticket, R8 to R10 numbers and dates | A runbook that contradicts the release is caught before someone follows it. |
| Developer, API and platform team | R1 stale version, R5 spec mismatch, R7 pages disagree | Docs that describe an endpoint the spec does not have, or two pages that give two answers. |
| Governance and compliance lead | R2 deprecated decision, R3 missing field, and the audit log | Withdrawn decisions and missing fields are caught at transition time, and every applied fix is sealed in a tamper-evident log. |

Public surveys put an hour of downtime above $300,000 for over 90% of mid-size and large enterprises (ITIC, 2024). No survey we found isolates outages caused by stale documentation, so we do not claim a saving. The aim is to remove one avoidable cause, and the pilot below is how we plan to measure it.

## How it differs from tools that write docs for you

Code-to-docs generators start from the code and use a model to draft documentation. Same Page starts from the work item and the pages people already wrote, compares them with fixed rules, and stops at the contradiction and its evidence. It writes no prose. That keeps it small and easy to trust, and it can sit beside a docs generator.

It reads Jira work items and Confluence pages only. Reading READMEs, Google Docs or Notion would need external network access, and that would end the app's "no external egress" guarantee, so we left it out. [docs/extending.md](docs/extending.md) sketches how a new source could plug in. It is a design, not a feature.

## What it does

One work item at a time looks like the panel above. A whole project looks like this.

![The Same Page overview for a project: 2 blocked, 3 warning, 1 clean, and a row per work item saying which fact disagrees](docs/images/project-overview.png)

*The project page on the live site, 30 November 2026. Six work items, five of them contradicted by their own docs: a deprecated decision, a stale version, a rate limit of 100 against 200, a code freeze on the 8th against the 1st, and a session timeout of 30 minutes against 15. Each row says which fact disagrees, so you can tell at a glance whether this is one bad page or a project that has drifted.*

| Step | What happens |
|---|---|
| Discover | Finds candidate pages for a work item through Jira remote links, Confluence search, or a pasted URL. |
| Detect | Runs deterministic rules with no AI, so every finding is reproducible. |
| Show evidence | Shows the exact line from the page beside what Jira says, with timestamps, authors and the stale token highlighted. |
| Propose a fix | Rewrites the line mechanically when that is unambiguous (`v1` to `v2`). For an ambiguous line, an optional Forge-hosted Claude path can reword that one line. It is off by default (see Security), and the result must pass the same rule check before anyone sees it. |
| Human decides | Apply (only after checking “I reviewed the page's line against Jira's value and confirm this minimal edit”), create a review task, snooze for 7 days, or dismiss with a required reason. Apply records approver and editor account IDs, time, finding id and attestation in the hash chain; self-application is allowed and marked, not blocked. |
| Record | Apply is sealed into a hash-chained audit log and anchored on the Jira work item. The Audit Trail lets a Jira admin export a JSON evidence pack for one work item, with visible lines, exact finding IDs, matching handling events and the full verifiable chain. It is not signed; inspect and redact before sharing. |
| What if | Before a work item's target version changes, `what-if-version` shows which linked pages would start contradicting it and which would stop. It runs the same fixed rules over the same pages, once as things are and once with only the version replaced, and changes nothing. It is a read-only action, an MCP tool and a question for the developer agent. |
| Guard | After a fix, the page is pinned. If someone edits the old version back in, Same Page comments on the work item. |
| Gate (optional) | A Jira workflow validator refuses the transition and names the rule, the page, the next step and a short evidence id that matches the one the panel shows. It lets the transition through on any error. The panel and review tasks work without it. |

That is the loop. Everything else is built around it, and you can skip it on a first read.

### Find conflicted work items with JQL

When a Jira work item is opened in Same Page, the app refreshes a text-free issue-property index from the same findings shown in the panel. Filter hard-fact conflicts and deprecated-decision conflicts separately:

```jql
decisionConflicts > 0
policyConflicts > 0
```

The index is updated on panel checks; it is not a site-wide scan, and a work item that has not been opened since its docs changed may have an older count. See [docs/jql.md](docs/jql.md).

<details>
<summary><b>The other fifteen things it does</b> — team rules, declared facts, break glass, the playground, the weekly scan, the agents, and the rest</summary>

| Feature | What happens |
|---|---|
| Team rules | A Jira administrator can add up to 10 rules from three fixed templates: a phrase on the page while the status is (or is not) a value, a phrase while the work item has a label or component, and a label that needs a phrase. They are plain-text matches, previewed against the current work item before saving. They run in the panel, the gate, the soft gate, the weekly scan and the agents. Rules can be copied as text to another site, and every imported rule is checked like a typed one. |
| Facts everyone should agree on | An administrator declares a fact once ("access token expiry" is "1 hour", or "payments service owner" is "Team Atlas") and "Check the whole site now" searches Confluence for pages that state it differently. It needs no Jira link, so it reaches pages nobody connected to a work item. It reports and never edits. Matching follows rules R8 to R10: same kind of value, same unit, two shared subject words, with history, dated log lines, examples, defaults and different audiences ("for admin users", "in staging") skipped. |
| Rule stages | Every rule has three stages. Draft runs and is counted but shows nothing and cannot block. Warning shows findings and sends notices. Blocker can also stop a transition. The Rules list shows how many findings a draft rule would have raised, so a new rule can be tried on real data first. |
| Break glass | When a blocker is a false alarm in an emergency, a project administrator or Jira administrator can let one work item through the gate for 24 hours. A written reason is required, the grant and every use are recorded in the audit chain, findings are still shown, and it can be revoked. |
| Rule playground | An administrator pastes sample work item and page text and sees which rules, team rules and declared facts would fire, and on which line. Nothing is read from the site or saved. |
| Watch-only gate | An administrator can set the gate to watch only. It allows every transition and counts the ones it would have refused, shown on the overview. Switch to enforcing when the team trusts it. |
| Pilot report | One button produces a plain-text summary with per-rule real, false-alarm and undecided counts, precision and sample size, with no page text or names. Fewer than 10 reviewed findings for a rule is labeled “not a measurement”; recall is unavailable unless the pilot also labels sampled pages the app did not flag. |
| Notices as it happens | Editing a work item's summary or description into a contradiction leaves one notice comment, and so does moving it to Done with a blocking one open. Notices name rules and a count, never page text, and never block. This works in team-managed projects too. |
| Link a page | Paste the address of a Confluence page on the same site into the panel to link it to the work item. You must be able to read the page. |
| What was read | The "What was checked" tab lists the pages read and the values taken from the work item (for example "2 hours (access token expiry)"), so a person can see what the pages were compared against. |
| Weekly scan | Once a week the app checks open epics, and the project overview shows how many have contradictions and how many are new since the last scan. |
| Overview | A project page called "Same Page overview" lists up to 20 open epics and in-progress work items with a verdict, a finding count and the reason for anything it could not check. It is read-only. |
| Agents | Five read-only Rovo agents share nine checks that are also MCP tools: a release check (is project PAY, or release 2.3 of it, ready to ship?), an on-call check (can I trust this runbook right now?), a developer check (which docs contradict this ticket before I build, and what would break if it moved to v3?), a docs owner (which pages are out of step, grouped by page) and an audit trail agent (what happened to the contradictions on PAY-1?). They answer from the same evidence as the panel and cannot change anything. We cut the set from nine to five on 2026-11-28 so each one is distinct. On the observed two-product install, each agent appears twice in Rovo's picker; both listings answered the same way where tried. The cause is unconfirmed. See [docs/agent.md](docs/agent.md). |
| Real or false alarm | Every finding has "Yes" and "False alarm" buttons. The marks are counted per rule and shown on the overview and to the agents, with a warning while the sample is under 10. Marking never hides or changes a finding. |
| Impact on this site | The overview shows what Same Page has done here: contradictions found, fixed, sent to owners, dismissed, transitions refused. A time-saved figure appears only if a Jira administrator types their own minutes-per-fix estimate. See [docs/impact.md](docs/impact.md). |

</details>

The audit trail is the part we took most seriously, because an audit log that can quietly lie is worse than none at all.

![The Audit trail tab: Chain intact, 6 sealed entries, and the events listed oldest first with their seals](docs/images/audit-trail.png)

*The chain on the live site. Every entry carries the hash of the one before it, so changing or deleting an old entry breaks every seal after it. Export it and check it yourself with `scripts/verify-export.mjs`; the panel says "chain broken" rather than showing a clean trail it cannot stand behind. Deleting the index key instead of editing an entry used to pass as an empty, intact log, and no longer does.*

### The rules

| Rule | Default | Fires when |
|---|---|---|
| R1 stale version | Blocker | A linked page documents a version other than the work item's target, and the page was not edited after the status change. |
| R2 deprecated decision | Blocker | A linked decision page is Deprecated or Superseded while the work item is still active. |
| R3 missing field | Warning | A required field is empty while the work item is Done. |
| R4 stale status claim | Warning | A page calls a work item "planned" or "shipped" when Jira says otherwise. |
| R5 spec mismatch | Blocker | A doc line such as `DELETE /api/v2/charge/42` disagrees with an OpenAPI 3 spec (JSON or YAML) held in a linked page. Deprecated is a block, unknown is a warning. |
| R6 closed ticket | Warning | A page treats another ticket as still open ("blocked by PAY-9") but Jira says it is Done or Closed. It only warns. |
| R7 pages disagree | Warning | Two linked pages document the same endpoint or API at different versions (`POST /api/v1/charge` against `/api/v2/charge`, or "Payments API v1" against "v2") and the ticket cannot settle it because it has no target version or targets neither. It shows both lines. It stays silent if the target matches one page (R1 handles that) or the wording is historical. |
| R8 duration differs | Warning | The work item and a page give different times for the same thing, such as "Access token expiry should be 1 hour" against "Access tokens expire after 30 minutes". It reads number words and common phrasings too ("thirty minutes", "half an hour", "1h30m", "two hrs", "120 mins") but not vague amounts like "a couple of hours". |
| R9 limit or port differs | Warning | Different limits, sizes, counts, ports or percentages for the same thing ("100 requests per minute" against "200 requests per minute", `port 8080` against `port 9090`, "canary share 10%" against "25%"). |
| R10 date differs | Warning | Different dates for the same milestone: release, deadline, code freeze or cutover. |

R8 to R10 read the work item's summary and description, so they need no target version and no status change. They stay quiet unless both sides name the same subject and use the same qualifier ("up to", production against staging), the work item gives one value and the page a different one, and the page line is not history. Same Page cannot tell which side is right, so it offers no Apply for these and describes both ways to resolve it.

A Jira administrator can move any rule between Draft, Warning and Blocker from the Rules tab in the panel, which lists all eleven rules even when nothing is found. Only a Blocker can stop a transition. Notes that may be intentional history (near "rollback", "legacy", "migration" or "deprecated") are listed but never block.

## Try it

1. Install the app on a site that has Jira and Confluence, using the installation link in the Devpost submission. Install it for both products and accept the consent screens.
2. Open any Jira work item, then the apps menu (the puzzle icon under the title) and choose Same Page. On a site where the panel is already pinned, it sits below the linked pages.
3. As a Jira administrator, click "Create demo data". It creates a runbook page, a deprecated decision page, an epic and the links between them. It is administrator-only because it creates work items and pages.
4. Open the epic it names. You will see three contradictions with evidence: a stale runbook version, a deprecated decision, and a token expiry that the epic and the runbook state differently. Click "Apply" on the runbook version finding, then check the Confluence page history. Version 2 changes only the flagged line.
5. Optional, and it needs a company-managed Jira project and a Jira admin: attach the gate to the Done transition by following [docs/gate-setup.md](docs/gate-setup.md), then try to move the epic to Done before fixing the page.
6. Optional: in Rovo chat, pick "Same Page on-call check" and ask "Can I trust the runbook for `<KEY>` right now?"
   Rovo may list each Same Page agent twice. The app is installed once for Jira and once for Confluence (step 1), which is the likely cause (the install list shows both). On 2026-11-21 both entries, asked the same question about MOBL-58, found the same two blocking contradictions and the same suggested edit, so either works. Not checked: whether a one-product install shows each agent once.
7. Optional, no install and no account: `node scripts/demo-tamper.mjs` builds a small audit chain with the app's own code (generated data, not from a real site) and attacks it twice. It changes one field of one entry and verifies again, which fails at that entry. Then it edits nothing at all and deletes the log's index key, which until 3.40.0 made the whole log read as empty, and empty read as intact; both the app and the auditor's own verifier now refuse it.
8. Optional, no install and no account: `node scripts/demo-whatif.mjs` shows the what-if check on generated data (not from a real site): which pages would start contradicting a work item if its target version moved from v2 to v3, before anyone changes it.
9. Optional, no install and no account: `node scripts/demo-incident.mjs` runs the on-call story on generated data (not from a real site): a release ticket changed a version, a timeout and a freeze date, the runbook did not, and Same Page names all three. It also says what it does not find.
10. Optional, no install and no account: `node scripts/demo-silent.mjs` shows one real contradiction flagged and seven look-alikes left alone (an example, history, another environment, a default, a range, a different thing, the same value in other units).

Short on time? Use step 6 with the "Same Page on-call check" agent; it is the one to start with. If a work item states no version, time, limit, port, percentage or date, the panel says "Nothing to compare yet" rather than reporting a clean result.

Nothing changes unless a person clicks a button. The demo data is created as the person who clicks, in a project and space they can write to.

## What was verified on a real site

All of this was observed on real Jira and Confluence sites: a dev site, and a second site running the production build. [docs/live-results.md](docs/live-results.md) has the full log, including every bug the real site exposed.

- The panel, "Create demo data", the R1, R2, R4 and R5 findings, Apply (page version 2, one line changed), review tasks, snooze and dismiss.
- The gate refusing a move to Done with the evidence (most recently on 7 November 2026, PAY-3, rule R5, evidence #678086a8), and allowing it after Apply fixed the page.
- The gate withholding quoted page text from a person who cannot read the page.
- Break glass end to end: refused, allowed with the override, refused again after it was revoked.
- The audit trail showing "Chain intact", its anchor on the work item, and an exported copy that passed `scripts/verify-export.mjs` while a one-field edit made it fail.
- The pin guard commenting after the old version was edited back.
- The soft gate, the change notices, the weekly scan, R8, team rules, link a page, the severity filter chips and the real or false alarm buttons.
- Rule export and import: a saved team rule came out as `{"samePageRules": 1, ...}` text and a pasted rule went back in as a second rule. Both test rules were then deleted.
- R8, R9 and R10 firing on real work items, seen on the project overview on 30 November 2026: a session timeout of 30 minutes against 15, a rate limit of 100 requests per minute against 200, and a code freeze on 2026-12-08 against 2026-12-01. The work items and pages are demo content we seeded, so this shows the rules working end to end on a live site, not that they work on a team's own writing.
- The patch preview on a real R1 finding, showing the lines around the change and the one line that changes. In the same test, a `v1` line under a "Legacy" heading was skipped, and an OpenAPI spec written in YAML inside a Confluence code block was read, which made R5 fire on a deprecated operation.
- The optional AI fix on an ambiguous line, which passed the same verification when we switched the AI path on for a test.
- All five agents are listed in Rovo chat, each twice (one entry per installation is the likely cause). Each was run on the production demo site at some point. On 2026-11-28, on production 3.30.0 to 3.32.0, the on-call check and the developer check (the what-if question) were re-run on MOBL-58 and answered correctly. One on-call answer attached the verified edit to the wrong finding; we added a sentence to the prompts to keep each edit with its own finding, and the next answer was correct, but that is one sample. The release check on a whole project took about 90 seconds to answer.

![A comment from the app on a Jira work item saying it was moved to Done with one blocking contradiction still open, and that this is a notice, not a block](docs/images/soft-gate-comment.png)

*Where the gate is not attached, or the project is team-managed and cannot have one, the app leaves this instead: one comment, the rule named, no page text, and nothing blocked.*

## Security and privacy

- The manifest declares no `permissions.external`, so the app calls only Atlassian APIs.
- Panel actions use `asUser`, so reads and writes follow the person's own Confluence permissions. The gate checks page read permission for the person making the transition before it quotes any page text, and shows a redacted message if it cannot tell. If that person cannot read a page, the refusal shows the rule name but not the page title or text.
- Forge storage holds dismiss and snooze records, the audit chain, and counters. The counters hold no page text, titles or names, and the pin guard's comment names no page title or text.
- Apply and handling metadata store opaque Jira account IDs. There is no selective erasure job: rewriting an old actor changes the hash chain and Jira receipt anchors. Review [docs/security.md](docs/security.md) and [docs/privacy-policy.md](docs/privacy-policy.md); do not treat the audit log as GDPR-ready.
- Detection never calls a model. The shipped app sends nothing to a model unless the developer sets `SAME_PAGE_AI=1`, because Forge LLM calls are billed. When on, it may reword one ambiguous line, capped at 40 calls a day and cached for 24 hours, limited to version-only changes, and its output is rejected unless it passes the rule check.
- Same Page reads Confluence pages and Jira fields through their standard APIs. It does not use the Teamwork Graph.
- Setting the `SAME_PAGE_KILL` environment variable makes the gate allow everything.
- Every scope is listed with its reason in [same-page-app/manifest.yml](same-page-app/manifest.yml).

## Limits

We would rather you read these here than find them in a demo. The short version: no team has used it on their own documents yet, so there is no real-world accuracy figure; the gate needs a company-managed project; and the audit log detects tampering but cannot prevent it.

- There is no real-world accuracy figure. On 100 pairs the authors wrote to read like real runbooks, the first runs on unseen wording scored precision 0.86 / recall 0.40 and then 1.00 / 0.67; after fixes all of them score 1.00 and 0.84, but we tuned on them ([docs/accuracy.md](docs/accuracy.md)). Precision and recall of 1.00 are on 30 fixtures the authors wrote, which guards against regressions and measures nothing. We also ran the engine on 559 page and ticket pairs from 12 public Apache projects ([docs/public-data-probe.md](docs/public-data-probe.md)). In the default mode it raised no finding. With the opt-in Fix Version source it raised 4, all false positives, because a product release number is not an API version, so that source stays off. We fixed the two false positives from the first probe (a dated status log and a delivery-phase "v1"), then checked on projects we had not tuned on. That check found more Fix Version false positives, and we guarded two of them. Public wikis rarely state hard facts, so there is still no true finding and no precision figure. The probe shows a low false-alarm rate. It does not show recall, and it is not a pilot. No real team has used the app yet, and [docs/pilot-kit.md](docs/pilot-kit.md) is the plan for collecting honest numbers.
- R8 to R10 are new and tuned to stay quiet. They have not been run on a team's own documents. On a set of 42 reworded cases we wrote ourselves (`fixtures/rewording.json`), they catch 21 of 25 contradictions and leave all 17 agreeing statements alone. Because we wrote those cases, the figure guards our wording and does not measure real recall. The four they miss need real meaning: "the API allows 500 calls a minute" against "rate limit", "signed out after 45 minutes of inactivity" against "session timeout", "retried within 30 seconds" against "retry window", and "a couple of hours". A page that names only "the token" will not match a ticket about "auth token expiry", because we require two shared subject words.
- Verification proves a fix is minimal, not that it is right. An edit must change only version references and clear the flagged contradiction. It does not prove the new version is correct, so a human always reviews it.
- R1 needs a target version on the work item (in the summary, a component, or set from the panel). Without one, R1 is skipped and the panel says so, and the other rules still run. Free-form version names are not matched. A three-part number such as `v1.2.3` is read as another product's release number and is not compared with the target. That keeps a Kubernetes or tool version out of R1, and it also means an SDK pinned at `v1.2.3` is not flagged.
- The Confluence byline finds work items only by Jira keys written in the page text, so a page linked from an epic that never names it shows "not checked".
- The site-wide fact check reads at most 8 pages per fact (the first ones Confluence returns for the subject's nouns) and 5 facts per run. A clean result means those pages agree, not every page. It finds only times, limits and dates, and only a differently worded line that uses the same unit and shares two subject words.
- Team rules are plain-text matches from three templates, with no pattern language. They run everywhere except the Confluence byline. A phrase containing history wording (for example "legacy") is skipped on that line, like the built-in rules.
- R5 reads OpenAPI 3 in JSON or YAML held in a linked Confluence page, in a code block or plain text. It does not read attachments. A spec that does not declare its base path (a `servers` entry) cannot be matched to a documented path that includes it, so R5 stays quiet rather than guess.
- The gate works only in company-managed projects, because Jira does not offer validators in team-managed ones.
- The audit log is tamper-evident. It detects rewritten history, a missing or rewound index, and an export with holes in it, but it cannot stop someone with storage write access from rewriting the whole chain. Forge storage has no conditional write on plain keys, so an append cannot be atomic: two requests appending at the same instant can still, rarely, lose one event or leave a chain that fails verification. It is never silent about it — the panel says the chain is broken rather than showing a clean trail. `node scripts/stress-ledger.mjs 400 7` reproduces the measurement, and [docs/limits.md](docs/limits.md) gives the numbers for this version and for the version before it.
- We have not tried third-party MCP clients. The Rovo agent path is verified. `jira:workflowValidator` and `rovo:mcp` are Preview modules, and without the validator the panel and review tasks still work ([docs/gate-setup.md](docs/gate-setup.md)).
- If the optional AI path is off or its daily cap is reached, an ambiguous line gets no automatic edit. The panel says so and offers a review task instead. Detection is unaffected.
- A rule that people mostly dismiss (at least 5 outcomes, half or more dismissed) adds one calm line to the panel. It never hides findings, changes severity, or suppresses a blocker.
- R11 conservatively warns when explicit environment names disagree for a matching subject; it cannot infer which environment is intended. R6 reads the status of at most 5 tickets a page mentions, by status name only.

## Plan

1. Run a pilot first, with 1 to 3 teams over 1 to 2 weeks. Teams install the app on a test project and label each finding real or false alarm. We report counts and precision with the sample size, whatever they turn out to be. The method is in [docs/pilot-kit.md](docs/pilot-kit.md). No pilot has run yet, so no real-world precision or time-saved figure exists.
2. Still unseen on a real site: the tuning suggestions, which need at least 5 handled findings on a rule. They are covered by offline tests.
3. Choose the next rules from what the pilot's false alarms and misses say. Owners and on-call names are likely candidates.
4. Maybe add an optional AI tier that may only propose candidates, shown only when both quoted lines exist verbatim, warn-only and off by default. It would cost money per call, so it is not built.

## Architecture

```
src/                  detection engine, plain TypeScript, no Forge imports (tested offline)
same-page-app/        the Forge app: manifest, resolvers, UI Kit panel, validator, Rovo tools
  src/core/           synced copy of src/ (npm run sync)
test/  fixtures/      440 tests, the 30-pair fixture set and the reworded-case set
scripts/              live gate check, receipt verifier, payload capture, public-data probe
docs/                 live results, gate setup, pilot kit, feasibility
```

```mermaid
flowchart LR
  subgraph Jira
    WI[Work item] --> GATE[Workflow validator: Done gate]
    WI --> PANEL[Issue panel and project overview]
    EV[issue-updated trigger] --> WATCH[Re-check and comment]
  end
  subgraph Confluence
    PG[Linked pages and OpenAPI specs]
    BYL[Byline: page-updated guard]
  end
  subgraph Same Page core
    EXT[Fixed-rule extraction: versions, times, limits, ports, percentages, dates, names]
    RULES[10 rules plus admin rules and declared facts]
    LOG[(Hash-chained audit log, Forge KVS)]
  end
  subgraph Rovo and MCP
    AG[Rovo agents] --> ACT[Read-only actions]
    MCP[rovo:mcp tools] --> ACT
  end
  PG --> EXT
  WI --> EXT
  EXT --> RULES
  RULES --> GATE
  RULES --> PANEL
  RULES --> ACT
  PANEL -->|person clicks Apply| FIX[Verified one-line edit] --> PG
  FIX --> LOG
  GATE -->|override with reason| LOG
```

No model is in the detection path. Rovo agents and MCP tools call read-only actions and hand back findings with evidence. The optional Forge LLM module is off unless the developer sets `SAME_PAGE_AI=1`.

Forge modules: `jira:issuePanel`, `jira:projectPage`, `jira:workflowValidator`, `confluence:contentBylineItem`, two `trigger` modules (a Confluence page-updated guard and a Jira issue-updated watcher), a `scheduledTrigger` for the weekly scan, eight `action` modules, five `rovo:agent` modules, `rovo:mcp` and `llm`. The language is TypeScript (strict) with UI Kit native.

## Run the tests

```bash
npm install
NODE_OPTIONS="--experimental-strip-types --disable-warning=ExperimentalWarning" npm test  # 440 tests (Node 22; see docs/tests.md)
npm run typecheck
```

Requires Node 24. These two commands also run on every push in GitHub Actions (`.github/workflows/ci.yml`). How a change reaches Forge, and the deploy failures that were actually hit, are in [docs/deploy.md](docs/deploy.md). A reviewer's summary of data handling and dependencies is in [docs/security.md](docs/security.md); recent versions are in [docs/changelog.md](docs/changelog.md); who it is for and how a team would adopt it is in [docs/business-case.md](docs/business-case.md). To verify an Apply receipt offline: `node scripts/verify-receipt.mjs`.

To deploy your own copy, install the Forge CLI (Node 24.22 or later), then from `same-page-app/` run `forge register`, `forge deploy`, and `forge install` for Jira and for Confluence.

## License

MIT. See [LICENSE](LICENSE).
