// Which side is probably stale? A plain statement of the dates we know, never a probability. The rules decide that a contradiction exists;
// this only helps a person choose which side to look at first. It makes no claim when the dates are close or missing.

const DAY = 86400_000;
export interface AgeInput { pageEditedAt?: string; itemChangedAt?: string; /** 'created' when the item has never changed status, so itemChangedAt is its creation time. */ itemBasis?: 'status' | 'created'; now?: number }

export function ageHint({ pageEditedAt, itemChangedAt, itemBasis, now = Date.now() }: AgeInput): string | null {
  const page = Date.parse(pageEditedAt ?? '');
  const item = Date.parse(itemChangedAt ?? '');
  if (!Number.isFinite(page)) return null;
  const pageDays = Math.floor((now - page) / DAY);
  const pageAge = pageDays <= 0 ? 'today' : pageDays === 1 ? 'yesterday' : `${pageDays} days ago`;
  if (!Number.isFinite(item)) return `The page was last edited ${pageAge}.`;
  const itemDays = Math.floor((now - item) / DAY);
  const itemAge = itemDays <= 0 ? 'today' : itemDays === 1 ? 'yesterday' : `${itemDays} days ago`;
  const gap = Math.floor((item - page) / DAY);
  // Never say "last changed" about an item that has never changed status: there, the date is when it was created.
  const dates = `The page was last edited ${pageAge}; the work item ${itemBasis === 'created' ? 'was created' : 'last changed'} ${itemAge}.`;
  if (gap >= 30) return `${dates} The page is ${gap} days older, so it is the more likely side to be out of date.`;
  if (gap <= -30) return `${dates} The work item is ${-gap} days older, so check whether the work item still reflects the latest decision.`;
  // Inside 30 days we will not name a stale side. Say so without pretending the two dates are close when they are weeks apart.
  if (Math.abs(gap) <= 2) return `${dates} Both changed around the same time, so this may be a real conflict between two sources: ask who owns each.`;
  const older = gap > 0 ? 'page' : 'work item';
  return `${dates} The ${older} is ${Math.abs(gap)} days older, which is not a wide enough gap to say which side is out of date: ask who owns each.`;
}
