import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const SCRIPT = fileURLToPath(new URL('./preserve-fork-changelog.mjs', import.meta.url));

const INTRO = '# Change Log\n\nIntro text.\n\n';
const FORK_NEW =
  '## [8.0.2](https://github.com/Cap-go/capacitor-plus/compare/8.0.1...8.0.2) (2026-01-03)\n\n\n### Bug Fixes\n\n* fork fix\n';
const FORK_OLD =
  '## [8.0.1](https://github.com/Cap-go/capacitor-plus/compare/8.0.0...8.0.1) (2026-01-02)\n\n**Note:** Version bump only\n';
const UPSTREAM_NEW =
  '## [8.1.0](https://github.com/ionic-team/capacitor/compare/8.0.0...8.1.0) (2026-01-04)\n\n\n### Features\n\n* upstream feature\n';
const UPSTREAM_OLD =
  '# [8.0.0](https://github.com/ionic-team/capacitor/compare/7.0.0...8.0.0) (2026-01-01)\n\n* first release\n';
const LERNA_GAP = '\n\n\n\n\n';

function preserve(synced, fork) {
  const dir = mkdtempSync(join(tmpdir(), 'preserve-fork-changelog-'));
  try {
    const syncedPath = join(dir, 'synced.md');
    const forkPath = join(dir, 'fork.md');
    writeFileSync(syncedPath, synced);
    writeFileSync(forkPath, fork);
    execFileSync(process.execPath, [SCRIPT, syncedPath, forkPath]);
    return readFileSync(syncedPath, 'utf8');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('leaves a changelog that already has every fork section unchanged', () => {
  const changelog = INTRO + FORK_NEW + LERNA_GAP + FORK_OLD + '\n\n' + UPSTREAM_OLD;

  assert.equal(preserve(changelog, changelog), changelog);
});

test('restores missing fork sections with their blank lines', () => {
  const fork = INTRO + FORK_NEW + LERNA_GAP + FORK_OLD + LERNA_GAP + UPSTREAM_OLD;
  const synced = INTRO + UPSTREAM_NEW + '\n\n' + UPSTREAM_OLD;

  assert.equal(
    preserve(synced, fork),
    INTRO + UPSTREAM_NEW + '\n\n' + FORK_NEW + LERNA_GAP + FORK_OLD + LERNA_GAP + UPSTREAM_OLD,
  );
});

test('separates sections that were last in their changelog with a blank line', () => {
  const fork = INTRO + FORK_NEW;
  const synced = INTRO + UPSTREAM_OLD + '\n' + UPSTREAM_NEW;

  assert.equal(preserve(synced, fork), INTRO + UPSTREAM_NEW + '\n' + FORK_NEW + '\n' + UPSTREAM_OLD);
});
