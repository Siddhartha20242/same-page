export interface ConflictIndex { decisionConflicts: number; policyConflicts: number }

/** Counts active built-in findings for Jira's searchable, text-free issue-property projection. */
export function conflictIndex(findings: { ruleId: string; severity: string }[]): ConflictIndex {
  let decisionConflicts = 0;
  let policyConflicts = 0;
  for (const finding of findings) {
    if (finding.severity === 'info') continue;
    if (finding.ruleId === 'R2_DEPRECATED_DECISION_ACTIVE_WORK') policyConflicts++;
    else if (/^R(?:1|3|4|5|6|7|8|9|10|11)_/.test(finding.ruleId)) decisionConflicts++;
  }
  return { decisionConflicts, policyConflicts };
}
