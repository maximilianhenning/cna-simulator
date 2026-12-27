import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { evaluateTasks, loadPolicies } from './select-next-task.mjs';

const ownership = {
  shared: ['docs/rules-coverage.md', 'docs/automation/'],
  data: ['src/scenario/charts/', 'test/charts/'],
  map: ['src/scenario/map-grid.ts'],
};

function makePolicy(issue, overrides = {}) {
  return {
    issue,
    track: 'data',
    branch: `cna/${issue}-task`,
    allowedPaths: ['src/scenario/charts/task.ts'],
    requiredPaths: ['src/scenario/charts/task.ts'],
    readPaths: ['docs/AUTOMATION.md'],
    progressLog: 'docs/automation/progress-log.md',
    commitMessage: `feat: complete task ${issue}`,
    progressSummary: `Completed task ${issue}.`,
    source: {
      sourceId: 'S1',
      pdfPage: 1,
      pdfPath: '.cache/source.pdf',
      imagePath: '.cache/source.png',
      ocrPath: '.cache/source.txt',
    },
    requiredPatterns: {
      'src/scenario/charts/task.ts': ['S1'],
    },
    ...overrides,
  };
}

function makeIssue(number, labels = ['status/ready', 'track/data', 'priority/normal'], overrides = {}) {
  return {
    number,
    title: `Task ${number}`,
    state: 'OPEN',
    body: '',
    labels,
    ...overrides,
  };
}

function setup(t, policies) {
  const policyDir = mkdtempSync(path.join(tmpdir(), 'cna-task-selector-'));
  t.after(() => rmSync(policyDir, { recursive: true, force: true }));
  for (const [issue, policy] of Object.entries(policies)) {
    const content = typeof policy === 'string' ? policy : JSON.stringify(policy);
    writeFileSync(path.join(policyDir, `${issue}.json`), content);
  }
  return policyDir;
}

function evaluate(issues, policyDir) {
  return evaluateTasks({ issues, policyDir, ownership });
}

test('selects an open ready issue with one matching valid policy', t => {
  const policyDir = setup(t, { 3: makePolicy(3) });
  const result = evaluate([makeIssue(3)], policyDir);
  assert.equal(result.selected.issue.number, 3);
  assert.equal(result.selected.policy.branch, 'cna/3-task');
  assert.deepEqual(result.selected.reasons, []);
});

test('excludes non-open, unready, in-flight, blocked, and needs-human issues', t => {
  const issues = [
    makeIssue(1, ['status/ready', 'track/data'], { state: 'CLOSED' }),
    makeIssue(2, ['track/data']),
    makeIssue(3, ['status/ready', 'status/in-flight', 'track/data']),
    makeIssue(4, ['status/ready', 'status/blocked', 'track/data']),
    makeIssue(5, ['status/ready', 'needs-human', 'track/data']),
  ];
  const policies = Object.fromEntries(issues.map(issue => [issue.number, makePolicy(issue.number)]));
  const result = evaluate(issues, setup(t, policies));
  assert.equal(result.selected, null);
  assert.equal(result.eligible.length, 0);
  assert.deepEqual(result.evaluations.map(evaluation => evaluation.reasons.some(reason => reason.includes('status/in-flight'))), [false, false, true, false, false]);
});

test('requires exactly one track label', t => {
  const issues = [
    makeIssue(1, ['status/ready']),
    makeIssue(2, ['status/ready', 'track/data', 'track/map']),
  ];
  const policies = { 1: makePolicy(1), 2: makePolicy(2) };
  const result = evaluate(issues, setup(t, policies));
  assert.equal(result.selected, null);
  assert.ok(result.evaluations.every(evaluation => evaluation.reasons.some(reason => reason.includes('exactly one track'))));
});

test('excludes missing, malformed, and schema-invalid policies', t => {
  const issues = [makeIssue(1), makeIssue(2), makeIssue(3)];
  const policyDir = setup(t, {
    2: '{not json',
    3: makePolicy(3, { branch: 'wrong-branch' }),
  });
  const result = evaluate(issues, policyDir);
  assert.equal(result.selected, null);
  assert.match(result.evaluations[0].reasons.join(' '), /missing reviewed task policy/);
  assert.match(result.evaluations[1].reasons.join(' '), /invalid task policy/);
  assert.match(result.evaluations[2].reasons.join(' '), /task branch must match/);
});

test('excludes policy issue and track mismatches', t => {
  const issues = [makeIssue(1), makeIssue(2)];
  const policies = {
    1: makePolicy(1, { issue: 99, branch: 'cna/99-task' }),
    2: makePolicy(2, { track: 'map' }),
  };
  const result = evaluate(issues, setup(t, policies));
  assert.equal(result.selected, null);
  assert.match(result.evaluations[0].reasons.join(' '), /does not match issue 1/);
  assert.match(result.evaluations[1].reasons.join(' '), /policy track map does not match track\/data/);
});

test('requires label and body dependencies to be present and closed', t => {
  const issues = [
    makeIssue(1, ['track/data'], { state: 'OPEN' }),
    makeIssue(2, ['track/data'], { state: 'CLOSED' }),
    makeIssue(3, ['track/data'], { state: 'CLOSED' }),
    makeIssue(10, ['status/ready', 'track/data', 'depends/1']),
    makeIssue(11, ['status/ready', 'track/data', 'depends/2'], { body: 'depends-on: #3' }),
    makeIssue(12, ['status/ready', 'track/data', 'depends/99']),
  ];
  const policies = { 10: makePolicy(10), 11: makePolicy(11), 12: makePolicy(12) };
  const result = evaluate(issues, setup(t, policies));
  assert.equal(result.selected.issue.number, 11);
  assert.match(result.evaluations.find(evaluation => evaluation.issue.number === 10).reasons.join(' '), /dependency #1 is not closed/);
  assert.match(result.evaluations.find(evaluation => evaluation.issue.number === 12).reasons.join(' '), /dependency #99 was not found/);
});

test('orders eligible tasks by priority then ascending issue number', t => {
  const issues = [
    makeIssue(1, ['status/ready', 'track/data', 'priority/low']),
    makeIssue(2, ['status/ready', 'track/data', 'priority/normal']),
    makeIssue(4, ['status/ready', 'track/data', 'priority/high']),
    makeIssue(3, ['status/ready', 'track/data', 'priority/high']),
  ];
  const policies = Object.fromEntries(issues.map(issue => [issue.number, makePolicy(issue.number)]));
  const result = evaluate(issues, setup(t, policies));
  assert.deepEqual(result.eligible.map(evaluation => evaluation.issue.number), [3, 4, 2, 1]);
  assert.equal(result.selected.issue.number, 3);
});

test('returns no selection when no task is eligible', t => {
  const result = evaluate([makeIssue(1, ['track/data'])], setup(t, { 1: makePolicy(1) }));
  assert.equal(result.selected, null);
  assert.deepEqual(result.eligible, []);
});

test('rejects invalid policy filenames instead of silently ignoring them', t => {
  const policyDir = mkdtempSync(path.join(tmpdir(), 'cna-task-selector-'));
  t.after(() => rmSync(policyDir, { recursive: true, force: true }));
  mkdirSync(path.join(policyDir, 'nested'));
  writeFileSync(path.join(policyDir, 'task.json'), '{}');
  assert.throws(() => loadPolicies(policyDir), /invalid task policy filename/);
});
