import type { PanelFinding } from './reviewTask.ts';
import type { PanelModel } from './panelModel.ts';

const clean = (value: unknown, max = 1000) => String(value ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').slice(0, max);
const quote = (value: unknown) => clean(value, 2000).replace(/\r\n?/g, '\n').split('\n').map((line) => `> ${line}`).join('\n');

/** A shareable, human-readable snapshot of what the current viewer's check found.
 * It contains only the evidence already shown in the panel, never full page bodies or actor identifiers. */
export function buildEvidencePack(model: PanelModel, createdAt = new Date().toISOString()): string {
  const issueKey = clean(model.issueKey, 40) || 'unknown';
  const lines = [
    '# Same Page evidence packet',
    '',
    `- Work item: ${issueKey}`,
    `- Created: ${clean(createdAt, 40)}`,
    `- Check status: ${model.status}`,
    '- Detection: fixed rules; this packet is a snapshot, not a guarantee that the documentation is correct.',
  ];

  if (model.status === 'unchecked') {
    lines.push('', '## Coverage', '', `Not checked: ${clean(model.reason, 500) || 'reason unavailable'}`);
    return `${lines.join('\n')}\n`;
  }
  if (model.status === 'error') {
    lines.push('', '## Coverage', '', `Check failed: ${clean(model.message, 500) || 'reason unavailable'}`);
    return `${lines.join('\n')}\n`;
  }

  lines.push('', '## Coverage', '', `- Pages read: ${model.pagesChecked}`);
  if (model.pageTitles?.length) lines.push(`- Pages: ${model.pageTitles.map((x) => clean(x, 200)).join('; ')}`);
  if (model.readFromTicket?.length) lines.push(`- Values read from Jira: ${model.readFromTicket.map((x) => clean(x, 200)).join('; ')}`);
  if (model.skippedRules?.length) lines.push(`- Rules skipped: ${model.skippedRules.map((x) => clean(x, 80)).join(', ')}`);
  if (model.status === 'findings') lines.push(`- Verdict: ${model.verdict}`);
  if (model.hidden) lines.push(`- Findings hidden by dismissal or snooze: ${model.hidden}`);

  const findings = model.status === 'findings' ? model.findings : [];
  const notes = model.status === 'findings' || model.status === 'notes' ? model.notes : [];
  const render = (title: string, items: PanelFinding[]) => {
    if (!items.length) return;
    lines.push('', `## ${title}`, '');
    for (const f of items) {
      lines.push(`### ${clean(f.ruleId, 80)} — ${clean(f.severity, 20)}`, '', `- Evidence ID: ${clean(f.id, 100)}`, `- Finding: ${clean(f.summary)}`, `- Why: ${clean(f.why)}`);
      if (f.pageTitle) lines.push(`- Page: ${clean(f.pageTitle, 200)}`);
      if (f.evidence.docLine) lines.push('', `Page says:`, quote(f.evidence.docLine));
      if (f.evidence.ticket) lines.push('', `${clean(f.evidence.sourceLabel || 'Jira says', 60)}:`, quote(f.evidence.ticket));
      if (f.evidence.docModifiedAt) lines.push('', `- Page last edited: ${clean(f.evidence.docModifiedAt, 80)}`);
      if (f.suggestion?.after) lines.push('', 'Suggested edit (not applied):', quote(`${f.suggestion.before ?? ''} → ${f.suggestion.after}`));
      lines.push('');
    }
  };
  render('Findings', findings);
  render('Notes', notes);
  if (model.status === 'clean') lines.push('', '## Result', '', 'No contradiction was found by the rules in the pages checked. This is not a statement that every page is correct.');
  lines.push('', '## Handling note', '', 'This packet contains quoted page and ticket text visible to the person who ran the check. Review and redact it before sharing. It is not signed, and it does not replace the tamper-evident audit export.');
  return `${lines.join('\n').replace(/\n{3,}/g, '\n\n')}\n`;
}
