import { readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { parse } from 'yaml';
import { z } from 'zod';
import { defaultLocale } from './i18n/messages';
import { normalizePledgeStatus, pledgeStatuses } from './pledge-status';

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
    parliamentaryTerm: z.strictObject({
      number: z.number().int().positive(),
      firstMeetingYear: z.number().int().min(1959),
      fullTermEndYear: z.number().int().min(1959),
    }).optional(),
    manifestos: z.record(slug, z.strictObject({
      publishedOn: z.iso.date(),
      government: z.strictObject({
        name: text,
        tookOfficeOn: z.iso.date(),
        sourceUrl: z.url({ protocol: /^https$/ }),
      }).optional(),
    })).optional(),
  })),
  pledgeMakers: z.record(slug, z.strictObject({
    name: text,
    kind: z.enum(['coalition', 'party', 'candidate']),
  })),
  cap: z.strictObject({
    version: text,
    source: z.url({ protocol: /^https$/ }),
    majorTopics: z.record(z.string().regex(/^\d{2}$/), z.strictObject({
      label: text,
      subtopics: z.record(z.string().regex(/^\d{3,4}$/), text),
    })),
  }),
});

const outcomes = z.enum(pledgeStatuses);
export const pledgeStatusSchema = outcomes;
export type PledgeStatus = z.infer<typeof pledgeStatusSchema>;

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
  capSubtopic: z.string().regex(/^\d{3,4}$/),
  sources: z.array(sourceSchema).min(1),
  manifestoReason: text.optional(),
  deadline: text.optional(),
  responsible: text.optional(),
  deliveryTest: text.optional(),
  reviewProcess: text.optional(),
  type: z.enum(['one-off', 'recurring']).default('one-off'),
  coalitionContext: z.strictObject({
    summary: text,
    source: z.url({ protocol: /^https$/ }),
  }).optional(),
  recurringReview: z.strictObject({
    periods: z.array(z.strictObject({
      period: text,
      year: z.number().int(),
      coordination: text.optional(),
      availability: text,
      source: z.url({ protocol: /^https$/ }),
    })).min(1),
  }).optional(),
  assessment: z.strictObject({
    status: z.preprocess(normalizePledgeStatus, outcomes.optional()),
    asOf: z.iso.date().optional(),
    atDeadline: z.literal(true).optional(),
    rationale: text,
  }).refine(value => value.asOf || value.atDeadline, 'An assessment needs a date or a deadline reference.').optional(),
}).superRefine((value, context) => {
  if (value.recurringReview && value.type !== 'recurring') {
    context.addIssue({ code: 'custom', path: ['type'], message: 'A period-by-period review requires a recurring pledge.' });
  }
  if (!value.id.startsWith(value.election.toLowerCase() + '-')) {
    context.addIssue({ code: 'custom', path: ['id'], message: 'Pledge ID must start with its election code.' });
  }
  if (value.assessment?.atDeadline && !value.deadline) {
    context.addIssue({ code: 'custom', path: ['deadline'], message: 'An assessment at the deadline needs a pledge deadline.' });
  }
  if ((value.assessment || value.recurringReview) && !value.deliveryTest) {
    context.addIssue({ code: 'custom', path: ['deliveryTest'], message: 'An assessed pledge needs a delivery test.' });
  }
  if ((value.assessment || value.recurringReview) && !value.reviewProcess) {
    context.addIssue({ code: 'custom', path: ['reviewProcess'], message: 'An assessed pledge needs a review process.' });
  }
  if (value.assessment?.status && !value.responsible) {
    context.addIssue({ code: 'custom', path: ['responsible'], message: 'A published pledge needs to identify who can act.' });
  }
});

type Catalogue = z.infer<typeof catalogueSchema>;
type RecordMetadata = z.infer<typeof recordSchema>;
export type Pledge = RecordMetadata & {
  year: number;
  manifesto?: NonNullable<Catalogue['elections'][RecordMetadata['election']]['manifestos']>[string];
  pledgeMaker: Catalogue['pledgeMakers'][string];
  status?: PledgeStatus;
  detail: string;
  cap: { majorCode: string; majorLabel: string; subtopicLabel: string };
};
export type PublishedPledge = Pledge & { status: PledgeStatus };

function readYaml(content: string): unknown {
  return parse(content, { maxAliasCount: 0 });
}

const catalogue = catalogueSchema.parse(readYaml(readFileSync('content/catalogue.yml', 'utf8')));
const capSubtopics = new Map<string, Pledge['cap']>();
for (const [majorCode, { label: majorLabel, subtopics }] of Object.entries(catalogue.cap.majorTopics)) {
  for (const [code, subtopicLabel] of Object.entries(subtopics)) {
    if (capSubtopics.has(code)) throw new Error(`Duplicate CAP subtopic: ${code}`);
    capSubtopics.set(code, { majorCode, majorLabel, subtopicLabel });
  }
}
export type ParliamentaryTerm = NonNullable<Catalogue['elections'][RecordMetadata['election']]['parliamentaryTerm']>;
export const parliamentaryTerms = Object.fromEntries(
  Object.entries(catalogue.elections).flatMap(([code, { parliamentaryTerm }]) =>
    parliamentaryTerm ? [[code, parliamentaryTerm] as const] : [],
  ),
);

export function parsePledge(content: string, filename: string): Pledge {
  try {
    const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)([\s\S]*)$/);
    if (!match) throw new Error('Expected YAML front matter.');
    const entry = recordSchema.parse(readYaml(match[1]));
    if (basename(filename) !== `${entry.id}.md`) throw new Error('The filename must match the permanent pledge ID.');
    if (!Object.hasOwn(catalogue.elections, entry.election)) throw new Error(`Unknown election: ${entry.election}`);
    if (!Object.hasOwn(catalogue.pledgeMakers, entry.pledgedBy)) throw new Error(`Unknown pledge maker: ${entry.pledgedBy}`);
    const cap = capSubtopics.get(entry.capSubtopic);
    if (!cap) throw new Error(`Unknown CAP subtopic: ${entry.capSubtopic}`);

    return {
      ...entry,
      year: catalogue.elections[entry.election].year,
      manifesto: catalogue.elections[entry.election].manifestos?.[entry.pledgedBy],
      pledgeMaker: catalogue.pledgeMakers[entry.pledgedBy],
      status: entry.assessment?.status,
      cap,
      detail: match[2].trim(),
    };
  } catch (error) {
    throw new Error(`${filename}: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
  }
}

const directory = 'content/pledges';
const files = readdirSync(directory, { recursive: true, withFileTypes: true })
  .filter(file => file.isFile() && file.name.endsWith('.md'));

const records = files.map(file => {
  const path = join(file.parentPath, file.name);
  return parsePledge(readFileSync(path, 'utf8'), path);
}).sort((a, b) => b.year - a.year || a.title.localeCompare(b.title, 'en'));

if (new Set(records.map(pledge => pledge.id)).size !== records.length) throw new Error('Pledge IDs must be unique.');

export const draftPledgeIds = new Set(records.filter(pledge => !pledge.status).map(pledge => pledge.id));
export const pledges = records.filter((pledge): pledge is PublishedPledge => pledge.status !== undefined);
if (!pledges.length) throw new Error('No public pledge records found.');
