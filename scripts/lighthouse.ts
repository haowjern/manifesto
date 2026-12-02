import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const basePath = process.env.PAGES_BASE_PATH ?? '';
if (basePath && !/^\/[\w.-]+$/.test(basePath)) {
  throw new Error('Expected a single GitHub Pages project path.');
}
const staged = basePath ? mkdtempSync(join(tmpdir(), 'pledge-lighthouse-')) : undefined;
try {
  if (staged) cpSync('out', join(staged, basePath), { recursive: true });
  const result = spawnSync('lhci', ['autorun'], {
    env: { ...process.env, LHCI_STATIC_DIR: staged ?? 'out' },
    stdio: 'inherit',
  });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
} finally {
  if (staged) rmSync(staged, { recursive: true, force: true });
}
