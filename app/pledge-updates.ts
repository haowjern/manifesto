import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { basename, join } from 'node:path';
import { parse } from 'yaml';
import { draftPledgeIds, pledgeStatusSchema, type PledgeStatus } from './pledges';
import { parseTimelineEntry } from './pledge-timeline';
import { normalizePledgeStatus } from './pledge-status';

export type PledgeUpdate = {
  id: string;
  pledgeId: string;
  title: string;
  language: string;
  publishedOn: string;
  kind: 'added' | 'edited' | 'removed';
  rating?: { from: PledgeStatus; to: PledgeStatus };
  evidenceAdded: string[];
};

type BlobChange = { before?: string; after?: string };
type Evidence = { date: string; summary: string; urls: string[] };
type Snapshot = { title?: string; language?: string; status?: PledgeStatus; evidence: Evidence[] };

function readEvidence(body: string): Evidence[] {
  return body.split(/\r?\n/).map(line => line.trim()).filter(line => line.startsWith('- '))
    .flatMap(line => {
      const { date, summary, citations } = parseTimelineEntry(line);
      if (!date || !citations) return [];
      const urls = [...citations.matchAll(/\]\((https:\/\/[^)]+)\)/g)].map(match => match[1]);
      return [{
        date,
        summary: summary.replace(/\[([^\]]+)\]\(https:\/\/[^)]+\)/g, '$1').replace(/\*\*([^*]+)\*\*/g, '$1'),
        urls,
      }];
    });
}

function readSnapshots(cwd: string, hashes: Set<string>) {
  const snapshots = new Map<string, Snapshot>();
  if (!hashes.size) return snapshots;

  // Read each distinct Git blob in a single process. Git reports sizes in bytes.
  const output = execFileSync('git', ['cat-file', '--batch'], {
    cwd,
    input: [...hashes].join('\n') + '\n',
    maxBuffer: 64 * 1024 * 1024,
  });
  let offset = 0;
  for (const hash of hashes) {
    const headerEnd = output.indexOf(10, offset);
    const [actualHash, type, size] = output.toString('utf8', offset, headerEnd).split(' ');
    if (actualHash !== hash || type !== 'blob') throw new Error(`Could not read pledge snapshot ${hash}.`);
    const end = headerEnd + 1 + Number(size);
    const content = output.toString('utf8', headerEnd + 1, end);
    offset = end + 1;
    const frontMatter = content.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
    const metadata = frontMatter ? parse(frontMatter[1], { maxAliasCount: 0 }) : undefined;
    const status = pledgeStatusSchema.safeParse(normalizePledgeStatus(metadata?.assessment?.status));
    snapshots.set(hash, {
      title: typeof metadata?.title === 'string' ? metadata.title : undefined,
      language: typeof metadata?.language === 'string' ? metadata.language : undefined,
      status: status.data,
      evidence: frontMatter ? readEvidence(content.slice(frontMatter[0].length)) : [],
    });
  }
  return snapshots;
}

export function readPledgeUpdates(cwd = process.cwd()): PledgeUpdate[] {
  if (!existsSync(join(cwd, '.git'))) return [];
  const git = (...args: string[]) => execFileSync('git', args, {
    cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024,
  });
  if (git('rev-parse', '--is-shallow-repository').trim() === 'true') {
    throw new Error('Pledge update history requires a full Git checkout. Run git fetch --unshallow.');
  }
  const commits = git('log', '--first-parent', '--full-history', '--format=%H %P %cI', '--', 'content/pledges')
    .trim().split('\n').filter(Boolean);
  const hashes = new Set<string>();
  const groups = commits.map(line => {
    const [commit, ...parentsAndDate] = line.split(' ');
    const [firstParent] = parentsAndDate.slice(0, -1);
    const publishedOn = parentsAndDate.at(-1)!;
    const diff = git('diff-tree', '--root', '--no-commit-id', '--no-renames', '--no-abbrev', '--raw', '-r', '-z',
      ...(firstParent ? [firstParent, commit] : [commit]), '--', 'content/pledges');
    const fields = diff.split('\0');
    const changes = new Map<string, BlobChange>();
    for (let index = 0; index + 1 < fields.length; index += 2) {
      const path = fields[index + 1];
      if (!path.endsWith('.md')) continue;
      const pledgeId = basename(path, '.md');
      const [, , previousHash, nextHash] = fields[index].split(' ');
      const change = changes.get(pledgeId) ?? {};
      if (!/^0+$/.test(previousHash)) {
        change.before = previousHash;
        hashes.add(previousHash);
      }
      if (!/^0+$/.test(nextHash)) {
        change.after = nextHash;
        hashes.add(nextHash);
      }
      changes.set(pledgeId, change);
    }
    return { commit, publishedOn, changes };
  });

  const snapshots = readSnapshots(cwd, hashes);
  return groups.flatMap(({ commit, publishedOn, changes }) =>
    [...changes].flatMap(([pledgeId, { before, after }]): PledgeUpdate[] => {
      if (before === after) return [];
      const previous = before ? snapshots.get(before) : undefined;
      const current = after ? snapshots.get(after) : undefined;
      const previousSources = new Set(previous?.evidence.flatMap(entry =>
        entry.urls.map(url => JSON.stringify([entry.date, url])),
      ));
      const evidenceAdded = current?.evidence
        .filter(entry => entry.urls.some(url => !previousSources.has(JSON.stringify([entry.date, url]))))
        .map(entry => entry.summary) ?? [];
      return [{
        id: `${commit}-${pledgeId}`,
        pledgeId,
        publishedOn,
        title: (current ?? previous)?.title ?? pledgeId,
        language: (current ?? previous)?.language ?? 'en',
        kind: before ? (after ? 'edited' : 'removed') : 'added',
        evidenceAdded,
        rating: previous?.status && current?.status && previous.status !== current.status
          ? { from: previous.status, to: current.status }
          : undefined,
      }];
    }),
  );
}

export const pledgeUpdates = readPledgeUpdates().filter(update => !draftPledgeIds.has(update.pledgeId));
