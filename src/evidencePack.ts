import { createHash } from 'node:crypto';
import { canonicalize } from './ledger.ts';
import type { PanelFinding } from './reviewTask.ts';
import type { PanelModel } from './panelModel.ts';
import type { AuditExport } from './ledgerExport.ts';

export interface EvidencePackEvent { seq: number; at: string; event: string; entryHash: string; actorAccountId?: string }
export interface EvidencePackFinding {
  evidenceId: string;
  ruleId: string;
  severity: string;
  pageTitle: string | null;
  pageLine: string | null;
  pageLineNumber: number | null;
  jiraValue: string | null;
  pageTimestamp: string | null;
  jiraTimestamp: string | null;
  handlingHistory: EvidencePackEvent[];
}
export interface SamePageEvidencePack {
  samePageEvidencePack: 1;
  packHash: string;
  createdAt: string;
  issueKey: string;
  checkStatus: string;
  pagesChecked: number | null;
  pagesRead: string[];
  valuesReadFromJira: string[];
  skippedRules: string[];
  findings: EvidencePackFinding[];
  auditExport: AuditExport;
  footer: { chainHead: string; verify: string; historyNote: string };
}

const clean = (v: unknown, max = 2000) => String(v ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').slice(0, max);
const eventName = (ruleId: string) => ruleId.slice(ruleId.lastIndexOf(':') + 1);

/** Admin export joins fresh viewer-visible findings to exact finding IDs in the audit chain. */
export function buildEvidencePack(model: PanelModel, auditExport: AuditExport, createdAt = new Date().toISOString()): SamePageEvidencePack {
  const issueKey = clean(model.issueKey, 40) || 'unknown';
  const modelFindings: PanelFinding[] = model.status === 'findings' || model.status === 'notes'
    ? [...model.findings, ...model.notes]
    : [];
  const findings = modelFindings.map((f) => {
    const related = auditExport.entries.filter((entry) => entry.issueKey === issueKey &&
      (entry.approval?.findingId === f.id || entry.handling?.findingId === f.id));
    return {
      evidenceId: clean(f.id, 100),
      ruleId: clean(f.ruleId, 100),
      severity: clean(f.severity, 20),
      pageTitle: f.pageTitle ? clean(f.pageTitle, 300) : null,
      pageLine: f.evidence.docLine ? clean(f.evidence.docLine, 2000) : null,
      pageLineNumber: Number.isInteger(f.evidence.docLineNumber) ? f.evidence.docLineNumber! : null,
      jiraValue: f.evidence.ticket ? clean(f.evidence.ticket, 500) : null,
      pageTimestamp: f.evidence.docModifiedAt ? clean(f.evidence.docModifiedAt, 80) : null,
      jiraTimestamp: f.evidence.ticketChangedAt ? clean(f.evidence.ticketChangedAt, 80) : null,
      handlingHistory: related.map((entry) => ({
        seq: entry.seq, at: entry.at, event: eventName(entry.ruleId), entryHash: entry.entryHash,
        ...((entry.approval?.approvedBy ?? entry.handling?.actorAccountId) ? { actorAccountId: entry.approval?.approvedBy ?? entry.handling?.actorAccountId } : {}),
      })),
    };
  });
  const status = model.status;
  const pack = {
    samePageEvidencePack: 1 as const,
    createdAt: clean(createdAt, 80),
    issueKey,
    checkStatus: status,
    pagesChecked: status === 'findings' || status === 'notes' || status === 'clean' ? model.pagesChecked : null,
    pagesRead: status === 'findings' || status === 'notes' || status === 'clean' ? (model.pageTitles ?? []).map((x) => clean(x, 300)) : [],
    valuesReadFromJira: status === 'findings' || status === 'notes' || status === 'clean' ? (model.readFromTicket ?? []).map((x) => clean(x, 500)) : [],
    skippedRules: status === 'findings' || status === 'notes' || status === 'clean' ? (model.skippedRules ?? []).map((x) => clean(x, 80)) : [],
    findings,
    auditExport,
    footer: {
      chainHead: auditExport.head,
      verify: 'Save this JSON as evidence-pack.json, then run: node scripts/verify-export.mjs evidence-pack.json',
      historyNote: 'Finding-specific handling history is exact for events recorded with finding IDs; older legacy events may not be attributable to one finding.',
    },
  };
  return { ...pack, packHash: createHash('sha256').update(canonicalize(pack)).digest('hex') };
}
