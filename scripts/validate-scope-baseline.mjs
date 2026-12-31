#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { renderBaselineReport, validateBaseline } from './scope-baseline.mjs';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const baselinePath = path.resolve(
  repo,
  process.argv[2] ?? 'docs/scope-baseline.json',
);
const reportPath = baselinePath.replace(/\.json$/, '.md');

try {
  const baseline = JSON.parse(await readFile(baselinePath, 'utf8'));
  const issues = validateBaseline(baseline);
  const expectedReport = renderBaselineReport(baseline);
  const actualReport = await readFile(reportPath, 'utf8');
  if (actualReport !== expectedReport) {
    issues.push(`${path.relative(repo, reportPath)} is stale; run npm run scope:build`);
  }
  if (issues.length > 0) {
    console.error(issues.join('\n'));
    process.exitCode = 1;
  } else {
    console.log(
      `valid ${baseline.packages.length} packages across ${baseline.sections.length} rule sections and ${baseline.gates.length} gates`,
    );
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
