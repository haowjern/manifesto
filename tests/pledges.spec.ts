import { expect, test } from '@playwright/test';
import { parsePledges, pledges } from '../app/pledges';

test('loads both elections with unique IDs and public manifesto sources', () => {
  expect(pledges.map(pledge => pledge.election)).toEqual(expect.arrayContaining(['GE14', 'GE15']));
  expect(new Set(pledges.map(pledge => pledge.id)).size).toBe(pledges.length);
  expect(pledges.every(pledge => pledge.source[1].startsWith('https://'))).toBe(true);
});

test('rejects unknown ratings and broken evidence anchors', () => {
  const row = (rating: string) => `| ge15-restore-act | Restore the Act | [Manifesto](https://example.com) | ${rating} |`;
  expect(() => parsePledges(row('Undocumented'), 'GE15', 2022)).toThrow(/invalid pledge/i);
  expect(() => parsePledges(row('[Met](#missing)'), 'GE15', 2022)).toThrow(/invalid pledge/i);
});

test('keeps the explicit ID when a pledge title changes', () => {
  const row = (title: string) => `| ge15-restore-act | ${title} | [Manifesto](https://example.com) | Awaiting review |`;
  const [original] = parsePledges(row('Restore the Act'), 'GE15', 2022);
  const [edited] = parsePledges(row('Bring back the Act'), 'GE15', 2022);
  expect(edited.id).toBe(original.id);
  expect(edited.title).not.toBe(original.title);
});

test('rejects absent, malformed and wrong-election IDs', () => {
  for (const id of ['', 'ge15-Restore_Act', 'ge14-restore-act']) {
    const row = `| ${id} | Restore the Act | [Manifesto](https://example.com) | Awaiting review |`;
    expect(() => parsePledges(row, 'GE15', 2022)).toThrow(/invalid pledge/i);
  }
});

test('accepts records for a future election using the same table format', () => {
  const row = '| ge16-example | Example pledge | [Manifesto](https://example.com) | Awaiting review |';
  expect(parsePledges(row, 'GE16', 2027)).toMatchObject([
    { id: 'ge16-example', election: 'GE16', year: 2027 },
  ]);
});
