import assert from 'node:assert/strict';
import test from 'node:test';

import { MAP_TERRAIN_VERIFIED } from '../../src/index.js';

const SECTION = 'E';
const PDF_PAGE = 5;

test(`map terrain section ${SECTION}: records use correct source page`, () => {
  const records = MAP_TERRAIN_VERIFIED.filter(r => r.hexId.startsWith(SECTION));
  assert.ok(records.length > 0, `no records found for section ${SECTION}`);
  for (const record of records) {
    assert.equal(record.source.pdfPage, PDF_PAGE, record.hexId);
  }
});
