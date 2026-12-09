# Filter conflicts with JQL

Same Page writes a text-free numeric projection to the Jira issue property `same-page.conflictCounts` when its panel checks a work item. Jira indexes its two fields as JQL aliases:

```jql
decisionConflicts > 0
```

Find work items with deprecated-decision conflicts (R2) only:

```jql
policyConflicts > 0
```

`decisionConflicts` counts active built-in findings from rules other than R2. `policyConflicts` counts active R2 findings. Custom rules and informational notes are excluded.

The counts come from the pages the panel viewer could read during that check. They refresh when the panel runs; they are not a site-wide scan and may be stale until the next panel check after a ticket or page changes. A failed property write does not alter the panel result.
