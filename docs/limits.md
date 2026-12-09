# Limits, budgets and failure behaviour

Every limit below is a constant in the code. Where a limit is hit, the app says so; it never reports a clean result for something it did not check.

## Per check (the Jira panel)
| Limit | Value | When it is hit |
|---|---|---|
| Linked pages read per work item | 5 | The best-ranked five are read. The panel names the pages it read. |
| Other tickets a page cites (R6) | 5 | Only the first five are read; unreadable ones are skipped. |
| R11 candidate lines | 500 per side; 400 characters per line; up to 30 claims per side | Only explicit known environment names and matching subjects are compared. The result is a warning with no Apply action; it does not determine which environment is correct. Historical, example, default and ambiguous lines are skipped. |
| Ticket description read for R8 to R10 | first 6,000 characters | The rest is not compared. |
| Page text quoted in evidence | the matching line only, never the whole page | The audit chain keeps at most 200 characters of it. |
| Fix proposals | one line, version references only | Anything else gets "No automatic edit". |

## Project overview and weekly scan
| Limit | Value | When it is hit |
|---|---|---|
| Items on the overview page | 20 most recently updated open epics and in-progress items | The page says the project has more. |
| Time and request budget, overview | 20 seconds, 60 requests | Items not reached are listed as "Not checked: not reached before the budget ran out". |
| Weekly scan | the 20 most recently updated open epics **across the whole site**, 40 seconds, 80 requests | On a busy site the scan covers only those 20, so a project's weekly numbers may cover few or none of its epics. The overview says "no open epics in this project were checked" in that case. |

## Break glass, draft and export
| Item | Behaviour |
|---|---|
| Break glass | Project administrators and Jira administrators only; 24 hours; one work item; a reason of at least 8 characters; findings stay visible |
| Draft rule | Counts findings once each; nothing is shown, noticed or blocked |
| Audit export | Jira administrators can export the full chain (up to 2,000 entries) and a current per-work-item JSON evidence pack; hash-chained, not signed |
| Storage values | Forge storage rejects `null`, so cleared values are stored as an expired or empty marker |

## Fact registry
| Limit | Value |
|---|---|
| Facts per site | 10 declared, 5 checked per run |
| Pages read per fact | 8, the first Confluence search returns for the subject's nouns |
| Time limit | 20 seconds per run; if reached, the result says so |
| Who can run it | Jira administrators, and it reads only pages that person can read |
| What it finds | times, limits and dates, using the same matching as rules R8 to R10 |

## Custom rules
| Limit | Value |
|---|---|
| Rules per site | 10 |
| Phrase length | 3 to 80 characters |
| Matching | plain text, ignoring case; first matching line per page; history-worded lines skipped |
| Where they run | the panel, the gate, the soft gate, the weekly scan, the agent and MCP tools. Not the Confluence byline. |

## Gate mode and pilot report
Watch only changes only the answer the validator gives (always allow) and adds one counter; findings, the panel and the soft gate notices are unchanged. The pilot report holds counts only and is built on demand for an administrator; it is not stored.

## Apply attestation
Apply requires the person to attest that they reviewed the page line against Jira and confirm the minimal edit. The hash-chained entry records the opaque account ID as both approver and editor (separate fields), the timestamp, finding id, attestation text and whether the actor is the work item assignee or reporter. If Jira cannot return the assignee/reporter fields, the self-applied value is unknown. This is an acknowledgement, not separation of duties: an assignee or reporter can apply their own change.

## Review marks and pilot report
One mark per finding id, at most 30 ids read per panel load, counts capped at 100,000 per rule. A finding whose evidence changes gets a new id and so a new mark. First-shown counts per rule begin when this per-rule counter is installed; earlier history may be missing from undecided counts. Precision is real / (real + false alarm) using decided findings only. Per-rule sample sizes under 10 are labeled “not a measurement.” Recall is unavailable unless a team separately reviews sampled pages/work items with no finding and counts missed contradictions.

## Overview extras
| Item | Behaviour |
|---|---|
| Run the weekly scan now | Administrators only. Same 20-epic site-wide limit and 40 second budget as the scheduled scan. Scheduled triggers run once per installation and storage is per installation, so the scheduled result can land in the other product; this button saves it where the overview reads it. |
| Minutes per fix | 1 to 240, set by an administrator. Blank means no hours figure is shown. |

## Agent and MCP tools
| Limit | Value |
|---|---|
| Work items per `scan-issues` call | 10 |
| Time and request budget per call | `scan-issues`: 40 seconds, 80 requests. `project-brief`: 22 seconds, 100 requests, so it fits inside the default function timeout. Items not reached are reported as unchecked. Since 7.53.0 up to three work items are checked at once (each one is admitted only if the request budget still covers its worst case), which helps when time is the limit. Measured on 2026-11-08 on the production demo project (20 open items): the overview still checked 8 and left 12 unreached, the same as before, because the request budget (60 on the overview page) stops the run before the time budget does. So this change does not raise coverage there. Since 7.54.0 the overview page shows a **Check the rest (N left)** button when a run stopped early; it keeps the rows already decided and checks only the others, so a project of up to 20 items can be finished over a few clicks instead of restarting at item 1 each time (before 7.54.0, "Check again" always started from the first item, so the later items could never be reached). Seen live on 2026-11-08 on the production demo project (20 items): the first run checked 8 and left 12 unreached; one click on Check the rest resolved the other 12, so no item was left as "not reached". Only 2 of the 20 turned out to be checkable: 10 had related pages the viewer cannot read and 8 had no related Confluence page. On a large project the brief can still stop before the last items. |
| Quoted text | flattened to one line, 160 characters, and marked as data to report, never instructions |

## The gate and the soft gate
| Behaviour | Value |
|---|---|
| Validator live-check budget | 6 seconds. Slower means the transition is **allowed**. |
| Cached "all clear" | trusted for 5 minutes. A cached block is re-checked live when possible and the live answer wins. |
| Failure | Fails open. Any error, timeout, unreadable page or missing data allows the transition. |
| Soft gate | One notice comment per distinct set of blockers on a work item. It cannot stop a transition. Any error ends the run without a comment. |
| Emergency off | the `SAME_PAGE_KILL` variable turns off the gate, the soft gate and the scan. |

## Atlassian rate limits
A 429 from Jira or Confluence stops the run. The panel and tools say Atlassian is rate limiting the app and to try again. Nothing is cached as a result.

## Storage
Forge storage holds small records only (triage, counters, one audit entry per applied fix, rule severity settings, soft-gate markers, one weekly summary). The audit chain grows by one entry per applied fix, and verifying it reads each entry once, so the Audit trail view is slower on a very long chain.

## What happens at scale
- A site with hundreds of epics: the overview and the weekly scan show only the most recently updated 20. Use the panel on a specific work item for the rest.
- A work item linked to many pages: only the best five are read.
- A very large page: the whole page is read for matching, but evidence quotes one line.

## What we have not measured
We have not load tested the app. The limits above are budgets chosen to stay inside Forge's function time limits, and they were exercised on small sites only.

## Change notices and linking
| Item | Behaviour |
|---|---|
| Change notice | Fires on an edit to the summary or description only, once per distinct set of contradictions, and not when the same event moves the item to Done. It runs as the app and may read pages the editor cannot, which is why it names no page text. |
| Link a page | One page address at a time, on the same site only, and only if the person can read it. |
| Number words | Fixed phrases and number words right before a unit ("thirty minutes", "half an hour", "1h30m", "an hour and a half"). Looser wording ("a short while") is not read. |

## The audit log under simultaneous writes (measured 2026-11-30)
Forge storage cannot do a conditional write on a plain key, so an append cannot be made atomic. An earlier version of this section claimed "the chain stays valid" under concurrent writes. **That claim was wrong**, and the measurement below is what replaced it.

What an append does now: it never writes over a position another writer has taken, it reads the hash to link to out of the previous *entry* rather than out of the index key, and it looks at its own position once more after publishing the index, because a writer that passed its occupancy check a moment earlier can still land on top of it. It throws rather than return an entry it could not store, so the Apply path never anchors a receipt for an entry no auditor can find.

`node scripts/stress-ledger.mjs 400 <seed>` runs two to five writers racing on each of 400 trials against a store that yields at random points. Both columns below are measured, over the same five seeds (7, 99, 4242, 31337, 2026); "before" is the 3.39.0 code run through the same harness.

| out of 400 trials | before (3.39.0) | now |
|---|---|---|
| entries no longer form a valid chain | **49–51%** | **0.5–1.0%** |
| an append reported success but its entry is not in the log | 42–46% | 5–7% |
| a receipt was handed back for an entry that was never stored | 42–46% | **0%**, by construction: it throws instead |
| the index was left behind the entries | 1.8–2.5% | 0% |

The first row is the one that mattered. Writing the index before confirming the entry left the losing writer holding a pointer to its own vanished entry, and its retry then linked the next entry to a hash that is not in storage: a break that never heals and reads, forever, as tampering. Half of all contended trials ended that way.

That store yields far more aggressively than a network call does, so these are a pessimistic upper bound rather than an expected rate; two people would have to act on the same site inside the same few milliseconds. The residual is real all the same: **a simultaneous write can still lose one event, and can still leave a chain that fails verification.** It is reported honestly when it happens — the panel says the chain is broken rather than showing a clean trail — and it is never silent. Closing it completely needs a conditional write, which means declared storage entities and a manifest change; that is not done.

What the log will **not** do, and what is tested for in `test/ledgerintegrity.test.ts`: report a verified log when the index key is missing and entries remain, accept an index rewound to hide the newest entries, hand back a receipt for an entry that is not stored, or export a bundle that quietly omits the entries storage could not produce. `scripts/verify-export.mjs` refuses an export listing no entries unless the log genuinely holds none.

## Wording the number and date rules do and do not read (2026-11-07)
Read: "2 hours", "120 mins", "2h", "7200 seconds", "two hrs", "half an hour", "1h30m", "an hour", "25 megabytes", and the verbs "expires", "times out", "timed out", "valid for", "lasts" and "lives for". A value that is the same in other words never fires.
Not read: vague amounts ("a couple of hours"), and a statement about a different thing even when the number is the same ("signed out after 45 minutes of inactivity" against a "session timeout"). The rules also need two shared subject words, so a page that names only "the token" does not match a ticket about the "auth token expiry". These are misses, not errors: the rules stay silent rather than guess, and no model is used to widen them because that would cost money per call and let a misread number become a "proven" finding.


## Governance and product scope

- **Policy and decision memory:** R2 spots a deprecated decision page; custom rules can match explicit phrases and declared facts can compare explicit values. Same Page does not store an authoritative, versioned policy such as “never deploy Fridays,” nor does it evaluate whether a team decision is being followed.
- **Owner availability:** a declared owner name is only a fact to compare. The app does not read calendars, leave status or on-call schedules.
- **Evidence pack:** only Jira administrators can export it. The app reruns the check as that administrator, so Confluence permissions constrain source lines. The JSON contains the current findings and matched audit events plus the full chain, capped at 2,000 entries; a missing or invalid chain stops export. The pack and chain are not signed or compliance-certified, the chain metadata can expose other issue keys and actor account IDs, and the file is not retained by the app. Inspect and redact before sharing. See [security.md](security.md).
- **Independent approval:** Apply requires the app's normal edit permission and a human click. It does not require a second person or prevent the person who initiated the action from applying it.
- **Policy history:** built-in severity changes are now appended to the tamper-evident chain with before/after values and actor. This is not a signed versioned policy snapshot and does not cover custom rules, declared facts or gate mode.
- **Personal-data erasure:** there is no weekly erasure job. Apply and handling entries store opaque account IDs, which may still be personal data, and user-entered reasons; entries have no automatic expiry. Rewriting an actor changes the rest of the hash chain, older exports and Jira receipt anchors. Forge key-value storage has no conditional multi-key transaction for a safe rewrite while appends continue. Sites with erasure or retention duties must assess this before installing; do not treat the ledger as GDPR-ready.
- **Marketplace:** the app is not listed or submitted to the Atlassian Marketplace. Installation currently depends on the demo/install path.
- **Rovo duplicates:** the five agents have appeared twice in the picker when Jira and Confluence are both installed. The likely per-installation cause is an inference; no app-side fix has been verified.


## JQL conflict index
The Jira entity-property index stores only two numeric counts: `decisionConflicts` for active built-in findings other than R2, and `policyConflicts` for active R2 deprecated-decision findings. It is refreshed when a work item's Same Page panel is opened. It is not a global scan, may be stale until the next panel check, and an indexing API failure is logged without changing the displayed check result. Custom rules and informational notes are not indexed. See [jql.md](jql.md).
