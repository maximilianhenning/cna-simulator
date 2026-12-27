import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

import {
  matchesOwnership,
  validateChanges,
  validateTask,
} from './validate-worker-change.mjs';

const ownership = {
  shared: ['docs/rules-coverage.md', 'docs/automation/'],
  data: ['src/scenario/charts/', 'test/charts/', 'src/scenario/convoys.ts'],
  mechanics: ['src/index.ts'],
};

const modulePath = 'src/scenario/charts/maximum-attachment.ts';
const testPath = 'test/charts/maximum-attachment.test.ts';
const coveragePath = 'docs/rules-coverage.md';
const progressPath = 'docs/automation/progress-log.md';

function makeTask() {
  return {
    issue: 3,
    track: 'data',
    branch: 'cna/3-maximum-attachment',
    allowedPaths: [modulePath, testPath, coveragePath],
    requiredPaths: [modulePath, testPath, coveragePath],
    readPaths: ['docs/AUTOMATION.md', 'docs/NEXT-SESSION-PROMPT.md', modulePath],
    progressLog: progressPath,
    commitMessage: 'feat: transcribe maximum attachment chart',
    progressSummary: 'Transcribed chart 19.5.',
    source: {
      sourceId: 'S6.4',
      pdfPage: 6,
      pdfPath: '.cache/cna-sources/components/CNA_ChartsBothPlayers.pdf',
      imagePath: '.cache/cna-sources/worker/issue-3/page-0006.png',
      ocrPath: '.cache/cna-sources/worker/issue-3/page-0006.txt',
    },
    requiredPatterns: {
      [modulePath]: ['S6\\.4', '19\\.5', 'pdfPage:\\s*6\\b'],
      [testPath]: ['S6\\.4'],
    },
  };
}

function git(repo, args) {
  return execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8' }).trim();
}

function write(repo, filePath, content) {
  const absolute = path.join(repo, filePath);
  mkdirSync(path.dirname(absolute), { recursive: true });
  writeFileSync(absolute, content);
}

function setupRepo(t) {
  const repo = mkdtempSync(path.join(tmpdir(), 'cna-worker-validation-'));
  t.after(() => rmSync(repo, { recursive: true, force: true }));
  git(repo, ['init', '-q']);
  git(repo, ['config', 'user.email', 'worker-tests@example.invalid']);
  git(repo, ['config', 'user.name', 'Worker Tests']);
  write(repo, modulePath, "export const source = { sourceId: 'S6.4', pdfPage: 6, reference: '19.5' };\n");
  write(repo, testPath, "test('S6.4 source', () => {});\n");
  write(repo, coveragePath, '| 19.5 | S6.4 PDF 6 |\n');
  write(repo, progressPath, '# Progress\n');
  write(repo, 'src/scenario/convoys.ts', 'export const convoys = [];\n');
  write(repo, 'src/index.ts', 'export {};\n');
  git(repo, ['add', '--', modulePath, testPath, coveragePath, progressPath, 'src/scenario/convoys.ts', 'src/index.ts']);
  git(repo, ['commit', '-q', '-m', 'base']);
  return { repo, base: git(repo, ['rev-parse', 'HEAD']) };
}

function changeRequiredFiles(repo) {
  write(repo, modulePath, "export const source = { sourceId: 'S6.4', pdfPage: 6, reference: '19.5' };\nexport const rows = ['Armor Division'];\n");
  write(repo, testPath, "test('S6.4 source and Armor Division', () => {});\n");
  write(repo, coveragePath, '| 19.5 | S6.4 PDF 6 | complete |\n');
}

function validate(repo, base, options = {}) {
  return validateChanges({
    repo,
    base,
    task: options.task ?? makeTask(),
    ownership,
    cached: options.cached ?? false,
    final: options.final ?? false,
  });
}

test('accepts required changes inside the task and data ownership', t => {
  const { repo, base } = setupRepo(t);
  changeRequiredFiles(repo);
  assert.deepEqual(validate(repo, base), [coveragePath, modulePath, testPath].sort());
});

test('accepts the same explicit paths in the staged diff', t => {
  const { repo, base } = setupRepo(t);
  changeRequiredFiles(repo);
  git(repo, ['add', '--', modulePath, testPath, coveragePath]);
  assert.deepEqual(validate(repo, base, { cached: true }), [coveragePath, modulePath, testPath].sort());
});

test('rejects a data-owned file outside the bounded task', t => {
  const { repo, base } = setupRepo(t);
  changeRequiredFiles(repo);
  write(repo, 'src/scenario/convoys.ts', 'export const convoys = [1];\n');
  assert.throws(() => validate(repo, base), /outside the task policy: src\/scenario\/convoys.ts/);
});

test('rejects a mechanics file even when added to the task allowlist', t => {
  const { repo, base } = setupRepo(t);
  const task = makeTask();
  task.allowedPaths.push('src/index.ts');
  changeRequiredFiles(repo);
  write(repo, 'src/index.ts', 'export const changed = true;\n');
  assert.throws(() => validate(repo, base, { task }), /outside the data track and shared ownership: src\/index.ts/);
});

test('allows the progress log only in final mode', t => {
  const { repo, base } = setupRepo(t);
  changeRequiredFiles(repo);
  write(repo, progressPath, '# Progress\n- #3 — https://example.invalid/pr/1\n');
  assert.throws(() => validate(repo, base), /outside the task policy: docs\/automation\/progress-log.md/);
  assert.deepEqual(validate(repo, base, { final: true }), [coveragePath, modulePath, progressPath, testPath].sort());
});

test('rejects a required source marker when it is missing', t => {
  const { repo, base } = setupRepo(t);
  changeRequiredFiles(repo);
  write(repo, modulePath, 'export const rows = [];\n');
  assert.throws(() => validate(repo, base), /required pattern .* is missing/);
});

test('rejects likely secrets without repeating their values', t => {
  const { repo, base } = setupRepo(t);
  changeRequiredFiles(repo);
  const secret = 'do-not-print-this-secret';
  write(repo, modulePath, `export const source = { sourceId: 'S6.4', pdfPage: 6, reference: '19.5' };\nconst apiKey = "${secret}";\n`);
  assert.throws(() => validate(repo, base), error => {
    assert.match(error.message, /possible secret/);
    assert.doesNotMatch(error.message, new RegExp(secret));
    return true;
  });
});

test('rejects unsafe task paths and branch names before looking at a diff', () => {
  const rawTask = makeTask();
  rawTask.allowedPaths.push('.cache/source.png');
  assert.throws(() => validateTask(rawTask, ownership), /forbidden directory/);
  const branchTask = makeTask();
  branchTask.branch = 'cna/4-maximum-attachment';
  assert.throws(() => validateTask(branchTask, ownership), /task branch must match/);
  const readTask = makeTask();
  readTask.readPaths.push('/etc/passwd');
  assert.throws(() => validateTask(readTask, ownership), /normalized relative path/);
});

test('accepts bounded additional source pages and rejects duplicates', () => {
  const task = makeTask();
  task.additionalSources = [{
    sourceId: 'S1',
    pdfPage: 14,
    pdfPath: '.cache/cna-sources/CampaignNorthAfrica.pdf',
    imagePath: '.cache/cna-sources/worker/issue-3/page-0014.png',
    ocrPath: '.cache/cna-sources/worker/issue-3/page-0014.txt',
  }];
  assert.equal(validateTask(task, ownership), task);
  const duplicate = makeTask();
  duplicate.additionalSources = [duplicate.source];
  assert.throws(() => validateTask(duplicate, ownership), /duplicate task source page: S6.4:6/);
  const tooMany = makeTask();
  tooMany.additionalSources = Array.from({ length: 9 }, (_, index) => ({
    ...task.additionalSources[0],
    pdfPage: index + 20,
    imagePath: `.cache/cna-sources/worker/issue-3/page-${index + 20}.png`,
    ocrPath: `.cache/cna-sources/worker/issue-3/page-${index + 20}.txt`,
  }));
  assert.throws(() => validateTask(tooMany, ownership), /at most 8 pages/);
});

test('matches exact shared files and track directory prefixes', () => {
  assert.equal(matchesOwnership(modulePath, 'data', ownership), true);
  assert.equal(matchesOwnership(coveragePath, 'data', ownership), true);
  assert.equal(matchesOwnership('src/index.ts', 'data', ownership), false);
});

test('accepts every reviewed task policy and its allowed ownership', () => {
  const directory = new URL('../docs/automation/tasks/', import.meta.url);
  const actualOwnership = JSON.parse(readFileSync(new URL('../docs/automation/ownership.json', import.meta.url), 'utf8'));
  const files = readdirSync(directory).filter(filename => filename.endsWith('.json')).sort();
  assert.ok(files.length > 1);
  for (const filename of files) {
    const task = JSON.parse(readFileSync(new URL(filename, directory), 'utf8'));
    assert.equal(task.issue, Number(filename.replace(/\.json$/, '')));
    assert.equal(validateTask(task, actualOwnership), task);
    for (const filePath of task.allowedPaths) {
      assert.equal(matchesOwnership(filePath, task.track, actualOwnership), true, `#${task.issue} owns ${filePath}`);
    }
  }
});
