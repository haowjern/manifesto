import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { stringify } from 'yaml';
import { parsePledge, pledges } from '../app/pledges';
import { localizedPledgeText } from '../app/i18n/messages';

const sample = {
  id: 'ge15-restore-act',
  election: 'GE15',
  pledgedBy: 'ph',
  title: 'Restore the Act',
  topic: 'governance',
  sources: [{
    document: 'Manifesto', label: 'Manifesto', url: 'https://example.com', reference: 'Page 1', language: 'en',
  }],
};
const file = sample.id + '.md';
const markdown = (fields: object) => `---\n${stringify(fields)}---\n`;

test('publishes GE15 while retaining the archived GE14 records', () => {
  expect(pledges.some(pledge => pledge.election === 'GE15')).toBe(true);
  expect(pledges.some(pledge => pledge.election === 'GE14')).toBe(false);
  const archived = 'content/pledges/ge14/ph/ge14-abolish-gst-and-take-steps-to-lower-living-costs.md';
  expect(parsePledge(readFileSync(archived, 'utf8'), archived).status).toBe('Partly met');
  expect(new Set(pledges.map(pledge => pledge.id)).size).toBe(pledges.length);
  expect(pledges.every(pledge => pledge.sources.every(source => source.url.startsWith('https://')))).toBe(true);
});

test('defaults new records to awaiting review and keeps IDs stable when titles change', () => {
  const original = parsePledge(markdown(sample), file);
  const edited = parsePledge(markdown({ ...sample, title: 'Bring back the Act' }), file);
  expect(edited.id).toBe(original.id);
  expect(edited.title).not.toBe(original.title);
  expect(edited.status).toBe('Awaiting review');
  expect(edited.language).toBe('en');
});

test('falls back to Malay pledge text when the English translation is missing', () => {
  const fields = { ...sample, title: 'Pulihkan akta', language: 'ms',
    sources: sample.sources.map(source => ({ ...source, language: 'ms' })) };
  const pledge = parsePledge(markdown(fields) + 'Catatan untuk ikrar ini.', file);
  expect(localizedPledgeText(pledge, 'en', 'title')).toEqual({ text: fields.title, language: 'ms' });
  expect(localizedPledgeText(pledge, 'en', 'detail')).toEqual({ text: pledge.detail, language: 'ms' });
});

test('rejects invalid catalogue references and mismatched file names', () => {
  expect(() => parsePledge(markdown({ ...sample, pledgedBy: 'unknown' }), file)).toThrow(/unknown pledge maker/i);
  expect(() => parsePledge(markdown({ ...sample, topic: 'unknown' }), file)).toThrow(/unknown topic/i);
  expect(() => parsePledge(markdown({ ...sample, election: 'GE99', id: 'ge99-test' }), 'ge99-test.md')).toThrow(/unknown election/i);
  expect(() => parsePledge(markdown(sample), 'other.md')).toThrow(/filename must match/i);
  expect(() => parsePledge(markdown({ ...sample, id: 'ge14-restore-act' }), file)).toThrow(/election code/i);
});

test('requires a source and a dated assessment with a rationale', () => {
  expect(() => parsePledge(markdown({ ...sample, sources: [] }), file)).toThrow(/sources/);
  for (const status of ['Undocumented', 'Awaiting review']) {
    expect(() => parsePledge(markdown({ ...sample, assessment: { status, asOf: '2026-12-02', rationale: 'A reason' } }), file))
      .toThrow(/status/);
  }
  expect(() => parsePledge(markdown({ ...sample, assessment: { status: 'Met', rationale: 'A reason' } }), file))
    .toThrow(/assessment needs a date/i);
  expect(() => parsePledge(markdown({ ...sample, assessment: { status: 'Met', atDeadline: true, rationale: 'A reason' } }), file))
    .toThrow(/needs a pledge deadline/i);
  expect(() => parsePledge(markdown({ ...sample, assessment: { status: 'Met', asOf: '2026-12-02', rationale: 'A reason' } }), file))
    .toThrow(/needs a delivery test/i);
});
