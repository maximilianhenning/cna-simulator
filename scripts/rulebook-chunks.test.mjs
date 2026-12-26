import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import {
  chunkPageMap,
  deriveRulebookChunks,
  parsePageRange,
  runtimeManifest,
  selectChunks,
  resolveRenderOutput,
} from './rulebook-chunks.mjs';

const manifest = JSON.parse(
  await readFile(new URL('../docs/source-cache-manifest.json', import.meta.url), 'utf8'),
);

test('rulebook chunks reuse the complete manifest page ranges', () => {
  const chunks = deriveRulebookChunks(manifest);
  assert.equal(chunks.length, 18);
  assert.equal(chunks[0].originalFirstPage, 1);
  assert.equal(chunks.at(-1).originalLastPage, 192);
  assert.deepEqual(
    chunks.find(chunk => chunk.chunkId === 'pages-0169-0180'),
    {
      chunkId: 'pages-0169-0180',
      originalFirstPage: 169,
      originalLastPage: 180,
      file: '.cache/cna-sources/rulebook-chunks/pages-0169-0180.pdf',
    },
  );
  for (const [index, chunk] of chunks.entries()) {
    assert.equal(chunk.originalLastPage >= chunk.originalFirstPage, true);
    if (index > 0) {
      assert.equal(chunk.originalFirstPage, chunks[index - 1].originalLastPage + 1);
    }
    assert.ok(chunk.file.startsWith('.cache/cna-sources/rulebook-chunks/'));
    assert.equal(chunkPageMap(chunk).length, chunk.originalLastPage - chunk.originalFirstPage + 1);
  }
});

test('formation chart pages map to their chunk-local pages', () => {
  const chunks = deriveRulebookChunks(manifest);
  const selections = selectChunks(chunks, 173, 175);
  assert.equal(selections.length, 1);
  assert.equal(selections[0].chunk.chunkId, 'pages-0169-0180');
  assert.equal(selections[0].selectedFirstPage, 173);
  assert.equal(selections[0].selectedLastPage, 175);
  assert.equal(selections[0].localFirstPage, 5);
  assert.equal(selections[0].localLastPage, 7);
});

test('selections spanning ranges preserve every original page', () => {
  const chunks = deriveRulebookChunks(manifest);
  const selections = selectChunks(chunks, 168, 181);
  assert.deepEqual(
    selections.map(selection => ({
      chunkId: selection.chunk.chunkId,
      first: selection.selectedFirstPage,
      last: selection.selectedLastPage,
      localFirst: selection.localFirstPage,
      localLast: selection.localLastPage,
    })),
    [
      { chunkId: 'pages-0157-0168', first: 168, last: 168, localFirst: 12, localLast: 12 },
      { chunkId: 'pages-0169-0180', first: 169, last: 180, localFirst: 1, localLast: 12 },
      { chunkId: 'pages-0181-0186', first: 181, last: 181, localFirst: 1, localLast: 1 },
    ],
  );
});

test('page range parsing rejects invalid input', () => {
  assert.deepEqual(parsePageRange('173'), { firstPage: 173, lastPage: 173 });
  assert.deepEqual(parsePageRange('173-175'), { firstPage: 173, lastPage: 175 });
  assert.throws(() => parsePageRange('175-173'), /invalid page range/);
  assert.throws(() => parsePageRange('0'), /invalid page range/);
  assert.throws(() => parsePageRange('abc'), /invalid page range/);
  assert.deepEqual(selectChunks([], 1, 1), []);
});

test('runtime manifest records source and chunk hashes with original-page mapping', () => {
  const source = manifest.sources.find(entry => entry.sourceId === 'S1');
  const chunk = {
    ...deriveRulebookChunks(manifest).find(entry => entry.chunkId === 'pages-0169-0180'),
    sha256: 'chunk-hash',
    bytes: 12345,
    pageCount: 12,
  };
  const runtime = runtimeManifest(source, [chunk]);
  assert.equal(runtime.format, 'cna-rulebook-chunks-v1');
  assert.equal(runtime.source.sha256, source.sha256);
  assert.equal(runtime.chunks[0].sha256, 'chunk-hash');
  assert.equal(runtime.chunks[0].bytes, 12345);
  assert.deepEqual(runtime.chunks[0].pages[4], { localPage: 5, originalPage: 173 });
  assert.deepEqual(runtime.chunks[0].pages[6], { localPage: 7, originalPage: 175 });
});

test('render output cannot place scans in tracked repository paths', () => {
  assert.equal(resolveRenderOutput('/tmp/cna-s1'), '/tmp/cna-s1');
  assert.ok(
    resolveRenderOutput('.cache/cna-sources/images').endsWith('.cache/cna-sources/images'),
  );
  assert.throws(() => resolveRenderOutput('src/images'), /outside the repository/);
  assert.throws(() => resolveRenderOutput('..outside'), /outside the repository/);
});
