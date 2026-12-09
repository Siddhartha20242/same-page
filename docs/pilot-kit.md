# Pilot kit: getting real numbers instead of claims

There is no real-world usage data for Same Page yet. This kit is how to get some in 1 to 2 weeks with 1 to 3 teams. Do not report
results you did not collect, and do not call the demo data a pilot.

## What a team needs
- Jira Cloud + Confluence Cloud, and a project where epics or work items carry an API version (in the summary, a component, or set from
  the panel: "Save target version").
- Someone who can install a Forge app (Jira and Confluence admin) and accept the consent screens.
- For the gate only: a company-managed project and a Jira admin (see gate-setup.md). The panel alone needs neither.

## Setup (about 20 minutes)
1. Install from the installation link (or `forge install` for each product).
2. On three real work items that already have linked runbooks or decision pages, open **Same Page** (the puzzle icon under the work
   item title) and click Save target version if it asks.
3. Optional: attach the gate to the Done transition of one project.

## What is counted automatically
Open any work item, **Same Page** > **Audit trail**. The panel shows, for that site:
`finding(s) shown · fix(es) applied · dismissed · snoozed · review task(s) · transition(s) blocked`.
These are plain counters in the app's own storage. They hold no page text, titles or names. Applied fixes are also sealed in the audit
chain, which you can re-verify with `node scripts/verify-receipt.mjs`.

## What to record
Each finding in the panel has **Yes, it is real** and **No, false alarm** buttons. For each finding, record these fields in a pilot log (the app stores only the review mark and counts):

| Field | Allowed value / format |
|---|---|
| Team label | Stable pseudonym such as Team A; do not record a person's name |
| Review date | ISO date (`YYYY-MM-DD`) |
| Finding reference | Finding ID or a locally assigned study ID; keep Jira key out of any shared report |
| Rule | Rule ID (R1–R11 or custom rule label) |
| Reviewer verdict | Real / false alarm / undecided; undecided means not yet reviewed and is not part of the precision denominator |
| Missed contradiction | Yes / no; reviewed only when checking a sampled page/task that Same Page did not flag |
| Page would mislead someone | Short explanation, with no sensitive text unless the team permits it |
| Resolution | Apply / fixed by hand / review task / dismissed / left open |
| Gate outcome | Blocked / would block in watch mode / did not block / not used |
| Manual review time | Minutes, measured by the reviewer; leave blank if not measured |
| Notes | Optional, redacted; no names or copied page bodies |

Do not treat a hidden or unreviewed finding as false. For a missed-contradiction count, reviewers must also sample work items/pages where Same Page reported no finding and label whether a contradiction was present. The app does not infer false negatives from its finding review buttons.

## Questions to ask per finding (the counters cannot)
Record the rest per finding, in a spreadsheet, with the person's own words:
| Question | Why |
|---|---|
| Was this a real contradiction, or a false alarm? (yes / no / unsure) | the only honest precision number |
| If real: would the page have misled someone? How? | impact |
| Did you apply the fix, fix it by hand, or ignore it? | adoption |
| Did the gate stop anything you were glad it stopped? Anything it should not have? | the gate's value and its false positives |
| How long did this take to check by hand before? | time saved, in the user's estimate |

## The pilot report
As a Jira administrator, open the Same Page panel, then Rules and settings > Gate and pilot > Show the pilot report. It prints the counts, the real and false-alarm marks per rule and the caveats, with no page text or names. Paste it into your reply; that is all we need.

## Sample-size rule and formulas
- Report precision separately for each rule. `n = real + false alarm`; `precision = real / (real + false alarm)`. Undecided findings are excluded from both numerator and denominator and reported separately. If `n < 10`, label it **sample under 10 — not a measurement**. At `n >= 10`, call it a descriptive pilot estimate only, not a general accuracy claim.
- Recall needs a reviewed set that includes findings Same Page missed: `recall = true positives / (true positives + false negatives)`. Do not publish recall from the finding buttons alone; they only label findings the app produced. If the pilot did not sample unflagged work, say **recall unavailable**.

## How to report it
- Report per-rule real / false alarm / undecided counts, precision and its sample size. State the number of teams and calendar days. If it is one team for one week, say that.
- Report false positives and misses plainly, and which rule they came from.
- Quote people only with their permission. Do not combine fixture scores with pilot results.
- Keep this separate from the seeded demo data, which is created by the app and proves nothing about real usage.

## Sample size to aim for
Aim for at least 10 marked findings per rule before showing a numeric per-rule precision; below 10, the report warns that it is not a measurement. This is a minimum reporting threshold, not a claim of statistical confidence. A pilot with too few findings for a rule should show its counts and keep precision marked as preliminary.
