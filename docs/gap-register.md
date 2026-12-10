# Gap register

This register separates current product behavior from evidence that needs an outside user, account, or release action. “Documented” does not mean the limitation is solved.

## Evidence and reach

| # | Gap | Current status | What would close it |
|---:|---|---|---|
| 1–2 | No real-team pilot or real-world precision / recall | Open. Accuracy cases are author-written. The public Apache probe had zero true findings and cannot measure recall. | Run the pilot in [pilot-kit.md](pilot-kit.md); report sample size, reviewed findings, false alarms and missed cases. |
| 3 | Narrow hard-fact detection | By design and still a limit. Rules compare explicit versions, statuses, dates, durations, limits and similar facts. They do not review steps, process, intent or policy quality. | Expand only against real pilot misses, with labeled cases and a review gate. |
| 4 | R8–R10 have no team-document validation | Open. The 42 wording cases were authored by the project team; four known misses require looser semantic matching. | Include time, limit and date cases in the pilot; publish misses as well as false alarms. |
| 5 | Third-party MCP flow unverified | Open. Endpoint and OAuth metadata are live; no signed-in call from a third-party client is recorded. | An administrator enables external access, a client completes OAuth, and all nine tools are exercised with recorded results. |
| 7 | Blocking gate excludes team-managed projects | Platform limitation. Jira workflow validators are available only on company-managed projects. Team-managed projects retain panel, overview and notice paths. | A post-transition automation could notify or revert, but cannot provide the same pre-transition block. It is not implemented. |
| 8 | R1 requires a recognizable target version | Open limitation. Without a target, R1 is skipped. Free-form names and three-part versions such as `v1.2.3` are not matched. | Add a separately typed version source and labeled cases before widening the parser. |
| 9 | Site-wide fact search is bounded | Open limitation. Up to 8 pages per fact and 5 facts per run; a work-item check reads at most 5 linked pages. “Clean” applies only to the pages actually checked. | Broader pagination and coverage reporting need budget and rate-limit design. |
| 10 | No environment-name mismatch rule | Addressed in this branch by R11. It warns only when explicit known environment names appear in matching subject lines; ambiguous, historical and example lines are skipped. This is not pilot-validated and cannot infer the intended environment. | Validate against labeled team documents and report false alarms and misses. |
| 11 | Optional AI fix is off and capped | Current behavior. AI rewording is disabled by default and capped at 40 calls per installation per day; detection never calls a model. | No change required for the default product. |
| 12 | Rovo agents appear twice in the picker | Observed on the two-product install; likely one listing per product installation. That cause is an inference. | Recheck with Atlassian or a single-product installation; no app-side fix is verified. |

## Governance and adoption

| # | Gap | Current status | What would close it |
|---:|---|---|---|
| 6 | Audit log is tamper-evident, not tamper-proof | Open platform limit. It is not signed. Forge key-value storage has no conditional write; the stress harness still sees rare lost events and broken chains, which verification reports. | A stronger store / external signed anchor and transactional writes. Until then, do not present it as immutable evidence. |
| 13 | No general policy or decision memory | Open. R2 detects deprecated decision pages; team rules and declared facts can check explicit phrases or values. The app does not represent a durable policy such as “never deploy Fridays” as an authoritative, versioned decision. | Build a policy source, owner, scope and effective-date model, with change review and labeled comparisons. |
| 14 | No person-availability awareness | Open. The app does not read calendars, leave status or on-call ownership. A declared owner fact is not an availability check. | Add a permissioned availability source and define freshness, privacy and fallback behavior. |
| 15 | No narrative evidence pack | Partially addressed in this branch: Jira administrators can generate a per-work-item JSON evidence pack with current findings, viewer-readable lines, matching handling events and the full audit chain, verified offline. It is on-demand and not stored by the app. It is not signed or compliance-ready; the full chain metadata includes other issue keys and opaque account IDs, so review and redact before sharing. | Add access-controlled, signed export and retention controls if a compliance case-file format is required. |
| 16 | No separation of duties or independent attestation | Open. Same Page does not require a second person to approve an Apply; the operator can also approve it. | Add an independent review state and enforce distinct actor identities before page write. |
| 17 | No signed policy-version history | Partially addressed: built-in severity changes now append rule, before/after values and actor to the existing tamper-evident chain. This is not a signed versioned policy snapshot; custom rules, facts and gate mode are not covered, and storage has known concurrency limits. | Version the complete policy, sign or externally anchor it, and cover every policy surface. |
| 18 | No scheduled personal-data erasure path | Partially addressed by the weekly pseudonymization job. It rewrites inactive or missing Jira account IDs and known display names in the audit chain, verifies the replacement, switches generations, removes the old keys, and refreshes current Apply receipts. This is not irreversible erasure; free text without those exact identifiers, prior exports, page versions and comments remain. | Test the migration on a disposable Forge site, then assess retention and erasure obligations. Do not treat the current ledger as GDPR-ready. |
| 19 | No Marketplace listing | Open. The project is not submitted; try-it relies on an install/demo link. | Complete Marketplace packaging, support and company details, legal pages, review and submission. |
| 20 | Is the live-results page a real bug log? | Yes, it is a chronological record of observed live behavior, bugs, fixes and unverified items, including explicit “not checked” notes. It is a project-maintained log, not an independent audit or customer validation. | Use the [live-results index](live-results.md#how-to-read-this-log) and inspect the dated evidence. |
| 21 | Judge-facing collateral was hard to find | Addressed in this branch: [judge brief](judge-brief.md), submission copy, docs-index links and the three-minute visual walkthrough. | Keep the short entry point current when claims, deployment state or limits change. |

## Do not claim yet

- Real-team accuracy, recall, time saved, or incident prevention.
- A successful third-party MCP session.
- Immutable / signed audit evidence, GDPR erasure support, independent approval, policy history, or Marketplace availability.
- Complete coverage when the app reports no findings; always state what pages and values were checked.
