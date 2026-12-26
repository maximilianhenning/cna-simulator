#!/usr/bin/env node
// Builds, fetches, and merges the local OCR cache for the CNA source PDFs
// (S1/S2 derived page sets, S4 addenda, and the S6 split component scans).
// Raw PDFs, page images, and OCR transcripts stay in the untracked .cache/ tree;
// only hashes, sizes, and dimensions are merged into docs/source-cache-manifest.json.
//
// Usage:
//   node scripts/build-component-cache.mjs fetch [--only <sourceId>]
//   node scripts/build-component-cache.mjs ocr [--budget-ms 480000] [--only <componentId>]
//   node scripts/build-component-cache.mjs merge
//   node scripts/build-component-cache.mjs rebuild-derived [--budget-ms 480000] [--workers 2]
//
// Requires: pdftoppm/pdfinfo (poppler-utils), tesseract 5.x with eng data, and curl.
// The ocr and rebuild-derived commands are resumable: finished pages are skipped on re-run.
// fetch restores the source PDFs registered in the manifest (all of them, or a single
// one with --only <sourceId>) and verifies each SHA-256 against the pinned manifest.

import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const run = promisify(execFile);
// Tesseract's OpenMP threads spin-wait and starve each other when several
// instances run concurrently, so cap each process to one thread.
const env = { ...process.env, OMP_THREAD_LIMIT: '1' };
const root = fileURLToPath(new URL('../', import.meta.url));
const cacheRoot = path.join(root, '.cache', 'cna-sources');
const buildRoot = path.join(cacheRoot, 'build');
const manifestPath = path.join(root, 'docs', 'source-cache-manifest.json');
const DPI = 200;
const ENGINE = 'tesseract 5.5.0';
const WORKERS = 4;

const COMPONENTS = [
  { componentId: 'land-rules', sourceId: 'S6.1', label: 'Land Game Rules (split component scan)', file: 'CNA_LandGameRules.pdf', url: 'https://www.spigames.net/PDFv10/CNA_LandGameRules.pdf', visual: false },
  { componentId: 'air-rules', sourceId: 'S6.2', label: 'Air and Logistics Game Rules (split component scan)', file: 'CNA_AirGameRules.pdf', url: 'https://www.spigames.net/PDFv10/CNA_AirGameRules.pdf', visual: false },
  { componentId: 'scenarios', sourceId: 'S6.3', label: 'Scenario Groups (split component scan)', file: 'CNA_Scenarios_DupFromAirRules.pdf', url: 'https://www.spigames.net/PDFv10/CNA_Scenarios_DupFromAirRules.pdf', visual: false },
  { componentId: 'charts-both-players', sourceId: 'S6.4', label: 'Charts and Tables Common to Both Players (split component scan)', file: 'CNA_ChartsBothPlayers.pdf', url: 'https://www.spigames.net/PDFv10/CNA_ChartsBothPlayers.pdf', visual: false },
  { componentId: 'charts-commonwealth', sourceId: 'S6.5', label: 'Commonwealth Charts (split component scan)', file: 'CNA_ChartsCWPlayer.pdf', url: 'https://www.spigames.net/PDFv10/CNA_ChartsCWPlayer.pdf', visual: false },
  { componentId: 'charts-axis', sourceId: 'S6.6', label: 'Axis Charts (split component scan)', file: 'CNA_ChartsAxisPlayer.pdf', url: 'https://www.spigames.net/PDFv10/CNA_ChartsAxisPlayer.pdf', visual: false },
  { componentId: 'log-sheets', sourceId: 'S6.7', label: 'Log and Control Sheets (split component scan)', file: 'CNA_Charts_LogSheets.pdf', url: 'https://www.spigames.net/PDFv10/CNA_Charts_LogSheets.pdf', visual: true },
  { componentId: 'log-sheets-one-per-page', sourceId: 'S6.8', label: 'Log Sheets One per Page (split component scan)', file: 'CNALogs1PersPage.pdf', url: 'https://www.spigames.net/PDFv12/CNALogs1PersPage.pdf', visual: false },
  { componentId: 'counters', sourceId: 'S6.9', label: 'Counter Sections (split component scan)', file: 'CNA_Counters.pdf', url: 'https://www.spigames.net/PDFv10/CNA_Counters.pdf', visual: true },
  { componentId: 'maps', sourceId: 'S6.10', label: 'Map Sections (split component scan)', file: 'CNA_Maps.pdf', url: 'https://www.spigames.net/PDFv10/CNA_Maps.pdf', visual: true },
  { componentId: 'addenda-sep-1979', sourceId: 'S4', label: 'Complete September 1979 Addenda', file: 'CNA_Addenda_Sep79.pdf', pdfDir: '', url: 'https://grognard.com/scans/CNA%20Addenda%20Sep%2079.pdf', visual: false },
];

const S6_WARNING = 'Split component scans (S6) divide the same original printing into separate files; they serve as duplicate-printing cross-checks, not errata-integrated editions.';
const S6_LOG_SHEETS_WARNING = 'S6.7 composite log-sheet pages mix scan orientations within one page (the top half is upside down), so their OCR text is partially garbled and the pages are flagged for visual transcription; the S6.8 one-per-page variant is upright and preferred for reading.';

function rel(absolute) {
  return path.relative(root, absolute).split(path.sep).join('/');
}

async function sha256File(filePath) {
  const digest = createHash('sha256');
  digest.update(await readFile(filePath));
  return digest.digest('hex');
}

function pngDimensions(buffer) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (buffer.length < 24 || !buffer.subarray(0, 8).equals(signature)) {
    throw new TypeError('invalid PNG header');
  }
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

async function pageCount(pdfPath) {
  const { stdout } = await run('pdfinfo', [pdfPath]);
  const match = stdout.match(/^Pages:\s+(\d+)/m);
  if (!match) throw new Error(`no page count for ${pdfPath}`);
  return Number(match[1]);
}

function componentPdfPath(component) {
  return path.join(cacheRoot, component.pdfDir ?? 'components', component.file);
}

function componentDirs(component) {
  const base = path.join(cacheRoot, 'ocr', 'components', component.componentId);
  return {
    base,
    images: path.join(base, 'images'),
    text: path.join(base, 'text'),
    transcript: path.join(base, 'transcript.md'),
  };
}

function fragmentPath(component) {
  return path.join(buildRoot, `${component.componentId}.json`);
}

async function loadFragment(component) {
  const file = fragmentPath(component);
  if (!existsSync(file)) return { pages: {} };
  return JSON.parse(await readFile(file, 'utf8'));
}

async function saveFragment(component, fragment) {
  await mkdir(buildRoot, { recursive: true });
  await writeFile(fragmentPath(component), `${JSON.stringify(fragment, null, 2)}\n`);
}

async function processPage(component, pageNumber) {
  const pdfPath = componentPdfPath(component);
  const dirs = componentDirs(component);
  const prefix = path.join(dirs.images, `page-${String(pageNumber).padStart(4, '0')}`);
  const imagePath = `${prefix}.png`;
  const textPath = path.join(dirs.text, `page-${String(pageNumber).padStart(4, '0')}.txt`);
  await run('pdftoppm', ['-f', String(pageNumber), '-l', String(pageNumber), '-r', String(DPI), '-png', '-singlefile', pdfPath, prefix], { maxBuffer: 16 * 1024 * 1024, env });
  const image = await readFile(imagePath);
  const { width, height } = pngDimensions(image);
  let ocrText = '';
  try {
    const { stdout } = await run('tesseract', [imagePath, 'stdout', '-l', 'eng'], { maxBuffer: 64 * 1024 * 1024, env });
    ocrText = stdout;
  } catch (error) {
    // Tesseract exits non-zero on some image-only pages; keep any partial stdout.
    ocrText = error.stdout ?? '';
  }
  const empty = ocrText.trim().length === 0;
  await writeFile(textPath, empty ? '' : ocrText);
  const textInfo = await stat(textPath);
  const imageInfo = await stat(imagePath);
  return {
    page: pageNumber,
    image: rel(imagePath),
    imageSha256: createHash('sha256').update(image).digest('hex'),
    imageBytes: imageInfo.size,
    imageWidth: width,
    imageHeight: height,
    text: rel(textPath),
    textSha256: await sha256File(textPath),
    textBytes: textInfo.size,
    ocrTextEmpty: empty,
    requiresVisualTranscription: component.visual || empty,
  };
}

async function buildTranscript(component, pages) {
  const dirs = componentDirs(component);
  const lines = [
    `# CNA component OCR transcript — ${component.label}`,
    '',
    `Source: ${component.url}`,
    `Engine: ${ENGINE} (eng), page images rendered at ${DPI} DPI with pdftoppm.`,
    'OCR is untrusted until checked against the page image. Raw cache files must not be committed.',
    '',
  ];
  for (const page of pages) {
    lines.push(`## Page ${page.page}`, '');
    const text = await readFile(path.join(root, page.text), 'utf8');
    if (text.length > 0) lines.push(text.replace(/\s+$/, ''), '');
    else lines.push('(no OCR text; requires visual transcription)', '');
  }
  const content = `${lines.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd()}\n`;
  await writeFile(dirs.transcript, content);
  return { transcript: rel(dirs.transcript), transcriptSha256: createHash('sha256').update(content).digest('hex') };
}

async function ocrCommand(args) {
  const budgetMs = Number(args['budget-ms'] ?? 480000);
  const only = args.only;
  const started = Date.now();
  const selected = COMPONENTS.filter(component => !only || component.componentId === only);
  for (const component of selected) {
    const pdfPath = componentPdfPath(component);
    if (!existsSync(pdfPath)) {
      console.log(`SKIP ${component.componentId}: missing PDF ${component.file}`);
      continue;
    }
    const dirs = componentDirs(component);
    await mkdir(dirs.images, { recursive: true });
    await mkdir(dirs.text, { recursive: true });
    const total = await pageCount(pdfPath);
    const fragment = await loadFragment(component);
    const queue = [];
    for (let page = 1; page <= total; page += 1) {
      const done = fragment.pages[page];
      if (done && existsSync(path.join(root, done.image)) && existsSync(path.join(root, done.text))) continue;
      queue.push(page);
    }
    console.log(`${component.componentId}: ${total - queue.length}/${total} pages cached, ${queue.length} to process`);
    let cursor = 0;
    const worker = async () => {
      while (cursor < queue.length) {
        if (Date.now() - started > budgetMs) return;
        const page = queue[cursor];
        cursor += 1;
        try {
          fragment.pages[page] = await processPage(component, page);
          await saveFragment(component, fragment);
          console.log(`  ${component.componentId} page ${page}/${total} done`);
        } catch (error) {
          console.error(`  ${component.componentId} page ${page} FAILED: ${error.message}`);
        }
      }
    };
    await Promise.all(Array.from({ length: WORKERS }, worker));
    const pages = Object.values(fragment.pages).sort((a, b) => a.page - b.page);
    if (pages.length === total) {
      const transcript = await buildTranscript(component, pages);
      fragment.transcript = transcript;
      await saveFragment(component, fragment);
      console.log(`${component.componentId}: COMPLETE (${total} pages, transcript written)`);
    } else {
      console.log(`${component.componentId}: paused at ${pages.length}/${total} pages (budget reached); re-run to resume`);
      return;
    }
    if (Date.now() - started > budgetMs) {
      console.log('budget reached; re-run to continue with remaining components');
      return;
    }
  }
}

async function mergeCommand() {
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  manifest.sources ??= [];
  manifest.components ??= [];
  manifest.warnings ??= [];
  if (!manifest.warnings.includes(S6_WARNING)) manifest.warnings.push(S6_WARNING);
  if (!manifest.warnings.includes(S6_LOG_SHEETS_WARNING)) manifest.warnings.push(S6_LOG_SHEETS_WARNING);
  for (const component of COMPONENTS) {
    const fragmentFile = fragmentPath(component);
    if (!existsSync(fragmentFile)) throw new Error(`missing build fragment for ${component.componentId}; run the ocr command first`);
    const fragment = JSON.parse(await readFile(fragmentFile, 'utf8'));
    const pdfPath = componentPdfPath(component);
    const pages = Object.values(fragment.pages ?? {}).sort((a, b) => a.page - b.page);
    const total = await pageCount(pdfPath);
    if (pages.length !== total || pages.some((page, index) => page.page !== index + 1)) {
      throw new Error(`${component.componentId}: fragment has ${pages.length}/${total} pages; finish the ocr command first`);
    }
    if (!fragment.transcript) throw new Error(`${component.componentId}: transcript missing; re-run the ocr command`);
    const pdfInfo = await stat(pdfPath);
    const source = {
      sourceId: component.sourceId,
      url: component.url,
      file: rel(pdfPath),
      sha256: await sha256File(pdfPath),
      bytes: pdfInfo.size,
      pageCount: total,
    };
    const existingSource = manifest.sources.findIndex(entry => entry.sourceId === source.sourceId);
    if (existingSource === -1) manifest.sources.push(source);
    else manifest.sources[existingSource] = source;
    const entry = {
      componentId: component.componentId,
      sourceId: component.sourceId,
      label: component.label,
      pageCount: total,
      ocr: { engine: ENGINE, language: 'eng', renderDpi: DPI, transcript: fragment.transcript.transcript, transcriptSha256: fragment.transcript.transcriptSha256 },
      pages,
    };
    const existingComponent = manifest.components.findIndex(item => item.componentId === entry.componentId);
    if (existingComponent === -1) manifest.components.push(entry);
    else manifest.components[existingComponent] = entry;
    console.log(`merged ${component.componentId} (${total} pages, ${source.sourceId})`);
  }
  await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log('manifest updated');
}

async function fetchCommand(args) {
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  const only = args.only;
  if ('only' in args && typeof only !== 'string') {
    throw new Error('fetch --only requires a sourceId value, e.g. --only S6.10');
  }
  const selected = manifest.sources.filter(source => !only || source.sourceId === only);
  if (selected.length === 0) {
    throw new Error(`unknown sourceId "${only}"; registered sources: ${manifest.sources.map(source => source.sourceId).join(', ')}`);
  }
  for (const source of selected) {
    const target = path.join(root, source.file);
    if (existsSync(target)) {
      const hash = await sha256File(target);
      if (hash === source.sha256) {
        console.log(`ok: ${source.sourceId} already cached and verified`);
        continue;
      }
      console.log(`${source.sourceId}: cached file hash mismatch; re-downloading`);
    }
    await mkdir(path.dirname(target), { recursive: true });
    await run('curl', ['-sL', '--retry', '3', '--max-time', '540', '-o', target, source.url], { maxBuffer: 16 * 1024 * 1024 });
    const hash = await sha256File(target);
    const info = await stat(target);
    if (hash !== source.sha256 || info.size !== source.bytes) {
      throw new Error(`${source.sourceId}: downloaded file from ${source.url} failed SHA-256/size verification`);
    }
    console.log(`ok: ${source.sourceId} downloaded and verified (${info.size} bytes)`);
  }
}

const DERIVED_REBUILD_WARNING = 'S1/S2 derived OCR cache regenerated 2026-12-25 with tesseract 5.5.0 at uniform 200 DPI after a sandbox wipe; derived-file hashes were re-registered (source PDF SHA-256 values unchanged and still pinned). The original mixed-DPI images, TSV coordinate outputs, and ocr_document errata markdown were not reproduced.';

async function processDerivedPage(pdfPath, pageNumber, entry, withImages, tmpDir) {
  const imagePath = withImages ? path.join(root, entry.image) : path.join(tmpDir, `page-${String(pageNumber).padStart(4, '0')}.png`);
  const prefix = imagePath.replace(/\.png$/, '');
  await mkdir(path.dirname(imagePath), { recursive: true });
  await run('pdftoppm', ['-f', String(pageNumber), '-l', String(pageNumber), '-r', String(DPI), '-png', '-singlefile', pdfPath, prefix], { maxBuffer: 16 * 1024 * 1024, env });
  let ocrText = '';
  try {
    const { stdout } = await run('tesseract', [imagePath, 'stdout', '-l', 'eng'], { maxBuffer: 64 * 1024 * 1024, env });
    ocrText = stdout;
  } catch (error) {
    ocrText = error.stdout ?? '';
  }
  const empty = ocrText.trim().length === 0;
  const textPath = path.join(root, entry.text);
  await mkdir(path.dirname(textPath), { recursive: true });
  await writeFile(textPath, empty ? '' : ocrText);
  const textInfo = await stat(textPath);
  const updated = { ...entry, textSha256: await sha256File(textPath), textBytes: textInfo.size };
  if (withImages) {
    const image = await readFile(imagePath);
    const { width, height } = pngDimensions(image);
    const imageInfo = await stat(imagePath);
    Object.assign(updated, {
      imageSha256: createHash('sha256').update(image).digest('hex'),
      imageBytes: imageInfo.size,
      imageWidth: width,
      imageHeight: height,
      tsv: null,
      ocrTextEmpty: empty,
      requiresVisualTranscription: entry.requiresVisualTranscription || empty,
    });
  } else {
    await rm(imagePath, { force: true });
  }
  return updated;
}

async function rebuildPageSet(options) {
  const { manifest, pagesKey, pdfPath, fragmentName, withImages, ocrKey, sourceUrl, label, budgetMs, workers, started } = options;
  const entries = manifest[pagesKey];
  const fragmentFile = path.join(buildRoot, `${fragmentName}.json`);
  const fragment = existsSync(fragmentFile) ? JSON.parse(await readFile(fragmentFile, 'utf8')) : { pages: {} };
  const tmpDir = path.join(buildRoot, 'tmp');
  const queue = [];
  for (const entry of entries) {
    const done = fragment.pages[entry.page];
    const filesExist = done && existsSync(path.join(root, done.text)) && (!withImages || existsSync(path.join(root, done.image)));
    if (!filesExist) queue.push(entry.page);
  }
  console.log(`${pagesKey}: ${entries.length - queue.length}/${entries.length} pages cached, ${queue.length} to process`);
  if (queue.length === 0 && fragment.complete) {
    console.log(`${pagesKey}: already complete`);
    return true;
  }
  let cursor = 0;
  const worker = async () => {
    while (cursor < queue.length) {
      if (Date.now() - started > budgetMs) return;
      const pageNumber = queue[cursor];
      cursor += 1;
      const entry = entries.find(item => item.page === pageNumber);
      try {
        fragment.pages[pageNumber] = await processDerivedPage(pdfPath, pageNumber, entry, withImages, tmpDir);
        await mkdir(buildRoot, { recursive: true });
        await writeFile(fragmentFile, `${JSON.stringify(fragment, null, 2)}\n`);
        console.log(`  ${pagesKey} page ${pageNumber}/${entries.length} done`);
      } catch (error) {
        console.error(`  ${pagesKey} page ${pageNumber} FAILED: ${error.message}`);
      }
    }
  };
  await Promise.all(Array.from({ length: workers }, worker));
  const done = Object.values(fragment.pages).sort((a, b) => a.page - b.page);
  if (done.length !== entries.length) {
    console.log(`${pagesKey}: paused at ${done.length}/${entries.length} pages (budget reached); re-run to resume`);
    return false;
  }
  manifest[pagesKey] = done;
  const transcriptPath = manifest.ocr[ocrKey].transcript;
  const lines = [
    `# CNA OCR transcript — ${label}`,
    '',
    `Source: ${sourceUrl}`,
    `Engine: ${ENGINE} (eng), page images rendered at ${DPI} DPI with pdftoppm.`,
    'OCR is untrusted until checked against the page image. Raw cache files must not be committed.',
    '',
  ];
  for (const page of done) {
    lines.push(`## Page ${page.page}`, '');
    const text = await readFile(path.join(root, page.text), 'utf8');
    if (text.length > 0) lines.push(text.replace(/\s+$/, ''), '');
    else lines.push('(no OCR text; requires visual transcription)', '');
  }
  const content = `${lines.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd()}\n`;
  await mkdir(path.dirname(path.join(root, transcriptPath)), { recursive: true });
  await writeFile(path.join(root, transcriptPath), content);
  manifest.ocr[ocrKey] = {
    engine: ENGINE,
    language: 'eng',
    renderDpi: DPI,
    transcript: transcriptPath,
    transcriptSha256: createHash('sha256').update(content).digest('hex'),
    lastRebuilt: '2026-12-25',
  };
  fragment.complete = true;
  await writeFile(fragmentFile, `${JSON.stringify(fragment, null, 2)}\n`);
  console.log(`${pagesKey}: COMPLETE (${done.length} pages, transcript written)`);
  return true;
}

async function rebuildDerivedCommand(args) {
  const budgetMs = Number(args['budget-ms'] ?? 480000);
  const workers = Number(args.workers ?? 2);
  const started = Date.now();
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  const rulebookSource = manifest.sources.find(source => source.sourceId === 'S1');
  const errataSource = manifest.sources.find(source => source.sourceId === 'S2');
  const rulebookDone = await rebuildPageSet({
    manifest, pagesKey: 'rulebookPages', pdfPath: path.join(root, rulebookSource.file), fragmentName: 'derived-rulebook',
    withImages: true, ocrKey: 'rulebook', sourceUrl: rulebookSource.url, label: 'S1 original rulebook and components',
    budgetMs, workers, started,
  });
  if (!rulebookDone) {
    await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
    return;
  }
  const errataDone = await rebuildPageSet({
    manifest, pagesKey: 'errataPages', pdfPath: path.join(root, errataSource.file), fragmentName: 'derived-errata',
    withImages: false, ocrKey: 'errata', sourceUrl: errataSource.url, label: 'S2 September 1979 errata',
    budgetMs, workers, started,
  });
  if (!errataDone) {
    await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
    return;
  }
  if (!manifest.warnings.includes(DERIVED_REBUILD_WARNING)) manifest.warnings.push(DERIVED_REBUILD_WARNING);
  await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log('derived cache rebuild complete; manifest updated');
}

const [command, ...rest] = process.argv.slice(2);
const args = {};
for (let index = 0; index < rest.length; index += 1) {
  if (rest[index].startsWith('--')) args[rest[index].slice(2)] = rest[index + 1]?.startsWith('--') ? true : rest[++index];
}
if (command === 'fetch') await fetchCommand(args);
else if (command === 'ocr') await ocrCommand(args);
else if (command === 'merge') await mergeCommand();
else if (command === 'rebuild-derived') await rebuildDerivedCommand(args);
else {
  console.error('usage: node scripts/build-component-cache.mjs fetch [--only sourceId] | ocr [--budget-ms N] [--only id] | merge | rebuild-derived [--budget-ms N] [--workers N]');
  process.exitCode = 1;
}
