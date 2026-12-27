#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { validateTaskPolicy as validateStructuredTaskPolicy } from './import-chart-transcription.mjs';

const ephemeralPrefixes = ['.cache/', 'node_modules/', 'dist/', 'coverage/'];
const forbiddenSegments = new Set(['.cache', '.git', 'node_modules', 'dist', 'coverage']);
const forbiddenExtension = /\.(?:pdf|png|jpe?g|gif|webp|pyc)$/i;
const privateKeyPattern = /-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----/;
const secretAssignmentPattern = /(?:api[_-]?key|access[_-]?token|auth[_-]?token|secret|password)\s*[:=]\s*["'][^"'\n]{8,}["']/i;

export function parseArgs(argv) {
  const result = { cached: false, final: false };
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === '--cached') {
      result.cached = true;
    } else if (argument === '--final') {
      result.final = true;
    } else if (argument?.startsWith('--')) {
      const key = argument.slice(2);
      const value = argv[index + 1];
      if (!value) throw new Error(`missing value for ${argument}`);
      result[key] = value;
      index += 1;
    } else {
      throw new Error(`unexpected argument: ${argument}`);
    }
  }
  for (const key of ['repo', 'base', 'task', 'ownership']) {
    if (!result[key]) throw new Error(`missing --${key}`);
  }
  return result;
}

export function validateRelativePath(value, label) {
  if (typeof value !== 'string' || value.length === 0) {
    throw new Error(`${label} must be a non-empty relative path`);
  }
  if (value.includes('\\') || value.includes('\0') || value.startsWith('/') || path.posix.normalize(value) !== value) {
    throw new Error(`${label} is not a normalized relative path`);
  }
  if (value.split('/').includes('..')) throw new Error(`${label} contains path traversal`);
  return value;
}

export function assertSafeChangePath(value) {
  validateRelativePath(value, 'changed path');
  const segments = value.split('/');
  if (segments.some(segment => forbiddenSegments.has(segment))) {
    throw new Error(`changed path uses a forbidden directory: ${value}`);
  }
  if (forbiddenExtension.test(value)) throw new Error(`changed path is a raw artifact: ${value}`);
  if (/(?:^|\/)\.env(?:\.|$)/.test(value)) throw new Error(`changed path is sensitive: ${value}`);
}

function validateStringArray(value, label, { nonEmpty = false } = {}) {
  if (!Array.isArray(value) || value.some(item => typeof item !== 'string' || item.length === 0)) {
    throw new Error(`${label} must be an array of non-empty strings`);
  }
  if (nonEmpty && value.length === 0) throw new Error(`${label} must not be empty`);
  if (new Set(value).size !== value.length) throw new Error(`${label} contains duplicates`);
}

function validateSource(source, label) {
  if (!source || typeof source !== 'object' || Array.isArray(source)) throw new Error(`${label} must be an object`);
  if (typeof source.sourceId !== 'string' || source.sourceId.length === 0) {
    throw new Error(`${label}.sourceId must be a non-empty string`);
  }
  if (!Number.isInteger(source.pdfPage) || source.pdfPage < 1) {
    throw new Error(`${label}.pdfPage must be a positive integer`);
  }
  for (const [key, extension] of [['pdfPath', '.pdf'], ['imagePath', '.png'], ['ocrPath', '.txt']]) {
    const filePath = validateRelativePath(source[key], `${label}.${key}`);
    if (!filePath.startsWith('.cache/') || !filePath.endsWith(extension)) {
      throw new Error(`${label}.${key} must be an ephemeral .cache/${extension} path`);
    }
  }
  return source;
}

function validateSources(task) {
  const sources = [validateSource(task.source, 'task.source')];
  if (task.additionalSources !== undefined) {
    if (!Array.isArray(task.additionalSources) || task.additionalSources.length > 8) {
      throw new Error('task.additionalSources must be an array with at most 8 pages');
    }
    task.additionalSources.forEach((source, index) => {
      sources.push(validateSource(source, `task.additionalSources[${index}]`));
    });
  }
  const pages = new Set();
  const artifacts = new Set();
  for (const source of sources) {
    const page = `${source.sourceId}:${source.pdfPage}`;
    if (pages.has(page)) throw new Error(`duplicate task source page: ${page}`);
    pages.add(page);
    for (const key of ['imagePath', 'ocrPath']) {
      if (artifacts.has(source[key])) throw new Error(`duplicate task source artifact: ${source[key]}`);
      artifacts.add(source[key]);
    }
  }
  return sources;
}

export function validateTask(task, ownership) {
  if (!task || typeof task !== 'object' || Array.isArray(task)) throw new Error('task policy must be an object');
  const mode = task.mode ?? 'coding';
  if (!['coding', 'structured-data'].includes(mode)) throw new Error(`unsupported task mode: ${mode}`);
  if (!Number.isInteger(task.issue) || task.issue < 1) throw new Error('task issue must be a positive integer');
  if (typeof task.track !== 'string' || !Array.isArray(ownership[task.track])) {
    throw new Error(`task track is absent from ownership: ${task.track}`);
  }
  if (!Array.isArray(ownership.shared)) throw new Error('ownership.shared must be an array');
  const branchPrefix = `cna/${task.issue}-`;
  if (typeof task.branch !== 'string' || !task.branch.startsWith(branchPrefix) || !/^cna\/\d+-[a-z0-9-]+$/.test(task.branch)) {
    throw new Error(`task branch must match ${branchPrefix}<slug>`);
  }
  validateStringArray(task.allowedPaths, 'task.allowedPaths', { nonEmpty: true });
  validateStringArray(task.requiredPaths, 'task.requiredPaths');
  for (const filePath of [...task.allowedPaths, ...task.requiredPaths]) assertSafeChangePath(filePath);
  for (const filePath of task.requiredPaths) {
    if (!task.allowedPaths.includes(filePath)) throw new Error(`required path is not allowed: ${filePath}`);
  }
  validateStringArray(task.readPaths, 'task.readPaths', { nonEmpty: true });
  for (const filePath of task.readPaths) assertSafeChangePath(filePath);
  assertSafeChangePath(task.progressLog);
  if (typeof task.commitMessage !== 'string' || task.commitMessage.length === 0) {
    throw new Error('task.commitMessage must be a non-empty string');
  }
  if (typeof task.progressSummary !== 'string' || task.progressSummary.length === 0) {
    throw new Error('task.progressSummary must be a non-empty string');
  }
  validateSources(task);
  if (!task.requiredPatterns || typeof task.requiredPatterns !== 'object' || Array.isArray(task.requiredPatterns)) {
    throw new Error('task.requiredPatterns must be an object');
  }
  for (const [filePath, patterns] of Object.entries(task.requiredPatterns)) {
    if (!task.allowedPaths.includes(filePath)) throw new Error(`pattern path is not allowed: ${filePath}`);
    validateStringArray(patterns, `requiredPatterns.${filePath}`, { nonEmpty: true });
    for (const pattern of patterns) new RegExp(pattern);
  }
  if (mode === 'structured-data') validateStructuredTaskPolicy(task);
  return task;
}

export function matchesOwnership(filePath, track, ownership) {
  const prefixes = [...ownership.shared, ...ownership[track]];
  return prefixes.some(prefix => prefix.endsWith('/') ? filePath.startsWith(prefix) : filePath === prefix);
}

function git(repo, args) {
  return execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
}

function nonEmptyLines(value) {
  return value.split('\0').filter(Boolean);
}

export function changedPaths(repo, base, cached = false) {
  const tracked = cached
    ? nonEmptyLines(git(repo, ['diff', '--cached', '--name-only', '-z', '--no-renames', '--']))
    : nonEmptyLines(git(repo, ['diff', '--name-only', '-z', '--no-renames', base, '--']));
  if (cached) return [...new Set(tracked)].sort();
  const untracked = nonEmptyLines(git(repo, ['ls-files', '--others', '--exclude-standard', '-z']))
    .filter(filePath => !ephemeralPrefixes.some(prefix => filePath.startsWith(prefix)));
  return [...new Set([...tracked, ...untracked])].sort();
}

function changeContent(repo, filePath, cached) {
  if (cached) {
    try {
      return git(repo, ['show', `:${filePath}`]);
    } catch {
      return null;
    }
  }
  const absolute = path.join(repo, filePath);
  if (!existsSync(absolute)) return null;
  const content = readFileSync(absolute);
  if (content.length > 2_000_000) throw new Error(`changed file is too large to validate: ${filePath}`);
  return content.toString('utf8');
}

function secretLine(content) {
  const lines = content.split('\n');
  const index = lines.findIndex(line => privateKeyPattern.test(line) || secretAssignmentPattern.test(line));
  return index < 0 ? null : index + 1;
}

export function validateChanges({ repo, base, task, ownership, cached = false, final = false }) {
  validateTask(task, ownership);
  const paths = changedPaths(repo, base, cached);
  const errors = [];
  if (paths.length === 0) errors.push('no changed paths were found');
  const allowed = new Set(final ? [...task.allowedPaths, task.progressLog] : task.allowedPaths);
  for (const filePath of paths) {
    try {
      assertSafeChangePath(filePath);
    } catch (error) {
      errors.push(error.message);
      continue;
    }
    if (!allowed.has(filePath)) errors.push(`path is outside the task policy: ${filePath}`);
    if (!matchesOwnership(filePath, task.track, ownership)) {
      errors.push(`path is outside the ${task.track} track and shared ownership: ${filePath}`);
    }
  }
  for (const filePath of task.requiredPaths) {
    if (!paths.includes(filePath)) errors.push(`required path was not changed: ${filePath}`);
  }
  const contents = new Map();
  for (const filePath of paths) {
    if (!allowed.has(filePath)) continue;
    try {
      const content = changeContent(repo, filePath, cached);
      contents.set(filePath, content);
      if (content !== null) {
        const line = secretLine(content);
        if (line !== null) errors.push(`possible secret at ${filePath}:${line}`);
      }
    } catch (error) {
      errors.push(error.message);
    }
  }
  for (const [filePath, patterns] of Object.entries(task.requiredPatterns)) {
    const content = contents.get(filePath);
    if (content === null || content === undefined) {
      errors.push(`required content is unavailable: ${filePath}`);
      continue;
    }
    for (const pattern of patterns) {
      if (!new RegExp(pattern).test(content)) errors.push(`required pattern ${pattern} is missing from ${filePath}`);
    }
  }
  if (errors.length > 0) throw new Error(`Worker change validation failed:\n${errors.map(error => ` - ${error}`).join('\n')}`);
  return paths;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const task = JSON.parse(readFileSync(args.task, 'utf8'));
  const ownership = JSON.parse(readFileSync(args.ownership, 'utf8'));
  const paths = validateChanges({
    repo: path.resolve(args.repo),
    base: args.base,
    task,
    ownership,
    cached: args.cached,
    final: args.final,
  });
  console.log(`Validated ${paths.length} changed path(s) for issue #${task.issue} (${task.track}).`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
