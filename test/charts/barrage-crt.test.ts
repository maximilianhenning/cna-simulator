import assert from 'node:assert/strict';
import test from 'node:test';

import {
  BARRAGE_CRT_NOTES,
  BARRAGE_CRT_ROWS,
  BARRAGE_CRT_SOURCES,
  BARRAGE_POINT_COLUMNS,
  getBarrageCrtRow,
  validateBarrageCrtData,
  type BarrageResult,
  type BarrageTargetClass,
} from '../../src/scenario/charts/barrage-crt.js';

// Golden transcription of chart [12.6] (S1 PDF 97, cross-checked against S6.4 PDF 2):
// printed cell text per barrage-point column, in printed row order.
const expectedPrintedCells: ReadonlyArray<{
  targetClass: BarrageTargetClass;
  result: BarrageResult;
  cells: readonly string[];
}> = [
  { targetClass: 'Infantry', result: 'No effect', cells: ['11...53', '11...44', '11...41', '11...34', '11...24', '11...16', '–', '–', '–'] },
  { targetClass: 'Infantry', result: 'Pinned', cells: ['54...66', '45...66', '42...65', '35...64', '25...61', '21...44', '11...35', '11...32', '11...31'] },
  { targetClass: 'Infantry', result: '1', cells: ['–', '–', '66', '65...66', '62...66', '45...66', '36...64', '33...56', '32...55'] },
  { targetClass: 'Infantry', result: '2', cells: ['–', '–', '–', '–', '–', '–', '65...66', '61...66', '56...66'] },
  { targetClass: 'Armor', result: 'No effect', cells: ['11...62', '11...54', '11...45', '11...36', '11...31', '11...22', '11...14', '–', '–'] },
  { targetClass: 'Armor', result: 'Pinned', cells: ['63...66', '55...66', '46...66', '41...66', '32...66', '23...66', '15...63', '11...62', '11...54'] },
  { targetClass: 'Armor', result: '1', cells: ['–', '–', '–', '–', '–', '–', '64...66', '63...66', '55...66'] },
  { targetClass: 'Gun', result: 'No effect', cells: ['11...61', '11...54', '11...46', '11...36', '11...26', '11...22', '11...12', '–', '–'] },
  { targetClass: 'Gun', result: '1', cells: ['62...66', '55...66', '51...66', '41...66', '31...66', '23...64', '13...56', '11...54', '11...36'] },
  { targetClass: 'Gun', result: '2', cells: ['–', '–', '–', '–', '–', '65...66', '61...66', '55...66', '41...66'] },
  { targetClass: 'Truck', result: 'No effect', cells: ['11...66', '11...64', '11...62', '11...56', '11...55', '11...53', '11...46', '11...42', '11...32'] },
  { targetClass: 'Truck', result: '1', cells: ['–', '65...66', '63...66', '61...66', '56...63', '54...63', '51...61', '43...61', '33...61'] },
  { targetClass: 'Truck', result: '2', cells: ['–', '–', '–', '–', '64...66', '64...66', '62...66', '62...66', '62...66'] },
];

const expectedNote =
  'Pinned = The unit may not Retreat Before Assault, may not participate in Assault. 1 = Infantry* or Armor: Lose one TOE Strength Point and Pinned. Guns or Trucks: Lose one TOE Strength Point. 2 = As above, except lose two points. *If the Infantry is in Trucks, eliminate one Truck Point.';

test('chart 12.6 barrage-point column headers are as printed', () => {
  assert.deepEqual(BARRAGE_POINT_COLUMNS, ['1,2', '3,4', '5,6', '7,8', '9,10', '11,12', '13,14', '15,16', '17+']);
});

test('chart 12.6 sources cite S1 PDF 97 and duplicate S6.4 PDF 2', () => {
  assert.deepEqual(BARRAGE_CRT_SOURCES.chart, {
    sourceId: 'S1',
    pdfPage: 97,
    reference: 'chart [12.6] Barrage Against Land Units Combat Results Table',
  });
  assert.deepEqual(BARRAGE_CRT_SOURCES.duplicateChart, {
    sourceId: 'S6.4',
    pdfPage: 2,
    reference: 'chart [12.6] Barrage Against Land Units Combat Results Table (duplicate printing)',
  });
});

test('chart 12.6 rows match the bounded transcription cell-by-cell', () => {
  assert.equal(BARRAGE_CRT_ROWS.length, expectedPrintedCells.length);
  assert.deepEqual(
    BARRAGE_CRT_ROWS.map((r) => ({
      targetClass: r.targetClass,
      result: r.result,
      cells: r.cells.map((c) => c.printed),
    })),
    expectedPrintedCells,
  );
});

test('chart 12.6 cells parse into inclusive die ranges within 11-66', () => {
  for (const r of BARRAGE_CRT_ROWS) {
    assert.equal(r.cells.length, BARRAGE_POINT_COLUMNS.length, `${r.targetClass}/${r.result} cell count`);
    for (const cell of r.cells) {
      if (cell.printed === '–') {
        assert.equal(cell.range, null, `${r.targetClass}/${r.result} dash cell`);
      } else {
        assert.ok(cell.range, `${r.targetClass}/${r.result} cell ${cell.printed} has a range`);
        assert.ok(cell.range.min >= 11 && cell.range.max <= 66 && cell.range.min <= cell.range.max, `${r.targetClass}/${r.result} cell ${cell.printed} range valid`);
      }
    }
  }
  // Spot-check parsed ranges, including the single-value cell '66'.
  const spot = (tc: BarrageTargetClass, res: BarrageResult, col: number) => {
    const cell = getBarrageCrtRow(tc, res).cells[col];
    assert.ok(cell, `${tc}/${res} column ${col} exists`);
    return cell;
  };
  assert.deepEqual(spot('Infantry', 'No effect', 0).range, { min: 11, max: 53 });
  assert.deepEqual(spot('Infantry', '1', 2).range, { min: 66, max: 66 });
  assert.equal(spot('Infantry', '1', 2).printed, '66');
  assert.deepEqual(spot('Truck', '2', 8).range, { min: 62, max: 66 });
  assert.equal(spot('Gun', 'No effect', 7).range, null);
});

test('chart 12.6 every row carries S1/97 and S6.4/2 source references with the row label', () => {
  for (const r of BARRAGE_CRT_ROWS) {
    const label = `chart [12.6] Barrage Against Land Units CRT, row ${r.targetClass} / ${r.result}`;
    assert.deepEqual(r.source, { sourceId: 'S1', pdfPage: 97, reference: label });
    assert.deepEqual(r.corroboratingSource, { sourceId: 'S6.4', pdfPage: 2, reference: label });
  }
});

test('chart 12.6 target-class group counts match the printed table', () => {
  const count = (tc: BarrageTargetClass) => BARRAGE_CRT_ROWS.filter((r) => r.targetClass === tc).length;
  assert.equal(count('Infantry'), 4);
  assert.equal(count('Armor'), 3);
  assert.equal(count('Gun'), 3);
  assert.equal(count('Truck'), 3);
  // Armor has no '2' row and Gun has no 'Pinned' row, as printed.
  assert.throws(() => getBarrageCrtRow('Armor', '2'), /No chart \[12\.6\] barrage row/);
  assert.throws(() => getBarrageCrtRow('Gun', 'Pinned'), /No chart \[12\.6\] barrage row/);
});

test('chart 12.6 lookup returns the printed row for every transcribed pair', () => {
  for (const expected of expectedPrintedCells) {
    const r = getBarrageCrtRow(expected.targetClass, expected.result);
    assert.deepEqual(r.cells.map((c) => c.printed), expected.cells);
  }
});

test('chart 12.6 notes are verbatim and source-linked to S1 PDF 97', () => {
  assert.equal(BARRAGE_CRT_NOTES.length, 1);
  const note = BARRAGE_CRT_NOTES[0];
  assert.ok(note);
  assert.equal(note.text, expectedNote);
  assert.deepEqual(note.source, {
    sourceId: 'S1',
    pdfPage: 97,
    reference: 'chart [12.6] Barrage Against Land Units CRT, notes below the table',
  });
});

test('chart 12.6 structural validation reports no issues', () => {
  assert.deepEqual(validateBarrageCrtData(), []);
});
