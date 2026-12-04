import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { readPledgeUpdates } from '../app/pledge-updates';

test('records each changed pledge once when a branch lands', ({}, testInfo) => {
  const cwd = testInfo.outputPath('history-repo');
  const directory = join(cwd, 'content/pledges');
  mkdirSync(directory, { recursive: true });
  const git = (...args: string[]) => execFileSync('git', args, { cwd }).toString().trim();
  const writePledge = (id: string, title: string, status?: string, evidence = '') => {
    const assessment = status ? `\nassessment:\n  status: ${status}` : '';
    writeFileSync(join(directory, `${id}.md`), `---\ntitle: ${title}${assessment}\n---\n${evidence}`);
  };

  git('init', '-b', 'main');
  git('config', 'user.name', 'OpenManifesto Test');
  git('config', 'user.email', 'test@example.com');
  git('config', 'commit.gpgSign', 'false');
  const baseline = '- **2024:** A pilot began. [Ministry](https://example.com/pilot)';
  writePledge('ge15-buses', 'Expand bus services', 'In progress', baseline);
  git('add', '.');
  git('commit', '-m', 'Add pledge');
  git('switch', '-c', 'evidence');
  writePledge('ge15-buses', 'Expand bus services', 'In progress');
  git('add', '.');
  git('commit', '-m', 'Add initial evidence');
  writePledge('ge15-buses', 'Expand bus services', 'Fulfilled', [
    baseline.replace('A pilot began.', 'A pilot service began.'),
    '- **2025:** Two routes opened. [Operator](https://example.com/routes)',
  ].join('\n'));
  writePledge('ge15-housing', 'Expand affordable housing');
  git('add', '.');
  git('commit', '-m', 'Finish assessment and add pledge');
  git('switch', 'main');
  git('merge', '--no-ff', '-m', 'Publish updates', 'evidence');

  expect(readPledgeUpdates(cwd)).toMatchObject([
    { pledgeId: 'ge15-buses', kind: 'edited', rating: { from: 'In progress', to: 'Fulfilled' }, evidenceAdded: ['Two routes opened.'] },
    { pledgeId: 'ge15-housing', kind: 'added', evidenceAdded: [] },
    { pledgeId: 'ge15-buses', kind: 'added', evidenceAdded: ['A pilot began.'] },
  ]);
});
