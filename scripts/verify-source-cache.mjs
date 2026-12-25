import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { open, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const cacheRoot = path.join(root, '.cache', 'cna-sources');
const manifest = JSON.parse(await readFile(path.join(root, 'docs', 'source-cache-manifest.json'), 'utf8'));

function cachePath(relative) {
  if (typeof relative !== 'string' || path.isAbsolute(relative)) {
    throw new TypeError(`invalid cache path ${String(relative)}`);
  }
  const resolved = path.resolve(root, relative);
  if (!resolved.startsWith(`${cacheRoot}${path.sep}`)) {
    throw new TypeError(`cache path escapes ${cacheRoot}: ${relative}`);
  }
  return resolved;
}

async function hashFile(filePath) {
  const digest = createHash('sha256');
  for await (const chunk of createReadStream(filePath)) {
    digest.update(chunk);
  }
  return digest.digest('hex');
}

async function verifyFile(relative, expectedBytes, expectedHash) {
  const filePath = cachePath(relative);
  try {
    const info = await stat(filePath);
    if (!info.isFile()) {
      throw new TypeError('not a file');
    }
    if (expectedBytes !== undefined && info.size !== expectedBytes) {
      throw new TypeError(`size ${info.size} does not match manifest ${expectedBytes}`);
    }
    if (expectedHash !== undefined && await hashFile(filePath) !== expectedHash) {
      throw new TypeError('SHA-256 mismatch');
    }
    return filePath;
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(`${relative}: ${detail}`, { cause: error });
  }
}

async function verifyPng(page) {
  const filePath = await verifyFile(page.image, page.imageBytes, page.imageSha256);
  const handle = await open(filePath, 'r');
  try {
    const info = await handle.stat();
    const header = Buffer.alloc(24);
    const tail = Buffer.alloc(12);
    await handle.read(header, 0, 24, 0);
    await handle.read(tail, 0, 12, info.size - 12);
    const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const iend = Buffer.from([0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);
    if (!header.subarray(0, 8).equals(signature) || !tail.equals(iend)) {
      throw new TypeError(`invalid PNG structure on page ${page.page}`);
    }
    if (header.readUInt32BE(16) !== page.imageWidth || header.readUInt32BE(20) !== page.imageHeight) {
      throw new TypeError(`PNG dimensions differ on page ${page.page}`);
    }
  } finally {
    await handle.close();
  }
}

function assertPageSequence(pages, expectedCount, label) {
  if (!Array.isArray(pages) || pages.length !== expectedCount) {
    throw new TypeError(`${label} page count does not match ${expectedCount}`);
  }
  pages.forEach((page, index) => {
    if (page.page !== index + 1) {
      throw new TypeError(`${label} page sequence mismatch at index ${index}`);
    }
  });
}

async function verifyComponent(component) {
  assertPageSequence(component.pages, component.pageCount, `component ${component.componentId}`);
  for (const page of component.pages) {
    await verifyPng(page);
    await verifyFile(page.text, page.textBytes, page.textSha256);
    if (page.ocrTextEmpty) {
      if (!page.requiresVisualTranscription) {
        throw new TypeError(`empty OCR page ${component.componentId}/${page.page} is not flagged for visual transcription`);
      }
    } else if (page.textBytes === 0) {
      throw new TypeError(`empty OCR text on ${component.componentId} page ${page.page}`);
    }
  }
  await verifyFile(component.ocr.transcript, undefined, component.ocr.transcriptSha256);
}

async function main() {
  if (manifest.format !== 'cna-source-cache-manifest-v1') {
    throw new TypeError('unsupported source cache manifest format');
  }
  assertPageSequence(manifest.rulebookPages, 192, 'rulebook');
  assertPageSequence(manifest.errataPages, 4, 'errata');
  const failures = [];
  async function section(label, check) {
    try {
      await check();
      console.log(`ok: ${label}`);
    } catch (error) {
      failures.push(`${label}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  await section('source PDFs', async () => {
    for (const source of manifest.sources) {
      await verifyFile(source.file, source.bytes, source.sha256);
    }
  });
  await section('rulebook pages', async () => {
    for (const page of manifest.rulebookPages) {
      await verifyPng(page);
      await verifyFile(page.text, page.textBytes, page.textSha256);
      if (page.ocrTextEmpty) {
        if (page.page !== 189 || page.textBytes !== 0 || !page.requiresVisualTranscription) {
          throw new TypeError(`unexpected empty OCR page ${page.page}`);
        }
      } else if (page.textBytes === 0) {
        throw new TypeError(`empty OCR text on page ${page.page}`);
      }
      if (page.tsv !== null) {
        const info = await stat(cachePath(page.tsv));
        if (info.size === 0) {
          throw new TypeError(`empty TSV on page ${page.page}`);
        }
      }
    }
  });
  await section('errata pages', async () => {
    for (const page of manifest.errataPages) {
      await verifyFile(page.text, page.textBytes, page.textSha256);
    }
  });
  await section('rulebook and errata transcripts', async () => {
    await verifyFile(manifest.ocr.rulebook.transcript, undefined, manifest.ocr.rulebook.transcriptSha256);
    await verifyFile(manifest.ocr.errata.transcript, undefined, manifest.ocr.errata.transcriptSha256);
  });
  for (const component of manifest.components ?? []) {
    await section(`component ${component.componentId}`, () => verifyComponent(component));
  }
  if (failures.length > 0) {
    for (const failure of failures) {
      console.error(`FAILED ${failure}`);
    }
    throw new Error(`${failures.length} cache section(s) failed verification`);
  }
  console.log(`Verified ${manifest.sources.length} source PDFs, ${manifest.rulebookPages.length} rulebook pages, ${manifest.errataPages.length} errata pages, ${manifest.components?.length ?? 0} components, and all OCR transcripts.`);
}

try {
  await main();
} catch (error) {
  console.error(`Source cache verification failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
}
