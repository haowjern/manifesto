import { pledgeStatuses } from './pledge-status';

const months = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

// Sort partial dates by the start of the stated period without changing their labels.
export function timelineSortDate(label?: string): number {
  const iso = label?.match(/^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/);
  if (iso) return Number(iso[1]) * 10000 + Number(iso[2] ?? 1) * 100 + Number(iso[3] ?? 1);

  const named = label?.match(/^(?:(\d{1,2}) )?([a-z]+)(?: (\d{1,2}),?)? (\d{4})$/i);
  if (!named) return 0;
  const name = named[2].toLowerCase();
  const month = months.findIndex(value => value.toLowerCase() === name || value.slice(0, 3).toLowerCase() === name);
  if (month < 0) return 0;
  return Number(named[4]) * 10000 + (month + 1) * 100 + Number(named[1] ?? named[3] ?? 1);
}

export function parseTimelineEntry(line: string) {
  const entry = line.slice(2);
  const dated = entry.match(/^\*\*([^*]+):\*\*\s*(.*)$/);
  const body = dated?.[2] ?? entry;
  const cited = body.match(/^(.*?)\s+(\[[^\]]+\]\(https:\/\/[^)]+\)(?:\s*·\s*\[[^\]]+\]\(https:\/\/[^)]+\))*)$/);
  return {
    date: dated?.[1],
    summary: cited?.[1] ?? body,
    citations: cited?.[2],
  };
}

export function readTimelineMilestone(summary: string) {
  const label = summary.match(/^\*\*([^*]+)\.\*\*(?:\s+|$)/);
  const status = pledgeStatuses.find(status => status === label?.[1]);
  return { status, summary: status && label ? summary.slice(label[0].length) : summary };
}
