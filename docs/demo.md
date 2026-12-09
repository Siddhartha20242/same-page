# Same Page in 60 seconds

## Before the timer

1. Open the Same Page install link in the Devpost submission, install it for both Jira and Confluence, and accept the Atlassian consent screens. This is a live install path, not a Marketplace listing.
2. Open a Jira work item, choose **Same Page** from the apps menu, and sign in as a Jira administrator. Click **Create demo data**. The success message names the epic key; note it. Seed creation can take longer than a minute, so finish this setup before the timed run.
3. Keep the named epic open and the generated Confluence runbook ready in another tab. The seeded content is demo data, not a customer pilot.

## Timed demo

| Time | Click or show | Say |
|---|---|---|
| 0:00–0:08 | Open the epic named by the success message and select the Same Page panel from its apps menu. | “Same Page compares Jira facts with linked Confluence pages using fixed rules.” |
| 0:08–0:15 | Point to the three findings: old API version, deprecated decision, and token expiry mismatch. | “This seeded epic has three contradictions.” |
| 0:15–0:27 | Expand the runbook version finding. Point to the page line beside Jira's target version and show the proposed one-line edit. | “You can see the source line and Jira value together. The rule can verify this one-line version edit.” |
| 0:27–0:38 | Tick the Apply attestation checkbox and click **Apply**. Switch to the generated runbook's Confluence tab and open page history; confirm the new edit is version 2. | “A person reviews and confirms the exact change. The page history now shows version 2, and Apply records the attestation in the audit chain.” |
| 0:38–0:47 | Show the token-expiry finding and its missing Apply option. | “Same Page cannot decide which expiry value is right, so it does not offer an automatic edit.” |
| 0:47–0:55 | Open **Audit trail**. If signed in as a Jira administrator, show **Export evidence pack**. | “An administrator can export the current evidence and related audit history for review.” |
| 0:55–1:00 | Close on the result. | “This is generated demo data. We have no real-team accuracy measurement yet.” |

**Optional if there is another minute:** open the separate company-managed gate demo on **SPGT-4** and try the guarded transition to Done. That work item is separate from the seeded epic. Or open a Same Page Rovo agent; on a two-product install, each agent currently appears twice in the picker, and either listing produced the same answer in the observed checks. The reason for the duplicate listing is unconfirmed.

**Recovery:** if seeding fails, or the named epic is missing, use the [captured visual walkthrough](demo-visuals.html). Do not claim the optional transition was blocked unless you observe the refusal on the live site.
