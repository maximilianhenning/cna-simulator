#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { appendFileSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { validateTask } from './validate-worker-change.mjs';

function labelNames(issue) {
  return new Set((issue.labels ?? []).map(label => typeof label === 'string' ? label : label.name));
}

function dependencyNumbers(issue, labels) {
  const dependencies = new Set();
  for (const label of labels) {
    const match = label.match(/^depends\/(\d+)$/);
    if (match) dependencies.add(Number(match[1]));
  }
  for (const match of (issue.body ?? '').matchAll(/depends-on:\s*#(\d+)/gi)) {
    dependencies.add(Number(match[1]));
  }
  return [...dependencies];
}

function priority(labels) {
  if (labels.has('priority/high')) return 0;
  if (labels.has('priority/normal')) return 1;
  if (labels.has('priority/low')) return 2;
  return 3;
}

function errorText(error) {
  return (error instanceof Error ? error.message : String(error)).replace(/\s+/g, ' ').trim();
}

export function loadPolicies(policyDir) {
  const policies = new Map();
  for (const filename of readdirSync(policyDir).filter(name => name.endsWith('.json')).sort()) {
    const match = filename.match(/^(\d+)\.json$/);
    if (!match) throw new Error(`invalid task policy filename: ${filename}`);
    const issue = Number(match[1]);
    try {
      const policy = JSON.parse(readFileSync(path.join(policyDir, filename), 'utf8'));
      policies.set(issue, { policy, error: null });
    } catch (error) {
      policies.set(issue, { policy: null, error: errorText(error) });
    }
  }
  return policies;
}

export function evaluateTasks({ issues, policyDir, ownership }) {
  const policies = loadPolicies(policyDir);
  const issueByNumber = new Map(issues.map(issue => [issue.number, issue]));
  const evaluations = issues.map(issue => {
    const labels = labelNames(issue);
    const tracks = [...labels].filter(label => label.startsWith('track/')).sort();
    const reasons = [];
    const state = String(issue.state).toUpperCase();
    if (state !== 'OPEN') reasons.push(`issue is ${state}`);
    if (!labels.has('status/ready')) reasons.push('missing status/ready');
    for (const excluded of ['status/in-flight', 'status/blocked', 'needs-human']) {
      if (labels.has(excluded)) reasons.push(`has ${excluded}`);
    }
    if (tracks.length !== 1) reasons.push(`expected exactly one track label, found ${tracks.length}`);
    const record = policies.get(issue.number);
    let policy = null;
    if (!record) {
      reasons.push('missing reviewed task policy');
    } else if (record.error) {
      reasons.push(`invalid task policy: ${record.error}`);
    } else {
      policy = record.policy;
      try {
        validateTask(policy, ownership);
        if (policy.issue !== issue.number) reasons.push(`policy issue ${policy.issue} does not match issue ${issue.number}`);
        if (tracks.length === 1 && policy.track !== tracks[0].slice('track/'.length)) {
          reasons.push(`policy track ${policy.track} does not match ${tracks[0]}`);
        }
      } catch (error) {
        reasons.push(`invalid task policy: ${errorText(error)}`);
      }
    }
    for (const dependency of dependencyNumbers(issue, labels)) {
      const dependencyIssue = issueByNumber.get(dependency);
      if (!dependencyIssue) {
        reasons.push(`dependency #${dependency} was not found`);
      } else if (String(dependencyIssue.state).toUpperCase() !== 'CLOSED') {
        reasons.push(`dependency #${dependency} is not closed`);
      }
    }
    return {
      issue,
      policy,
      reasons,
      priority: priority(labels),
      eligible: reasons.length === 0,
    };
  });
  const eligible = evaluations
    .filter(evaluation => evaluation.eligible)
    .sort((left, right) => left.priority - right.priority || left.issue.number - right.issue.number);
  return {
    selected: eligible[0] ?? null,
    eligible,
    evaluations,
    policies,
  };
}

export function selectNextTask(args) {
  return evaluateTasks(args).selected;
}

function parseArgs(argv) {
  const result = {};
  for (let index = 0; index < argv.length; index += 2) {
    const key = argv[index];
    if (!key?.startsWith('--') || !argv[index + 1]) throw new Error(`invalid arguments near ${key}`);
    result[key.slice(2)] = argv[index + 1];
  }
  for (const key of ['repo', 'policy-dir', 'ownership']) {
    if (!result[key]) throw new Error(`missing --${key}`);
  }
  return result;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const issues = JSON.parse(execFileSync('gh', [
    'issue', 'list', '--repo', args.repo, '--state', 'all', '--limit', '200',
    '--json', 'number,title,state,body,labels',
  ], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, env: process.env }));
  const ownership = JSON.parse(readFileSync(args.ownership, 'utf8'));
  const result = evaluateTasks({ issues, policyDir: args['policy-dir'], ownership });
  const selected = result.selected;
  const summary = selected
    ? `Selected #${selected.issue.number}: ${selected.issue.title}; ${result.eligible.length} eligible task(s) across ${result.evaluations.length} issue(s) and ${result.policies.size} policy(ies).`
    : `No eligible task across ${result.evaluations.length} issue(s) and ${result.policies.size} policy(ies).`;
  console.log(summary);
  if (args.output) {
    const safeSummary = summary.replace(/[\r\n%]+/g, ' ');
    appendFileSync(args.output, `issue=${selected?.issue.number ?? ''}\nsummary=${safeSummary}\n`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
