# Film this: script, visuals, upload text (one file, 2026-11-29)

Target 2:40. Hard limit 5:00. No music. Only product names that appear on screen. Say only what you have seen work.
Record screen first, voice second (read the Voice lines below, one per row).

## Setup (10 minutes)
- Browser 1920x1080, zoom 110-125%, one tab, bookmarks and notifications off, email hidden. Close the Quickstart panel.
- Site: one-atlas-uyuy.atlassian.net (production). Do not type while a Jira page is focused (stray keys are Jira shortcuts).
- Gate item: SPGT-3 (Backlog, runbook linked). Use it ONCE. SPGT-4 is already staged as the spare for a second take.
- Read-only item: MOBL-58 (In Progress, panel shows 2 contradictions, Blocker "Page documents v1 but MOBL-58 targets v2"). MOBL-58 has NO gate; do not try to block it.
- Cards: ~/same-page-internal/submission/cards/title-card.png and end-card.png.

## Open these URLs before you record, in these tabs (checked live on 3.34.0, 2026-11-30)
- Panel and audit trail: https://one-atlas-uyuy.atlassian.net/browse/MOBL-58 — the Same Page panel is already pinned here, so it loads on its own. Give it about 16 seconds. No apps menu needed.
- Project overview, direct link, so you never hunt through "6 more tabs" on camera: https://one-atlas-uyuy.atlassian.net/jira/software/projects/SPD/apps/bfaa94fa-5d7a-44a3-b41f-1cd0aa6cc462/ee5492e9-0ce9-4ab4-a9b0-0bfaa6f8b2dd
- The gate item: https://one-atlas-uyuy.atlassian.net/browse/SPGT-3 — here the panel is NOT pinned. Open it from the apps button beside the plus, and wait.
- **Spare gate item, for a second take: https://one-atlas-uyuy.atlassian.net/browse/SPGT-4** — same summary, same runbook linked, Backlog, created 2026-11-30. A gate item is only good for one refusal on camera, so if the first take is spoiled, film the next one here instead of building a new item under time pressure. If you spoil both, clone SPGT-3 (More actions, Clone, tick Links), then remove the "clones" link the clone leaves behind.

## Take order (reads first, the one-way action last)
| # | On screen (visual) | Voice | Sec |
|---|---|---|---|
| 1 | title-card.png | "A runbook says version 1. The ticket says version 2. Someone follows the wrong one. Same Page checks before they do." | 10 |
| 2 | MOBL-58 open. Click the apps button next to the plus under the title, choose Same Page. Wait about 10 seconds. Cursor on the "Page says" and "Jira says" lines, then the evidence id. | "This is a Jira work item. Same Page found two contradictions between it and the linked Confluence page. The page's own line sits next to Jira's own field. Fixed rules decided this, no model, so it can be explained and repeated." | 25 |
| 3 | Click the contradiction row to show the evidence and the proposed one-line fix. Do NOT click apply yet. | "Each finding has evidence and a one-line fix. A person applies it. Nothing changes on its own." | 12 |
| 4 | On MOBL-58, click "Open Rovo Chat", then the agent switcher ("Change agent"), search "Same Page", pick the FIRST "Same Page on-call check". Click the starter prompt "Can I trust the runbook for this work item right now?" (do not type; the work item is already attached as context). The answer takes about 25 seconds. | "An on-call engineer can just ask. It names the contradiction and quotes both sides." | 20 |
| 5 | The overview URL above. 2 Blocked, 3 Warning, 1 Clean, 0 Not checked. Click "Blocked (2)". | "For a whole project, the worst items come first, each with what is wrong." | 15 |
| 6 | Rovo, first "Same Page release check" entry: "Is release Release 1.0 of project SPD ready to ship?" Show "Not ready". | "A release owner can ask about one release. It says what it could not check, instead of calling it clean." | 20 |
| 7 | Audit trail tab: "Chain intact", 5 sealed entries, "2 transitions refused", and the break glass rows. | "Every step is sealed in a hash chain, so the record is tamper-evident." | 10 |
| 8 | Terminal, large font: `cd ~/same-page-final && node scripts/demo-tamper.mjs` (10-15 s). | "Change one line of the log and verification fails." | 12 |
| 9 | THE MOMENT. SPGT-3 open. Open the Same Page panel (apps button, wait about 10 s) so the evidence id #20dfee64 is visible. Then change status Backlog to Done. Jira refuses. Hold 5 seconds on the message (rule, evidence id, versions). Then show the status is still Backlog. | "Now the gate. This item is going to Done. Same Page is a workflow validator, so Jira refuses the move and shows why: stale version, with the evidence id. The status did not change." | 25 |
| 10 | Panel again: same evidence id as in the refusal. Then (optional, only if you want to show it) the break-glass override with a reason. Skip if over time. | "The id in the refusal matches the id in the panel. It fails open: if Same Page cannot check, it lets work through. And an admin can override with a recorded reason." | 15 |
| 11 | Confluence page history (runbook): version list. | "The fix is a normal page version, so page history is the undo." | 8 |
| 12 | end-card.png | "Same Page. Detection has no model, so every block can be explained. No real team has used it yet." (use real counts if a pilot happened) | 10 |

Total about 2:40. If long, cut 8, then 7, then 11. Never cut 2 or 9.

## Do not film, and why
- **The Confluence byline on the demo runbook.** It correctly says "names no work item", because that page is reached from Jira by a link rather than by naming MOBL-58 in its text. It is right but it looks weak on camera. Never "fix" it by editing the page: the page's edit date is what the stale-version rule compares against, so one edit today stands the rule down and the gate refusal goes with it.
- **Anything in the SPGT project other than the one gate item you are filming.** SPGT-5 is a watch-only test item sitting in Done.

## Do not say
"first", "nobody else does this", any accuracy figure, any time saved, "zero prompt injection", "works with every MCP client", "the docs are correct", anything about the MCP third-party client (not done). Use full dates ("December 15, 2026").

## After recording
1. Export 1080p MP4, under 5 minutes.
2. YouTube upload, Visibility: Public (rules require public). Check in a private window that it plays.
3. Title: `Same Page: a pre-flight check for Jira and Confluence (Atlassian Codegeist 2026)`
4. Description:
   Same Page is a Forge app for Jira and Confluence. Fixed rules, no model, find provable contradictions between a work item and its linked Confluence pages, show the evidence, offer a one-line fix a person applies, and refuse a risky Jira transition through a workflow validator that fails open. Every step is sealed in a hash-chained audit log. Includes 5 Rovo agents and a Rovo MCP server.
   Code: https://github.com/Siddhartha20242/same-page
5. Paste the YouTube link over {{VIDEO_LINK}} in ~/same-page-internal/submission/devpost-text.md (lines 4 and 117) and on Devpost.

## Gallery screenshots (take 4-5 during the recording)
1. The refusal message in Jira (rule, evidence id).
2. The panel with Page says / Jira says.
3. SPD overview, Blocked first.
4. Rovo release answer "Not ready".
5. Audit trail, Chain intact.
