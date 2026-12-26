#!/usr/bin/env node
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const run = promisify(execFile);
const root = fileURLToPath(new URL('../', import.meta.url));
const manifestPath = path.join(root, 'docs', 'source-cache-manifest.json');
const chunkRoot = path.join(root, '.cache', 'cna-sources', 'rulebook-chunks');
const runtimeManifestPath = path.join(chunkRoot, 'manifest.json');
const verifiedSources = new Set();

async function runCommand(file, args) {
  return run(file, args, { maxBuffer: 16 * 1024 * 1024 });
}

async function readJson(filePath) {
  return JSON.parse(await readFile(filePath, 'utf8'));
}

export function deriveRulebookChunks(manifest) {
  const source = manifest.sources.find(entry => entry.sourceId === 'S1');
  if (!source) throw new Error('S1 is not registered in the source manifest');
  const chunks = [];
  for (const [index, page] of manifest.rulebookPages.entries()) {
    const expectedPage = index + 1;
    if (page.page !== expectedPage) {
      throw new Error(`rulebook page sequence breaks at ${page.page}; expected ${expectedPage}`);
    }
    const match = page.image.match(/pages-(\d{4})-(\d{4})/);
    if (!match) throw new Error(`rulebook page ${page.page} has no chunk range in ${page.image}`);
    const originalFirstPage = Number(match[1]);
    const originalLastPage = Number(match[2]);
    const chunkId = `pages-${match[1]}-${match[2]}`;
    const current = chunks.at(-1);
    if (current?.chunkId === chunkId) {
      if (page.page > current.originalLastPage) {
        throw new Error(`rulebook page ${page.page} exceeds ${chunkId}`);
      }
      continue;
    }
    if (page.page !== originalFirstPage) {
      throw new Error(`rulebook page ${page.page} does not start ${chunkId}`);
    }
    if (current && originalFirstPage !== current.originalLastPage + 1) {
      throw new Error(`${chunkId} is not contiguous with ${current.chunkId}`);
    }
    chunks.push({
      chunkId,
      originalFirstPage,
      originalLastPage,
      file: `.cache/cna-sources/rulebook-chunks/${chunkId}.pdf`,
    });
  }
  if (chunks.length === 0 || chunks[0].originalFirstPage !== 1) {
    throw new Error('rulebook chunks do not start at page 1');
  }
  if (chunks.at(-1).originalLastPage !== source.pageCount) {
    throw new Error('rulebook chunks do not cover the complete S1 page count');
  }
  return chunks;
}

export function parsePageRange(value) {
  const match = value.match(/^(\d+)(?:-(\d+))?$/);
  if (!match) throw new Error(`invalid page range "${value}"; use N or N-M`);
  const firstPage = Number(match[1]);
  const lastPage = Number(match[2] ?? match[1]);
  if (firstPage < 1 || lastPage < firstPage) {
    throw new Error(`invalid page range "${value}"`);
  }
  return { firstPage, lastPage };
}

export function selectChunks(chunks, firstPage, lastPage) {
  if (firstPage < 1 || lastPage < firstPage) throw new Error('invalid page selection');
  return chunks.flatMap(chunk => {
    const selectedFirstPage = Math.max(firstPage, chunk.originalFirstPage);
    const selectedLastPage = Math.min(lastPage, chunk.originalLastPage);
    if (selectedFirstPage > selectedLastPage) return [];
    return [{
      chunk,
      selectedFirstPage,
      selectedLastPage,
      localFirstPage: selectedFirstPage - chunk.originalFirstPage + 1,
      localLastPage: selectedLastPage - chunk.originalFirstPage + 1,
    }];
  });
}

export function chunkPageMap(chunk) {
  return Array.from(
    { length: chunk.originalLastPage - chunk.originalFirstPage + 1 },
    (_, index) => ({
      localPage: index + 1,
      originalPage: chunk.originalFirstPage + index,
    }),
  );
}

export function runtimeManifest(source, chunks) {
  return {
    format: 'cna-rulebook-chunks-v1',
    source: {
      sourceId: source.sourceId,
      url: source.url,
      file: source.file,
      sha256: source.sha256,
      bytes: source.bytes,
      pageCount: source.pageCount,
    },
    chunks: chunks.map(chunk => ({ ...chunk, pages: chunkPageMap(chunk) })),
  };
}

async function sha256File(filePath) {
  const digest = createHash('sha256');
  for await (const chunk of createReadStream(filePath)) digest.update(chunk);
  return digest.digest('hex');
}

async function pageCount(pdfPath) {
  const { stdout } = await runCommand('pdfinfo', [pdfPath]);
  const match = stdout.match(/^Pages:\s+(\d+)/m);
  if (!match) throw new Error(`no page count for ${pdfPath}`);
  return Number(match[1]);
}

async function verifySource(source) {
  if (verifiedSources.has(source.sha256)) return;
  const sourcePath = path.join(root, source.file);
  if (!existsSync(sourcePath)) {
    throw new Error(`missing ${source.sourceId} at ${source.file}; run npm run cache:fetch -- --only ${source.sourceId}`);
  }
  const hash = await sha256File(sourcePath);
  if (hash !== source.sha256) throw new Error(`${source.sourceId} failed SHA-256 verification`);
  verifiedSources.add(source.sha256);
}

async function writeRuntime(source, chunks) {
  await mkdir(chunkRoot, { recursive: true });
  await writeFile(runtimeManifestPath, `${JSON.stringify(runtimeManifest(source, chunks), null, 2)}\n`);
}

async function buildChunk(source, selection) {
  const { chunk } = selection;
  await verifySource(source);
  await mkdir(chunkRoot, { recursive: true });
  const temporaryDirectory = await mkdtemp(path.join(chunkRoot, 'tmp-'));
  const temporaryTarget = path.join(chunkRoot, `.${chunk.chunkId}.${process.pid}.tmp.pdf`);
  const target = path.join(root, chunk.file);
  try {
    const pattern = path.join(temporaryDirectory, 'page-%d.pdf');
    await runCommand('pdfseparate', [
      '-f', String(chunk.originalFirstPage),
      '-l', String(chunk.originalLastPage),
      path.join(root, source.file),
      pattern,
    ]);
    const pages = Array.from(
      { length: chunk.originalLastPage - chunk.originalFirstPage + 1 },
      (_, index) => path.join(temporaryDirectory, `page-${chunk.originalFirstPage + index}.pdf`),
    );
    await rm(temporaryTarget, { force: true });
    await runCommand('pdfunite', [...pages, temporaryTarget]);
    const expectedPages = chunk.originalLastPage - chunk.originalFirstPage + 1;
    const actualPages = await pageCount(temporaryTarget);
    if (actualPages !== expectedPages) {
      throw new Error(`${chunk.chunkId} has ${actualPages} pages; expected ${expectedPages}`);
    }
    const info = await stat(temporaryTarget);
    const entry = {
      ...chunk,
      sha256: await sha256File(temporaryTarget),
      bytes: info.size,
      pageCount: actualPages,
    };
    await rename(temporaryTarget, target);
    return entry;
  } finally {
    await rm(temporaryTarget, { force: true });
    await rm(temporaryDirectory, { recursive: true, force: true });
  }
}

async function ensureChunk(source, selection, runtime) {
  const { chunk } = selection;
  const target = path.join(root, chunk.file);
  const existing = runtime.chunks.find(entry => entry.chunkId === chunk.chunkId);
  if (existing && existsSync(target)) {
    const info = await stat(target);
    if (
      info.size === existing.bytes
      && await sha256File(target) === existing.sha256
      && await pageCount(target) === existing.pageCount
    ) {
      return existing;
    }
  }
  const entry = await buildChunk(source, selection);
  runtime.chunks = [
    ...runtime.chunks.filter(item => item.chunkId !== chunk.chunkId),
    entry,
  ].sort((left, right) => left.originalFirstPage - right.originalFirstPage);
  await writeRuntime(source, runtime.chunks);
  return entry;
}

export async function ensurePages(firstPage, lastPage) {
  const manifest = await readJson(manifestPath);
  const source = manifest.sources.find(entry => entry.sourceId === 'S1');
  const selections = selectChunks(deriveRulebookChunks(manifest), firstPage, lastPage);
  if (selections.length === 0) throw new Error(`pages ${firstPage}-${lastPage} are outside S1`);
  let runtime = existsSync(runtimeManifestPath)
    ? await readJson(runtimeManifestPath)
    : runtimeManifest(source, []);
  if (runtime.source.sha256 !== source.sha256) runtime = runtimeManifest(source, []);
  const entries = [];
  for (const selection of selections) {
    entries.push(await ensureChunk(source, selection, runtime));
  }
  return entries;
}

export function resolveRenderOutput(output) {
  const resolved = path.resolve(root, output);
  const relative = path.relative(root, resolved);
  const outsideRepository = relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative);
  const insideRepository = !outsideRepository;
  if (
    insideRepository
    && relative !== '.cache/cna-sources'
    && !relative.startsWith(`.cache/cna-sources${path.sep}`)
  ) {
    throw new Error('render output must be outside the repository or inside .cache/cna-sources');
  }
  return resolved;
}

export async function renderPages(firstPage, lastPage, dpi, output) {
  if (!Number.isInteger(dpi) || dpi < 1 || dpi > 150) {
    throw new Error('render DPI must be an integer from 1 to 150');
  }
  const manifest = await readJson(manifestPath);
  const selections = selectChunks(deriveRulebookChunks(manifest), firstPage, lastPage);
  const entries = await ensurePages(firstPage, lastPage);
  const outputDirectory = resolveRenderOutput(output);
  const results = [];
  for (const selection of selections) {
    const entry = entries.find(item => item.chunkId === selection.chunk.chunkId);
    const outputPrefix = path.join(outputDirectory, selection.chunk.chunkId);
    await mkdir(path.dirname(outputPrefix), { recursive: true });
    const pdfPath = path.join(root, entry.file);
    await runCommand('pdftoppm', [
      '-f', String(selection.localFirstPage),
      '-l', String(selection.localLastPage),
      '-r', String(dpi),
      '-png',
      pdfPath,
      outputPrefix,
    ]);
    results.push({
      chunkId: selection.chunk.chunkId,
      pdf: entry.file,
      sha256: entry.sha256,
      originalFirstPage: selection.selectedFirstPage,
      originalLastPage: selection.selectedLastPage,
      localFirstPage: selection.localFirstPage,
      localLastPage: selection.localLastPage,
      dpi,
      outputPrefix,
    });
  }
  return results;
}

async function main() {
  const [command, ...rest] = process.argv.slice(2);
  const args = {};
  for (let index = 0; index < rest.length; index += 1) {
    if (rest[index].startsWith('--')) {
      args[rest[index].slice(2)] = rest[index + 1]?.startsWith('--') ? true : rest[++index];
    }
  }
  if (command !== 'ensure' && command !== 'render') {
    throw new Error('usage: node scripts/rulebook-chunks.mjs ensure --pages N-M | render --pages N-M [--dpi 150] [--out /tmp/cna-s1]');
  }
  if (typeof args.pages !== 'string') throw new Error('--pages is required');
  const { firstPage, lastPage } = parsePageRange(args.pages);
  if (command === 'ensure') {
    console.log(JSON.stringify(await ensurePages(firstPage, lastPage), null, 2));
    return;
  }
  const dpi = Number(args.dpi ?? 150);
  const output = typeof args.out === 'string' ? args.out : '/tmp/cna-s1';
  console.log(JSON.stringify(await renderPages(firstPage, lastPage, dpi, output), null, 2));
}

const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : null;
if (invokedPath === fileURLToPath(import.meta.url)) await main();
