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
  components: Array<{
    componentId: string;
    sourceId: string;
    pageCount: number;
    ocr: { transcript: string };
    pages: Array<{
      page: number;
      image: string;
      text: string;
      ocrTextEmpty: boolean;
      requiresVisualTranscription: boolean;
    }>;
  }>;
  warnings: string[];
}

const manifest = JSON.parse(readFileSync(path.join(process.cwd(), 'docs', 'source-cache-manifest.json'), 'utf8')) as CacheManifest;

test('source cache manifest registers all supplied PDFs and complete page sequences', () => {
  assert.equal(manifest.format, 'cna-source-cache-manifest-v1');
  assert.deepEqual(manifest.sources.map(source => source.sourceId), ['S1', 'S2', 'S4', 'S6.1', 'S6.2', 'S6.3', 'S6.4', 'S6.5', 'S6.6', 'S6.7', 'S6.8', 'S6.9', 'S6.10']);
  assert.deepEqual(manifest.sources.map(source => source.pageCount), [192, 4, 4, 47, 48, 20, 16, 32, 36, 2, 13, 6, 5]);
  assert.deepEqual(manifest.rulebookPages.map(page => page.page), Array.from({ length: 192 }, (_, index) => index + 1));
  assert.deepEqual(manifest.errataPages.map(page => page.page), [1, 2, 3, 4]);
  assert.equal(manifest.sources[0]?.url, 'https://www.spigames.net/PDFv2/CampaignNorthAfrica.pdf');
  assert.equal(manifest.sources[1]?.url, 'https://www.spigames.net/db_pages/ERR_CampaignforNorthAfrica.pdf');
  assert.equal(manifest.sources[2]?.url, 'https://grognard.com/scans/CNA%20Addenda%20Sep%2079.pdf');
  assert.deepEqual(manifest.components.map(component => component.componentId), [
    'land-rules', 'air-rules', 'scenarios', 'charts-both-players', 'charts-commonwealth',
    'charts-axis', 'log-sheets', 'log-sheets-one-per-page', 'counters', 'maps', 'addenda-sep-1979',
  ]);
  for (const component of manifest.components) {
    assert.deepEqual(
      component.pages.map(page => page.page),
      Array.from({ length: component.pageCount }, (_, index) => index + 1),
      component.componentId,
    );
    const source = manifest.sources.find(entry => entry.sourceId === component.sourceId);
    assert.ok(source, `${component.componentId} references a registered source`);
    assert.equal(source.pageCount, component.pageCount, component.componentId);
  }
});

test('source cache manifest keeps raw sources local and marks visual transcription limits', () => {
  const paths = [
    ...manifest.sources.map(source => source.file),
    ...manifest.rulebookPages.flatMap(page => [page.image, page.text, ...(page.tsv === null ? [] : [page.tsv])]),
    ...manifest.errataPages.map(page => page.text),
    ...manifest.components.flatMap(component => [
      component.ocr.transcript,
      ...component.pages.flatMap(page => [page.image, page.text]),
    ]),
  ];
  for (const relative of paths) {
    assert.equal(path.isAbsolute(relative), false);
    assert.ok(relative.startsWith('.cache/cna-sources/'), relative);
  }
  const emptyPages = manifest.rulebookPages.filter(page => page.ocrTextEmpty);
  assert.deepEqual(emptyPages.map(page => page.page), [189]);
  assert.equal(emptyPages[0]?.requiresVisualTranscription, true);
  for (const page of manifest.rulebookPages) {
    if (page.ocrTextEmpty) {
      assert.equal(page.requiresVisualTranscription, true, `rulebook page ${page.page}`);
    }
  }
  assert.equal(manifest.rulebookPages[180]?.requiresVisualTranscription, false);
  assert.equal(manifest.rulebookPages[181]?.requiresVisualTranscription, true);
  assert.equal(manifest.rulebookPages[191]?.requiresVisualTranscription, true);
  for (const componentId of ['counters', 'maps', 'log-sheets']) {
    const component = manifest.components.find(entry => entry.componentId === componentId);
    assert.ok(component, componentId);
    assert.ok(component.pages.every(page => page.requiresVisualTranscription), `${componentId} pages must all be flagged for visual transcription`);
  }
  for (const component of manifest.components) {
    for (const page of component.pages) {
      if (page.ocrTextEmpty) {
        assert.equal(page.requiresVisualTranscription, true, `${component.componentId} page ${page.page}`);
      }
    }
  }
  assert.ok(manifest.warnings.some(warning => warning.includes('must not be committed')));
  assert.ok(manifest.warnings.some(warning => warning.includes('S6.7')));
});
