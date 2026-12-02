import { readFileSync } from "node:fs";

type Election = `GE${number}`;
type Source = readonly [label: string, url: string];
type TableFormat = 'per-pledge-source' | 'shared-source';

const electionSources = [
  { election: 'GE15', year: 2022, file: 'ge15-pakatan-harapan.md', format: 'per-pledge-source' },
  { election: 'GE14', year: 2018, file: 'ge14-first-100-days.md', format: 'shared-source' },
] satisfies { election: Election; year: number; file: string; format: TableFormat }[];

const statuses = [
  'Met', 'Partly met', 'In progress', 'Not met', 'Not met by the deadline',
  'Insufficient evidence', 'Awaiting review',
] as const;
export type PledgeStatus = typeof statuses[number];

function isPledgeStatus(value: string): value is PledgeStatus {
  return statuses.some(status => status === value);
}

export interface Pledge {
  id: string;
  title: string;
  election: Election;
  year: number;
  status: PledgeStatus;
  source: Source;
  detail: string;
}

const link = /\[([^\]]+)\]\(([^)]+)\)/;

function slug(title: string): string {
  return title.toLowerCase().replace(/[^\w -]/g, '').replaceAll(' ', '-');
}

export function parsePledges(content: string, election: Election, year: number, format: TableFormat = 'per-pledge-source'): Pledge[] {
  const [intro, ...sections] = content.split(/^## /m);
  const details = new Map(sections.map(section => {
    const headingEnd = section.indexOf('\n');
    return [slug(section.slice(0, headingEnd)), section.slice(headingEnd).trim()];
  }));
  const sharedSource = intro.split(/^\| /m, 1)[0].match(link);
  const idPattern = new RegExp(`^${election.toLowerCase()}-[a-z0-9]+(?:-[a-z0-9]+)*$`);

  const records = intro.split('\n')
    .filter(line => /^\| (?!Pledge ID |---)/.test(line))
    .map((line): Pledge => {
      const cells = line.trim().slice(1, -1).split('|').map(cell => cell.trim());
      if (cells.length !== 4 || cells.some(cell => !cell)) {
        throw new Error(`Invalid pledge table row in ${election}: ${line}`);
      }
      const [id, left, middle, status] = cells;
      if (!idPattern.test(id)) {
        throw new Error(`Invalid pledge ID for ${election}: ${id}`);
      }
      const title = format === 'shared-source' ? middle : left;
      const source = format === 'shared-source' ? sharedSource : middle.match(link);
      const rating = status.match(link);
      const detail = rating ? details.get(rating[2].slice(1)) : '';
      const ratingLabel = rating?.[1] ?? status;
      if (!source?.[2].startsWith('https://') || detail === undefined || !isPledgeStatus(ratingLabel)) {
        throw new Error(`Invalid pledge source, rating or evidence link: ${election} / ${title}`);
      }
      return {
        id,
        title,
        election,
        year,
        status: ratingLabel,
        source: [source[1], source[2]],
        detail,
      };
    });
  if (records.length === 0) throw new Error(`No pledge records found for ${election}.`);
  return records;
}

export const pledges = electionSources.flatMap(({ file, election, year, format }) =>
  parsePledges(readFileSync(file, 'utf8'), election, year, format),
);
if (new Set(pledges.map(pledge => pledge.id)).size !== pledges.length) {
  throw new Error('Pledge IDs must be unique.');
}
