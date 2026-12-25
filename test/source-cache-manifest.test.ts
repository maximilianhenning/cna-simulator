import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';

interface CacheManifest {
  format: string;
  sources: Array<{ sourceId: string; url: string; file: string; pageCount: number }>;
  rulebookPages: Array<{
    page: number;
    image: string;
    text: string;
    tsv: string | null;
    ocrTextEmpty: boolean;
    requiresVisualTranscription: boolean;
  }>;
  errataPages: Array<{ page: number; text: string }>;
  warnings: string[];
}

const manifest = JSON.parse(readFileSync(path.join(process.cwd(), 'docs', 'source-cache-manifest.json'), 'utf8')) as CacheManifest;

test('source cache manifest registers both supplied PDFs and complete page sequences', () => {
  assert.equal(manifest.format, 'cna-source-cache-manifest-v1');
  assert.deepEqual(manifest.sources.map(source => source.sourceId), ['S1', 'S2']);
  assert.deepEqual(manifest.sources.map(source => source.pageCount), [192, 4]);
  assert.deepEqual(manifest.rulebookPages.map(page => page.page), Array.from({ length: 192 }, (_, index) => index + 1));
  assert.deepEqual(manifest.errataPages.map(page => page.page), [1, 2, 3, 4]);
  assert.equal(manifest.sources[0]?.url, 'https://www.spigames.net/PDFv2/CampaignNorthAfrica.pdf');
  assert.equal(manifest.sources[1]?.url, 'https://www.spigames.net/db_pages/ERR_CampaignforNorthAfrica.pdf');
});

test('source cache manifest keeps raw sources local and marks visual transcription limits', () => {
  const paths = [
    ...manifest.sources.map(source => source.file),
    ...manifest.rulebookPages.flatMap(page => [page.image, page.text, ...(page.tsv === null ? [] : [page.tsv])]),
    ...manifest.errataPages.map(page => page.text),
  ];
  for (const relative of paths) {
    assert.equal(path.isAbsolute(relative), false);
    assert.ok(relative.startsWith('.cache/cna-sources/'), relative);
  }
  const emptyPages = manifest.rulebookPages.filter(page => page.ocrTextEmpty);
  assert.deepEqual(emptyPages.map(page => page.page), [189]);
  assert.equal(emptyPages[0]?.requiresVisualTranscription, true);
  assert.equal(manifest.rulebookPages[180]?.requiresVisualTranscription, false);
  assert.equal(manifest.rulebookPages[181]?.requiresVisualTranscription, true);
  assert.equal(manifest.rulebookPages[191]?.requiresVisualTranscription, true);
  assert.ok(manifest.warnings.some(warning => warning.includes('must not be committed')));
});
