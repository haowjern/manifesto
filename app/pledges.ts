import { readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { parse } from 'yaml';
import { z } from 'zod';
import { defaultLocale } from './i18n/messages';

const text = z.string().trim().min(1);
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const languageTag = z.string().regex(/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/);
const electionCode = z.custom<`GE${number}`>(
  value => typeof value === 'string' && /^GE[1-9]\d*$/.test(value),
  'Expected an election code such as GE15.',
);

const catalogueSchema = z.strictObject({
  elections: z.record(electionCode, z.strictObject({
    year: z.number().int().min(1959),
    archived: z.boolean().default(false),
  })),
  pledgeMakers: z.record(slug, z.strictObject({
    name: text,
    kind: z.enum(['coalition', 'party', 'candidate']),
  })),
  topics: z.record(slug, text),
});

const outcomes = z.enum([
  'Met', 'Partly met', 'In progress', 'Not met', 'Not met by the deadline', 'Insufficient evidence',
]);
export type PledgeStatus = z.infer<typeof outcomes> | 'Awaiting review';

const sourceSchema = z.strictObject({
  document: text,
  reference: text,
  label: text,
  url: z.url({ protocol: /^https$/ }),
  language: languageTag,
});

const recordSchema = z.strictObject({
  id: slug,
  election: electionCode,
  pledgedBy: slug,
  title: text,
  language: languageTag.default(defaultLocale),
  topic: slug,
  sources: z.array(sourceSchema).min(1),
  deadline: text.optional(),
  responsible: text.optional(),
  deliveryTest: text.optional(),
  assessment: z.strictObject({
    status: outcomes,
    asOf: z.iso.date().optional(),
    atDeadline: z.literal(true).optional(),
    rationale: text,
  }).refine(value => value.asOf || value.atDeadline, 'An assessment needs a date or a deadline reference.').optional(),
}).superRefine((value, context) => {
  if (!value.id.startsWith(value.election.toLowerCase() + '-')) {
    context.addIssue({ code: 'custom', path: ['id'], message: 'Pledge ID must start with its election code.' });
  }
  if (value.assessment?.atDeadline && !value.deadline) {
    context.addIssue({ code: 'custom', path: ['deadline'], message: 'An assessment at the deadline needs a pledge deadline.' });
  }
  if (value.assessment && !value.deliveryTest) {
    context.addIssue({ code: 'custom', path: ['deliveryTest'], message: 'An assessed pledge needs a delivery test.' });
  }
});

type Catalogue = z.infer<typeof catalogueSchema>;
type RecordMetadata = z.infer<typeof recordSchema>;
export type Pledge = RecordMetadata & {
  year: number;
  pledgeMaker: Catalogue['pledgeMakers'][string];
  topicName: string;
  status: PledgeStatus;
  detail: string;
};

function readYaml(content: string): unknown {
  return parse(content, { maxAliasCount: 0 });
}

const catalogue = catalogueSchema.parse(readYaml(readFileSync('content/catalogue.yml', 'utf8')));

export function parsePledge(content: string, filename: string): Pledge {
  try {
    const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)([\s\S]*)$/);
    if (!match) throw new Error('Expected YAML front matter.');
    const entry = recordSchema.parse(readYaml(match[1]));
    if (basename(filename) !== `${entry.id}.md`) throw new Error('The filename must match the permanent pledge ID.');
    if (!Object.hasOwn(catalogue.elections, entry.election)) throw new Error(`Unknown election: ${entry.election}`);
    if (!Object.hasOwn(catalogue.pledgeMakers, entry.pledgedBy)) throw new Error(`Unknown pledge maker: ${entry.pledgedBy}`);
    if (!Object.hasOwn(catalogue.topics, entry.topic)) throw new Error(`Unknown topic: ${entry.topic}`);

    return {
      ...entry,
      year: catalogue.elections[entry.election].year,
      pledgeMaker: catalogue.pledgeMakers[entry.pledgedBy],
      topicName: catalogue.topics[entry.topic],
      status: entry.assessment?.status ?? 'Awaiting review',
      detail: match[2].trim(),
    };
  } catch (error) {
    throw new Error(`${filename}: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
  }
}

const directory = 'content/pledges';
const files = readdirSync(directory, { recursive: true, withFileTypes: true })
  .filter(file => file.isFile() && file.name.endsWith('.md'));

const allPledges = files.map(file => {
  const path = join(file.parentPath, file.name);
  return parsePledge(readFileSync(path, 'utf8'), path);
}).sort((a, b) => b.year - a.year || a.title.localeCompare(b.title, 'en'));

if (new Set(allPledges.map(pledge => pledge.id)).size !== allPledges.length) throw new Error('Pledge IDs must be unique.');

export const pledges = allPledges.filter(pledge => !catalogue.elections[pledge.election].archived);
if (!pledges.length) throw new Error('No public pledge records found.');
