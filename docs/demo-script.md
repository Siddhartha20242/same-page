# Same Page: three-minute live demo

A presenter runbook for the seeded production demo site. The Jira and Confluence content is generated demo data, not a customer team's documents. Do not imply that an incident was prevented or that real-world accuracy has been measured.

## Before you present

- Sign in to the production demo site in Jira, Confluence, and Rovo. Use a company-managed Jira project for the workflow validator; team-managed projects cannot attach it.
- Open **MOBL-58** and confirm the Same Page panel shows the stale-version finding (runbook says `POST /api/v1/charge`; Jira targets `v2`) and the deprecated-decision finding. Open **SPGT-4** in the company-managed gate project and confirm it is still in Backlog with the blocker present. The gate demo is separate from MOBL-58.
- Open the panel through the work item's **apps** menu (puzzle icon under the title) if it is not already visible. The first load can take about 10 seconds.
- Keep the Confluence runbook open in another tab. Have the Rovo agent **Same Page on-call check** ready, using the starter question shown below.
- Set browser zoom and window size before presenting. Close unrelated tabs and notifications. Do not edit the only staged runbook before the finding and gate scenes.
- If the live site is unavailable, use the self-contained [visual walkthrough](demo-visuals.html) and say that the images show captured product UI. The screenshots are from seeded demo data.

## Spoken script and exact actions

| Time | Presenter action | Say |
|---|---|---|
| 0:00–0:20 | Show a short title card or Jira issue. Put the two facts side by side: **Runbook: `POST /api/v1/charge`** and **MOBL-58: targets `v2`**. | “At 2 a.m., an on-call engineer follows a runbook. The ticket has moved to API v2, but the linked page still says v1. The two facts live in different places, and nobody compared them.” |
| 0:20–0:50 | Open the Same Page panel on **MOBL-58**. Point to the Page says / Jira says evidence on the stale-version card. Briefly show the deprecated decision as a separate finding. | “Same Page checks the Jira work item against its linked Confluence pages. Here it shows the page's exact line beside the ticket's target. It also finds a deprecated decision page while the work item is still in progress.” |
| 0:50–1:05 | Open **What was checked**. Point out the page count, rules run, and the target version. | “These findings come from fixed rules. No model decides whether these facts conflict, so the result can be repeated and explained. A clean result only means these rules found no contradiction in the pages they checked.” |
| 1:05–1:30 | On **SPGT-4**, attempt the guarded transition to **Done**. Show Jira's refusal, including the rule and evidence identifier. Do not use MOBL-58 for this step. | “The check can run before a Jira transition. With this blocker still open, the move to Done is refused and the message names the rule and evidence. An administrator can use break glass for one work item with a written reason; that is recorded.” |
| 1:30–1:55 | Return to **MOBL-58**. On the verified edit card, show the Now / After Apply line. Click **Apply** only if the staged runbook is safe to change and you have confirmed the before state. Then show the updated Confluence page or its history. | “For this finding, Same Page can prove a narrow edit: it changes only the version token on this line. Nothing is written until a person chooses Apply. The rule checks the proposed result again; the person remains responsible for the change.” |
| 1:55–2:20 | Open the **Audit trail** tab. Point to **Chain intact**, then choose **Build evidence packet** and review the visible coverage and quoted lines. Do not copy or share sensitive text without redacting it. | “The hash chain makes edits to recorded history detectable, but it is not tamper-proof or signed. For this work item, the app can also build a fresh Markdown evidence packet from the lines this viewer can see. It is not signed evidence; review and redact it before sharing.” |
| 2:20–2:40 | In Rovo, select **Same Page on-call check** and ask: **Can I trust the runbook for this work item right now?** Show the answer and its quoted evidence. | “An agent can ask the same question before acting. It receives the findings and evidence, but it cannot apply the fix. The same checks are available through the Rovo tools.” |
| 2:40–3:00 | End on the closing visual. If time permits, show the What-if prompt; otherwise keep it for questions. | “This is running on a real Atlassian demo site with seeded content. No real team has used it yet, so accuracy on real documents is still unmeasured. A pilot would label findings as real or false alarms. The goal is to catch document drift before someone relies on it.” |

**Optional what-if prompt:** “What would break in the docs if this moved to v3?” The live Rovo path is available on the verified production site, but its answer should be presented as a rule-based preview, not a prediction that every relevant page was checked.

## Optional offline proof points

These are useful in Q&A or a longer review, not in the timed three-minute path. Run them from the repository root. Each one uses generated examples and changes no Jira or Confluence data.

```sh
node scripts/demo-silent.mjs
node scripts/demo-tamper.mjs
node scripts/demo-whatif.mjs
```

- `demo-silent.mjs` shows one contradiction flagged and seven examples left alone (history, examples, defaults, ranges, another environment, a different subject, and an equivalent value in different units). It demonstrates cautious rule behavior on authored examples, not measured recall.
- `demo-tamper.mjs` verifies a generated audit export, changes a field and shows verification fail, then removes the index and shows the missing history is detected.
- `demo-whatif.mjs` compares the same generated pages against a hypothetical target version. It writes nothing.

## Recovery cues

- **The finding is missing:** do not edit the page. Use the visual walkthrough or move to the prepared screenshot; the original runbook edit date is part of the staged scenario.
- **The gate allows the transition:** stop there and use the refusal visual. Confirm you are using the company-managed project and the preconfigured **Same Page contradiction check** validator; do not claim that a successful transition was blocked.
- **The Apply button is unavailable or the page has changed:** do not improvise an edit. Explain that Apply appears only when the edit is mechanically verified, then use the captured before/after visual.
- **Rovo is unavailable:** show the captured agent answer and say the Rovo path was verified on the production demo site. Do not claim a third-party MCP client call; that has not been recorded.
- **Time is short:** prioritize the mismatch, evidence card, transition refusal, and honest close. Skip the optional what-if and all terminal commands.
