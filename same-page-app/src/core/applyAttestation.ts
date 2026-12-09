export const APPLY_ATTESTATION_TEXT = "I reviewed the page's line against Jira's value and confirm this minimal edit";

export const isValidApplyAttestation = (value: unknown): value is typeof APPLY_ATTESTATION_TEXT => value === APPLY_ATTESTATION_TEXT;

export interface ApplyAudit {
  approvedBy: string;
  editedBy: string;
  approvedAt: string;
  findingId: string;
  attestation: string;
  selfApplied: boolean | null;
}

/** null means Jira could not return assignee/reporter fields, so self-application could not be checked. */
export function isSelfApplied(actorId: string | undefined, assigneeId: string | null, reporterId: string | null): boolean {
  return Boolean(actorId && (actorId === assigneeId || actorId === reporterId));
}
