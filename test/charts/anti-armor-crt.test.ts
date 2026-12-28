import assert from 'node:assert/strict';
import test from 'node:test';

import {
  ANTI_ARMOR_CRT_NOTES,
  ANTI_ARMOR_CRT_ROWS,
  ANTI_ARMOR_CRT_SOURCES,
  ANTI_ARMOR_POINT_COLUMNS,
  antiArmorColumnIndex,
  getAntiArmorCrtRow,
  resolveAntiArmorFire,
  validateAntiArmorCrtData,
} from '../../src/scenario/charts/anti-armor-crt.js';

// Golden transcription of chart [14.6] (S1 PDF 98, cross-checked cell-by-cell
// against S6.4 PDF 3): printed cell text per Anti-Armor Points column, in
// printed dice-row order.
const expectedPrintedCells: ReadonlyArray<{ dice: string; cells: readonly string[] }> = [
  { dice: '11,12', cells: ['–', '–', '–', '1', '2', '3', '4', '6', '8', '10', '11', '12', '14', '16', '18', '20', '22'] },
  { dice: '13,14', cells: ['–', '–', '–', '1', '3', '4', '5', '6', '8', '10', '11', '13', '15', '17', '19', '20', '22'] },
  { dice: '15,16', cells: ['–', '–', '1', '1', '3', '4', '5', '7', '9', '10', '12', '13', '15', '17', '19', '21', '23'] },
  { dice: '21,22', cells: ['–', '–', '1', '2', '4', '5', '6', '8', '9', '11', '12', '14', '16', '18', '20', '21', '23'] },
  { dice: '23,24', cells: ['–', '–', '1', '2', '4', '5', '6', '8', '10', '11', '13', '14', '16', '18', '20', '22', '24'] },
  { dice: '25,26', cells: ['–', '–', '2', '3', '4', '6', '7', '9', '10', '12', '13', '15', '17', '19', '20', '22', '24'] },
  { dice: '31,32', cells: ['–', '1', '2', '3', '5', '6', '8', '9', '11', '12', '14', '15', '17', '19', '21', '23', '25'] },
  { dice: '33,34', cells: ['–', '1', '2', '3', '5', '7', '8', '10', '11', '13', '14', '16', '18', '20', '21', '23', '25'] },
  { dice: '35,36', cells: ['–', '1', '3', '4', '5', '7', '9', '10', '12', '13', '15', '16', '18', '20', '22', '24', '26'] },
  { dice: '41,42', cells: ['–', '2', '3', '4', '6', '7', '9', '11', '12', '14', '15', '17', '19', '21', '22', '24', '26'] },
  { dice: '43,44', cells: ['–', '2', '3', '5', '6', '8', '10', '11', '13', '14', '16', '17', '19', '21', '23', '25', '27'] },
  { dice: '45,46', cells: ['–', '2', '4', '5', '7', '8', '10', '12', '13', '15', '16', '18', '20', '22', '23', '25', '27'] },
  { dice: '51,52', cells: ['1', '3', '4', '6', '7', '9', '11', '12', '14', '15', '17', '19', '20', '22', '24', '26', '28'] },
  { dice: '53,54', cells: ['1', '3', '4', '6', '8', '9', '11', '13', '14', '16', '17', '20', '21', '23', '25', '27', '29'] },
  { dice: '55,56', cells: ['1', '3', '5', '7', '8', '10', '12', '13', '15', '16', '19', '21', '22', '24', '26', '28', '30'] },
  { dice: '61,62', cells: ['1', '4', '5', '7', '8', '10', '12', '14', '15', '17', '19', '22', '23', '25', '27', '29', '31'] },
  { dice: '63,64', cells: ['1', '4', '6', '8', '9', '11', '13', '14', '16', '18', '21', '22', '24', '26', '28', '29', '32'] },
  { dice: '65,66', cells: ['2', '4', '6', '8', '9', '11', '13', '15', '17', '19', '21', '23', '24', '26', '28', '30', '32'] },
];

const expectedNotes = [
  '*Only if 1...4 Raw Anti-Armor Points (before any terrain effects). Nr = Number of Armor Protection Points that must be lost.',
  'Modifiers: Phasing Player decreases his dice roll by one row (an 11 or 12 is unaffected).',
  'Terrain: Shift left one column if the non-Phasing Player’s units are in Level 1 Fortification, Rough or Heavy Vegetation. Shift left two columns if the non-Phasing Player’s units are in a Level two or three Fortification or Mountain hex. In addition, shift left one column if all of the attacking forces are attacking through a slope hexside, or shift left two columns if all of the attacking forces are attacking through a ridge hexside, or the attacker only shifts two columns left if attacking down an escarpment hexside (his forces may not be harmed). A shift to less than zero is treated as zero Anti-Armor Points.',
];

test('chart 14.6 anti-armor-point column headers are as printed', () => {
  assert.deepEqual(ANTI_ARMOR_POINT_COLUMNS, [
    '0*', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15', '16+',
  ]);
});

test('chart 14.6 sources cite S1 PDF 98 and duplicate S6.4 PDF 3', () => {
  assert.deepEqual(ANTI_ARMOR_CRT_SOURCES.chart, {
    sourceId: 'S1',
    pdfPage: 98,
    reference: 'chart [14.6] Anti-Armor Fire Combat Results Table',
  });
  assert.deepEqual(ANTI_ARMOR_CRT_SOURCES.duplicateChart, {
    sourceId: 'S6.4',
    pdfPage: 3,
    reference: 'chart [14.6] Anti-Armor Fire Combat Results Table (duplicate printing)',
  });
});

test('chart 14.6 rows match the bounded transcription cell-by-cell', () => {
  assert.equal(ANTI_ARMOR_CRT_ROWS.length, expectedPrintedCells.length);
  assert.deepEqual(
    ANTI_ARMOR_CRT_ROWS.map((r) => ({ dice: r.diceLabel, cells: r.cells.map((c) => c.printed) })),
    expectedPrintedCells,
  );
});

test('chart 14.6 cells parse into armor-point values, en dash -> null', () => {
  for (const r of ANTI_ARMOR_CRT_ROWS) {
    assert.equal(r.cells.length, ANTI_ARMOR_POINT_COLUMNS.length, `${r.diceLabel} cell count`);
    for (const cell of r.cells) {
      if (cell.printed === '–') {
        assert.equal(cell.value, null, `${r.diceLabel} dash cell`);
      } else {
        assert.equal(typeof cell.value, 'number', `${r.diceLabel} cell ${cell.printed}`);
        assert.equal(String(cell.value), cell.printed, `${r.diceLabel} cell ${cell.printed} round-trip`);
      }
    }
  }
  // Dice labels parse into inclusive pairs in the printed two-die sequence
  // 11,12 / 13,14 / 15,16 / 21,22 / ... / 65,66 (rolls read as two-digit
  // numbers, so the sequence jumps 16 -> 21 etc.).
  const expectedPairs = [1, 2, 3, 4, 5, 6].flatMap((tens) =>
    [1, 3, 5].map((units) => ({ label: `${tens}${units},${tens}${units + 1}`, min: tens * 10 + units, max: tens * 10 + units + 1 })),
  );
  assert.equal(ANTI_ARMOR_CRT_ROWS.length, expectedPairs.length);
  ANTI_ARMOR_CRT_ROWS.forEach((r, i) => {
    const expected = expectedPairs[i];
    assert.ok(expected);
    assert.equal(r.diceLabel, expected.label);
    assert.deepEqual(r.diceRange, { min: expected.min, max: expected.max });
  });
});

test('chart 14.6 every row carries S1/98 and S6.4/3 source references with the row label', () => {
  for (const r of ANTI_ARMOR_CRT_ROWS) {
    const label = `chart [14.6] Anti-Armor Fire Combat Results Table, row ${r.diceLabel}`;
    assert.deepEqual(r.source, { sourceId: 'S1', pdfPage: 98, reference: label });
    assert.deepEqual(r.corroboratingSource, { sourceId: 'S6.4', pdfPage: 3, reference: label });
  }
});

test('chart 14.6 row lookup covers all 36 two-die rolls and throws outside', () => {
  const validRolls = [1, 2, 3, 4, 5, 6].flatMap((tens) => [1, 2, 3, 4, 5, 6].map((units) => tens * 10 + units));
  assert.equal(validRolls.length, 36);
  for (const dice of validRolls) {
    const r = getAntiArmorCrtRow(dice);
    assert.ok(dice >= r.diceRange.min && dice <= r.diceRange.max, `dice ${dice} in row ${r.diceLabel}`);
  }
  assert.equal(getAntiArmorCrtRow(11).diceLabel, '11,12');
  assert.equal(getAntiArmorCrtRow(12).diceLabel, '11,12');
  assert.equal(getAntiArmorCrtRow(16).diceLabel, '15,16');
  assert.equal(getAntiArmorCrtRow(21).diceLabel, '21,22');
  assert.equal(getAntiArmorCrtRow(66).diceLabel, '65,66');
  for (const bad of [10, 17, 20, 60, 67, 0, -5]) {
    assert.throws(() => getAntiArmorCrtRow(bad), /No chart \[14\.6\] anti-armor row/);
  }
});

test('chart 14.6 column index maps 0 -> 0*, 1-15 -> column, 16+ -> 16+', () => {
  assert.equal(ANTI_ARMOR_POINT_COLUMNS[antiArmorColumnIndex(0)], '0*');
  assert.equal(ANTI_ARMOR_POINT_COLUMNS[antiArmorColumnIndex(1)], '1');
  assert.equal(ANTI_ARMOR_POINT_COLUMNS[antiArmorColumnIndex(15)], '15');
  assert.equal(ANTI_ARMOR_POINT_COLUMNS[antiArmorColumnIndex(16)], '16+');
  assert.equal(ANTI_ARMOR_POINT_COLUMNS[antiArmorColumnIndex(99)], '16+');
  assert.throws(() => antiArmorColumnIndex(-1), /non-negative integer/);
  assert.throws(() => antiArmorColumnIndex(1.5), /non-negative integer/);
});

test('chart 14.6 resolution spot checks, including dash cells and the 25,26/15 cell', () => {
  // Low roll, low points: en dash -> no result.
  const dash = resolveAntiArmorFire(11, 0);
  assert.equal(dash.armorPointsLost, null);
  assert.equal(dash.cell.printed, '–');
  assert.equal(dash.columnHeader, '0*');
  // Row 11,12 under column 3 prints 1.
  const one = resolveAntiArmorFire(12, 3);
  assert.equal(one.armorPointsLost, 1);
  assert.equal(one.row.diceLabel, '11,12');
  // Row 25,26 column 15 prints 22 (print speck after the 22 in both plates).
  const speck = resolveAntiArmorFire(25, 15);
  assert.equal(speck.armorPointsLost, 22);
  assert.equal(speck.cell.printed, '22');
  // Highest cell: row 65,66 under 16+ prints 32.
  const top = resolveAntiArmorFire(66, 16);
  assert.equal(top.armorPointsLost, 32);
  assert.equal(top.columnHeader, '16+');
  // 16+ band is used for any points >= 16.
  assert.equal(resolveAntiArmorFire(66, 40).armorPointsLost, 32);
  assert.throws(() => resolveAntiArmorFire(7, 3), /No chart \[14\.6\] anti-armor row/);
});

test('chart 14.6 notes are verbatim and source-linked to S1 PDF 98', () => {
  assert.equal(ANTI_ARMOR_CRT_NOTES.length, 3);
  assert.deepEqual(
    ANTI_ARMOR_CRT_NOTES.map((n) => n.text),
    expectedNotes,
  );
  const references = [
    'chart [14.6] Anti-Armor Fire Combat Results Table, footnote below the table',
    'chart [14.6] Anti-Armor Fire Combat Results Table, Modifiers paragraph',
    'chart [14.6] Anti-Armor Fire Combat Results Table, Terrain paragraph',
  ];
  ANTI_ARMOR_CRT_NOTES.forEach((note, i) => {
    assert.deepEqual(note.source, { sourceId: 'S1', pdfPage: 98, reference: references[i] });
  });
});

test('chart 14.6 structural validation reports no issues', () => {
  assert.deepEqual(validateAntiArmorCrtData(), []);
});
