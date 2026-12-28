import assert from 'node:assert/strict';
import test from 'node:test';

import {
  CLOSE_ASSAULT_CRT_COLUMNS,
  CLOSE_ASSAULT_CRT_DEFENDER_ROWS,
  CLOSE_ASSAULT_CRT_DEFENDER_ROW_LABELS,
  CLOSE_ASSAULT_CRT_DEFENDER_ROW_LABEL_COLUMN,
  CLOSE_ASSAULT_CRT_MAX_DIFFERENTIAL,
  CLOSE_ASSAULT_CRT_MIN_DIFFERENTIAL,
  CLOSE_ASSAULT_CRT_NOTES,
  CLOSE_ASSAULT_CRT_OVERRUN_COLUMNS,
  CLOSE_ASSAULT_CRT_ROWS,
  CLOSE_ASSAULT_CRT_ROW_LABELS,
  CLOSE_ASSAULT_CRT_SOURCES,
  CLOSE_ASSAULT_CRT_SUBTITLE,
  CLOSE_ASSAULT_CRT_TITLE,
  closeAssaultColumnIndexForDifferential,
  getCloseAssaultCrtDefenderRow,
  getCloseAssaultCrtRow,
  parseCloseAssaultCrtCell,
  resolveAttackerLoss,
  resolveDefenderLoss,
  serializeCloseAssaultCrtCell,
  validateCloseAssaultCrtData,
} from '../../src/scenario/charts/close-assault-crt.js';

// Golden transcription of the attacker-loss half of chart [15.79] (S1 PDF 99,
// cross-checked cell-by-cell against S6.4 PDF 4): printed cell text per
// differential column, in printed row order. '' = truly blank cell (zero ink),
// '–' = printed en dash (no result).
const expectedPrintedCells: ReadonlyArray<{ label: string; cells: readonly string[] }> = [
  { label: '50%', cells: ['11-15', '11-12', '11', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–'] },
  { label: '40%', cells: ['16-24', '13-16', '12-14', '11', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–'] },
  { label: '30%', cells: ['25-33', '21-26', '15-23', '12-15', '11-12', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–'] },
  { label: '25%', cells: ['34-36', '31-34', '24-32', '16-23', '13-16', '11-12', '11', '11', '11', '11', '–', '–', '–', '–', '–', '–', '–', '–'] },
  { label: '20%', cells: ['41-46', '35-43', '33-41', '24-33', '21-26', '13-18', '12-13', '12', '12', '12', '11-12', '11-12', '11', '–', '–', '–', '–', '–'] },
  { label: '15%', cells: ['51-56', '44-53', '42-51', '34-44', '31-36', '21-33', '14-26', '13-24', '13-22', '13-16', '13-16', '13-15', '12-13', '11-12', '11', '–', '–', '–'] },
  { label: '10%', cells: ['61-63', '54-62', '52-56', '45-53', '41-46', '34-44', '31-42', '25-36', '23-33', '21-31', '21-26', '16-25', '14-21', '13-21', '12-16', '11-16', '11-13', '11-12'] },
  { label: '5%', cells: ['64-66', '63-65', '61-63', '54-61', '51-56', '45-54', '43-52', '41-51', '34-46', '32-44', '31-42', '26-41', '22-35', '22-33', '21-31', '21-26', '14-21', '13-16'] },
  { label: '0', cells: ['–', '66', '64-66', '62-66', '61-66', '55-66', '53-66', '52-66', '51-66', '45-66', '43-66', '42-66', '36-66', '34-66', '32-66', '31-66', '22-66', '21-66'] },
  { label: 'Capt', cells: ['2-7', '2-6', '2-5', '2-4', '2-3', '2', '', '', '', '', '', '', '', '', '', '', '', ''] },
  { label: 'Eng', cells: ['10-12', '10-11', '11-12', '12', '11-12', '10-11', '10-12', '9-10,12', '9-11', '9-12', '8-10,12', '8-10', '9-10,12', '10-12', '9-11', '', '', ''] },
];

// Golden transcription of the defender-loss half of chart [15.79] (S1 PDF 99
// defender region, cross-checked cell-by-cell against S6.4 PDF 4): printed
// cell text per differential column, in printed row order. '–' = printed en
// dash (no result); comma cells are printed lists of dice sums.
const expectedDefenderPrintedCells: ReadonlyArray<{ label: string; cells: readonly string[] }> = [
  { label: '50%', cells: ['–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '11-13', '11-16'] },
  { label: '40%', cells: ['–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '11', '11-12', '11-13', '14-25', '21-26'] },
  { label: '30%', cells: ['–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '11', '12-14', '13-16', '14-22', '26-33', '31-36'] },
  { label: '25%', cells: ['–', '–', '–', '–', '–', '–', '–', '–', '–', '11', '11', '11-12', '12-14', '15-22', '21-26', '23-33', '34-43', '41-46'] },
  { label: '20%', cells: ['–', '–', '–', '–', '–', '11', '11', '11-12', '11-13', '12-13', '12-14', '13-16', '15-23', '23-31', '31-41', '34-46', '44-55', '51-56'] },
  { label: '15%', cells: ['–', '–', '–', '11', '11-13', '12-13', '12-16', '13-23', '14-22', '14-23', '15-25', '21-33', '24-36', '32-45', '42-56', '51-62', '56-63', '61-63'] },
  { label: '10%', cells: ['11', '11', '11-13', '12-15', '14-21', '14-23', '21-26', '24-32', '23-33', '24-33', '26-42', '24-45', '41-54', '46-61', '61-63', '63-64', '64', '64-65'] },
  { label: '5%', cells: ['12-16', '12-23', '14-26', '16-31', '22-41', '24-44', '31-46', '33-51', '34-51', '41-52', '43-54', '46-56', '55-62', '62-64', '64-65', '65', '65-66', '66'] },
  { label: '0', cells: ['21-66', '24-66', '31-66', '32-66', '42-66', '45-66', '51-66', '52-66', '52-66', '53-66', '55-66', '61-66', '63-66', '65-66', '66', '66', '–', '–'] },
  { label: 'Capt', cells: ['–', '–', '–', '–', '–', '–', '–', '2', '2', '2', '2-3', '2-3', '2-4', '2-4', '2-5', '2-6', '2-7', '2-8'] },
  { label: 'Retreat 1 Hex', cells: ['–', '–', '–', '–', '10', '9', '8', '5-6', '4-6', '5-7', '4-7', '3-7', '7-9', '7-9,12', '4-7,12', '3-4,6-9', '2,5-7,9,11', '2-9,11'] },
  { label: 'Retreat 2 Hexes', cells: ['–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '11', '11', '5', '5', '8', '12', '8,10', '10'] },
  { label: 'Retreat 3 Hexes', cells: ['–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '11', '12', '12'] },
];

const expectedNotes: ReadonlyArray<{ text: string; appliesTo: string }> = [
  {
    text: 'CAPT = If the Player’s dice sum lies within the range of numbers listed, proceed to the Prisoners Captured Results Table (15.7).',
    appliesTo: 'attacker-loss half (Capt row)',
  },
  {
    text: 'RETREAT = If the defending Player’s dice sum lies within the range of numbers listed, his forces occupying the attacked hex(es) must retreat at least that number of hexes or suffer additional casualties.',
    appliesTo: 'defender-loss half only (not the attacker half)',
  },
  {
    text: 'ENG = If the defending Player retreats after combat this result has no effect. If the defending Player does not retreat after combat and the dice sum lies within the range of numbers listed the result is an Engaged. If the dice sum does not lie within the range of numbers listed the result is In Contact.',
    appliesTo: 'attacker-loss half (Eng row)',
  },
  {
    text: 'Note: The attacking forces are never required to perform an Involuntary Retreat.',
    appliesTo: 'both halves (attacking forces)',
  },
];

test('chart 15.79 title, subtitle and layout metadata are as transcribed', () => {
  assert.equal(CLOSE_ASSAULT_CRT_TITLE, '[15.79] THE CLOSE ASSAULT COMBAT RESULTS TABLE');
  assert.equal(CLOSE_ASSAULT_CRT_SUBTITLE, 'Final Close Assault Differential');
  assert.deepEqual(CLOSE_ASSAULT_CRT_OVERRUN_COLUMNS, { first: 16, last: 18 });
  assert.deepEqual(CLOSE_ASSAULT_CRT_ROW_LABELS, [
    '50%', '40%', '30%', '25%', '20%', '15%', '10%', '5%', '0', 'Capt', 'Eng',
  ]);
});

test('chart 15.79 sources cite S1 PDF 99 and duplicate S6.4 PDF 4', () => {
  assert.deepEqual(CLOSE_ASSAULT_CRT_SOURCES.chart, {
    sourceId: 'S1',
    pdfPage: 99,
    reference: 'chart [15.79] The Close Assault Combat Results Table (attacker-loss half)',
  });
  assert.deepEqual(CLOSE_ASSAULT_CRT_SOURCES.duplicateChart, {
    sourceId: 'S6.4',
    pdfPage: 4,
    reference: 'chart [15.79] The Close Assault Combat Results Table (attacker-loss half), duplicate printing',
  });
});

test('chart 15.79 differential column headers are as printed (staircase, ET/Seq uninterpreted)', () => {
  assert.deepEqual(
    CLOSE_ASSAULT_CRT_COLUMNS.map((c) => c.header),
    [
      { a: '-11', b: 'ET', c: 'Seq' },
      { a: '-8', b: '-9', c: '-10' },
      { a: '', b: '-6', c: '-7' },
      { a: '', b: '-4', c: '-5' },
      { a: '', b: '', c: '-3' },
      { a: '', b: '', c: '-2' },
      { a: '', b: '', c: '-1' },
      { a: '', b: '', c: '0' },
      { a: '', b: '', c: '+1' },
      { a: '', b: '', c: '+2' },
      { a: '', b: '', c: '+3' },
      { a: '', b: '', c: '+4' },
      { a: '', b: '+5', c: '+6' },
      { a: '', b: '+7', c: '+8' },
      { a: '', b: '+9', c: '+10' },
      { a: '+11', b: '+12', c: '+13' },
      { a: '+14', b: '+15', c: '+16' },
      { a: '+17', b: 'ET', c: 'Seq' },
    ],
  );
});

test('chart 15.79 differential -> column covers -11..+17 exactly once and throws outside', () => {
  const seen = new Set<number>();
  for (let d = CLOSE_ASSAULT_CRT_MIN_DIFFERENTIAL; d <= CLOSE_ASSAULT_CRT_MAX_DIFFERENTIAL; d++) {
    seen.add(closeAssaultColumnIndexForDifferential(d));
  }
  assert.equal(seen.size, 18);
  assert.equal(closeAssaultColumnIndexForDifferential(-11), 0);
  assert.equal(closeAssaultColumnIndexForDifferential(-10), 1);
  assert.equal(closeAssaultColumnIndexForDifferential(0), 7);
  assert.equal(closeAssaultColumnIndexForDifferential(17), 17);
  assert.throws(() => closeAssaultColumnIndexForDifferential(-12));
  assert.throws(() => closeAssaultColumnIndexForDifferential(18));
  assert.throws(() => closeAssaultColumnIndexForDifferential(2.5));
});

test('chart 15.79 rows match the bounded transcription cell-by-cell', () => {
  assert.equal(CLOSE_ASSAULT_CRT_ROWS.length, expectedPrintedCells.length);
  for (let i = 0; i < expectedPrintedCells.length; i++) {
    const expected = expectedPrintedCells[i]!;
    const r = CLOSE_ASSAULT_CRT_ROWS[i]!;
    assert.equal(r.label, expected.label);
    assert.deepEqual(r.cells.map((c) => c.printed), expected.cells);
  }
});

test('chart 15.79 cells parse into dice ranges, en dash -> null, blank -> blank kind, round-trip holds', () => {
  const dash = parseCloseAssaultCrtCell('–');
  assert.deepEqual(dash, { printed: '–', kind: 'dash', ranges: null });
  const blank = parseCloseAssaultCrtCell('');
  assert.deepEqual(blank, { printed: '', kind: 'blank', ranges: null });
  const single = parseCloseAssaultCrtCell('66');
  assert.deepEqual(single, { printed: '66', kind: 'dice-ranges', ranges: [{ min: 66, max: 66 }] });
  const multi = parseCloseAssaultCrtCell('9-10,12');
  assert.deepEqual(multi, {
    printed: '9-10,12',
    kind: 'dice-ranges',
    ranges: [
      { min: 9, max: 10 },
      { min: 12, max: 12 },
    ],
  });
  assert.throws(() => parseCloseAssaultCrtCell('x'));
  assert.throws(() => parseCloseAssaultCrtCell('12-9'));
  for (const r of CLOSE_ASSAULT_CRT_ROWS) {
    for (const cell of r.cells) {
      assert.equal(serializeCloseAssaultCrtCell(cell), cell.printed);
      if (cell.kind === 'dice-ranges' && cell.ranges !== null) {
        for (const range of cell.ranges) {
          assert.ok(range.min >= r.diceSumScale.min && range.max <= r.diceSumScale.max,
            `row ${r.label} cell ${cell.printed} outside ${r.diceSumScale.min}-${r.diceSumScale.max}`);
        }
      }
    }
  }
  const capt = getCloseAssaultCrtRow('Capt');
  assert.equal(capt.diceSumScale.min, 2);
  assert.equal(capt.diceSumScale.max, 12);
  assert.equal(capt.cells.filter((c) => c.kind === 'blank').length, 12);
  const eng = getCloseAssaultCrtRow('Eng');
  assert.equal(eng.cells.filter((c) => c.kind === 'blank').length, 3);
  assert.equal(getCloseAssaultCrtRow('50%').diceSumScale.min, 11);
  assert.equal(getCloseAssaultCrtRow('50%').diceSumScale.max, 66);
});

test('chart 15.79 every row carries S1/99 and S6.4/4 source references with the row label', () => {
  for (const r of CLOSE_ASSAULT_CRT_ROWS) {
    assert.deepEqual(r.source, {
      sourceId: 'S1',
      pdfPage: 99,
      reference: `chart [15.79] Close Assault Combat Results Table (attacker-loss half), row ${r.label}`,
    });
    assert.deepEqual(r.corroboratingSource, {
      sourceId: 'S6.4',
      pdfPage: 4,
      reference: `chart [15.79] Close Assault Combat Results Table (attacker-loss half), row ${r.label} (duplicate printing)`,
    });
  }
  assert.throws(() => getCloseAssaultCrtRow('60%'));
});

test('chart 15.79 attacker-loss resolution spot checks, including comma lists, dashes and blanks', () => {
  let res = resolveAttackerLoss('50%', -11, 13);
  assert.equal(res.columnIndex, 0);
  assert.equal(res.cell.printed, '11-15');
  assert.equal(res.hit, true);
  assert.equal(resolveAttackerLoss('50%', -11, 16).hit, false);
  assert.equal(resolveAttackerLoss('50%', -8, 11).hit, true); // column 1 cell '11-12'
  assert.equal(resolveAttackerLoss('50%', -4, 11).hit, false); // dash cell
  assert.equal(resolveAttackerLoss('0', 0, 66).hit, true); // column 7 cell '51-66'
  assert.equal(resolveAttackerLoss('0', -11, 66).hit, false); // dash cell in column 0
  assert.equal(resolveAttackerLoss('Capt', -3, 2).hit, true); // column 4 cell '2-3'
  assert.equal(resolveAttackerLoss('Capt', -3, 4).hit, false);
  assert.equal(resolveAttackerLoss('Capt', -1, 12).hit, false); // blank cell, column 6
  assert.equal(resolveAttackerLoss('Capt', -1, 12).cell.kind, 'blank');
  res = resolveAttackerLoss('Eng', 0, 9);
  assert.equal(res.columnIndex, 7);
  assert.equal(res.cell.printed, '9-10,12');
  assert.equal(res.hit, true);
  assert.equal(resolveAttackerLoss('Eng', 0, 11).hit, false);
  assert.equal(resolveAttackerLoss('Eng', 0, 12).hit, true);
  assert.equal(resolveAttackerLoss('Eng', 17, 12).hit, false); // blank cell in Overrun region, column 17
  assert.equal(resolveAttackerLoss('Eng', 17, 12).cell.kind, 'blank');
  assert.throws(() => resolveAttackerLoss('50%', 0, 7)); // below 11-66 scale
  assert.throws(() => resolveAttackerLoss('Capt', 0, 13)); // above 2-12 scale
  assert.throws(() => resolveAttackerLoss('50%', -12, 30)); // no column for differential
  assert.throws(() => resolveAttackerLoss('nope', 0, 30));
});

test('chart 15.79 notes are verbatim, source-linked to S1 PDF 99 / S6.4 PDF 4, with applicability', () => {
  assert.equal(CLOSE_ASSAULT_CRT_NOTES.length, expectedNotes.length);
  for (let i = 0; i < expectedNotes.length; i++) {
    const n = CLOSE_ASSAULT_CRT_NOTES[i]!;
    const expected = expectedNotes[i]!;
    assert.equal(n.text, expected.text);
    assert.equal(n.appliesTo, expected.appliesTo);
    assert.equal(n.source.sourceId, 'S1');
    assert.equal(n.source.pdfPage, 99);
    assert.equal(n.corroboratingSource.sourceId, 'S6.4');
    assert.equal(n.corroboratingSource.pdfPage, 4);
  }
});

test('chart 15.79 structural validation reports no issues', () => {
  assert.deepEqual(validateCloseAssaultCrtData(), []);
});

test('chart 15.79 defender half label column, row labels and sources are as transcribed', () => {
  assert.deepEqual(CLOSE_ASSAULT_CRT_DEFENDER_ROW_LABEL_COLUMN, ['Dfndr.', 'Losses']);
  assert.deepEqual(CLOSE_ASSAULT_CRT_DEFENDER_ROW_LABELS, [
    '50%', '40%', '30%', '25%', '20%', '15%', '10%', '5%', '0', 'Capt', 'Retreat 1 Hex', 'Retreat 2 Hexes', 'Retreat 3 Hexes',
  ]);
  assert.deepEqual(CLOSE_ASSAULT_CRT_SOURCES.defenderChart, {
    sourceId: 'S1',
    pdfPage: 99,
    reference: 'chart [15.79] The Close Assault Combat Results Table (defender-loss half)',
  });
  assert.deepEqual(CLOSE_ASSAULT_CRT_SOURCES.defenderDuplicateChart, {
    sourceId: 'S6.4',
    pdfPage: 4,
    reference: 'chart [15.79] The Close Assault Combat Results Table (defender-loss half), duplicate printing',
  });
});

test('chart 15.79 defender rows match the bounded transcription cell-by-cell and round-trip within scale', () => {
  assert.equal(CLOSE_ASSAULT_CRT_DEFENDER_ROWS.length, expectedDefenderPrintedCells.length);
  for (let i = 0; i < expectedDefenderPrintedCells.length; i++) {
    const expected = expectedDefenderPrintedCells[i]!;
    const r = CLOSE_ASSAULT_CRT_DEFENDER_ROWS[i]!;
    assert.equal(r.label, expected.label);
    assert.deepEqual(r.cells.map((c) => c.printed), expected.cells);
    assert.equal(r.cells.length, CLOSE_ASSAULT_CRT_COLUMNS.length);
    for (const cell of r.cells) {
      assert.equal(serializeCloseAssaultCrtCell(cell), cell.printed);
      if (cell.kind === 'dice-ranges' && cell.ranges !== null) {
        for (const range of cell.ranges) {
          assert.ok(range.min >= r.diceSumScale.min && range.max <= r.diceSumScale.max,
            `row ${r.label} cell ${cell.printed} outside ${r.diceSumScale.min}-${r.diceSumScale.max}`);
        }
      }
    }
  }
  // Percentage rows use the 11-66 dice scale; Capt/Retreat rows the 2d6 scale 2-12.
  assert.deepEqual(getCloseAssaultCrtDefenderRow('50%').diceSumScale, { min: 11, max: 66 });
  assert.deepEqual(getCloseAssaultCrtDefenderRow('Capt').diceSumScale, { min: 2, max: 12 });
  assert.deepEqual(getCloseAssaultCrtDefenderRow('Retreat 1 Hex').diceSumScale, { min: 2, max: 12 });
  assert.equal(getCloseAssaultCrtDefenderRow('Retreat 1 Hex').kind, 'retreat');
  assert.equal(getCloseAssaultCrtDefenderRow('Capt').kind, 'capt');
  // No blank cells in the defender half: every cell is a dash or a printed list.
  assert.equal(CLOSE_ASSAULT_CRT_DEFENDER_ROWS.flatMap((r) => r.cells).filter((c) => c.kind === 'blank').length, 0);
  assert.throws(() => getCloseAssaultCrtDefenderRow('Eng')); // attacker-half-only row label
});

test('chart 15.79 every defender row carries S1/99 and S6.4/4 source references with the row label', () => {
  for (const r of CLOSE_ASSAULT_CRT_DEFENDER_ROWS) {
    assert.deepEqual(r.source, {
      sourceId: 'S1',
      pdfPage: 99,
      reference: `chart [15.79] Close Assault Combat Results Table (defender-loss half), row ${r.label}`,
    });
    assert.deepEqual(r.corroboratingSource, {
      sourceId: 'S6.4',
      pdfPage: 4,
      reference: `chart [15.79] Close Assault Combat Results Table (defender-loss half), row ${r.label} (duplicate printing)`,
    });
  }
  // Attacker rows keep their own (attacker-loss half) references; the two halves are not duplicated rows.
  for (const r of CLOSE_ASSAULT_CRT_ROWS) {
    assert.ok(r.source.reference.includes('attacker-loss half'));
  }
  for (const r of CLOSE_ASSAULT_CRT_DEFENDER_ROWS) {
    assert.ok(r.source.reference.includes('defender-loss half'));
  }
});

test('chart 15.79 defender-loss resolution spot checks, including comma lists, dashes and scale bounds', () => {
  let res = resolveDefenderLoss('50%', 16, 12); // Overrun region, column 16 cell '11-13'
  assert.equal(res.columnIndex, 16);
  assert.equal(res.cell.printed, '11-13');
  assert.equal(res.hit, true);
  assert.equal(resolveDefenderLoss('50%', 16, 14).hit, false);
  assert.equal(resolveDefenderLoss('50%', 17, 16).hit, true); // column 17 cell '11-16'
  assert.equal(resolveDefenderLoss('50%', -11, 30).hit, false); // dash cell, column 0
  assert.equal(resolveDefenderLoss('50%', -11, 30).cell.kind, 'dash');
  assert.equal(resolveDefenderLoss('0', 17, 66).hit, false); // dash in Overrun region, column 17
  assert.equal(resolveDefenderLoss('0', -11, 66).hit, true); // column 0 cell '21-66'
  res = resolveDefenderLoss('Capt', 0, 2); // differential 0 -> column 7 cell '2'
  assert.equal(res.columnIndex, 7);
  assert.equal(res.cell.printed, '2');
  assert.equal(res.hit, true);
  assert.equal(resolveDefenderLoss('Capt', 0, 3).hit, false);
  assert.equal(resolveDefenderLoss('Capt', 17, 8).hit, true); // column 17 cell '2-8'
  assert.equal(resolveDefenderLoss('Capt', -11, 2).hit, false); // dash cell, column 0
  res = resolveDefenderLoss('Retreat 1 Hex', 7, 9); // differential +7 -> column 13 cell '7-9,12'
  assert.equal(res.columnIndex, 13);
  assert.equal(res.cell.printed, '7-9,12');
  assert.equal(res.hit, true);
  assert.equal(resolveDefenderLoss('Retreat 1 Hex', 7, 10).hit, false);
  assert.equal(resolveDefenderLoss('Retreat 1 Hex', 7, 12).hit, true);
  res = resolveDefenderLoss('Retreat 1 Hex', 16, 5); // column 16 cell '2,5-7,9,11'
  assert.equal(res.cell.printed, '2,5-7,9,11');
  assert.equal(res.hit, true);
  assert.equal(resolveDefenderLoss('Retreat 1 Hex', 16, 8).hit, false);
  assert.equal(resolveDefenderLoss('Retreat 1 Hex', 16, 11).hit, true);
  assert.equal(resolveDefenderLoss('Retreat 1 Hex', 17, 9).hit, true); // column 17 cell '2-9,11'
  assert.equal(resolveDefenderLoss('Retreat 1 Hex', 17, 10).hit, false);
  assert.equal(resolveDefenderLoss('Retreat 1 Hex', -3, 10).hit, true); // column 4 cell '10'
  assert.equal(resolveDefenderLoss('Retreat 1 Hex', -4, 10).hit, false); // dash cell, column 3
  assert.equal(resolveDefenderLoss('Retreat 2 Hexes', 3, 11).hit, true); // differential +3 -> column 10 cell '11'
  assert.equal(resolveDefenderLoss('Retreat 2 Hexes', 2, 11).hit, false); // differential +2 -> dash cell, column 9
  assert.equal(resolveDefenderLoss('Retreat 2 Hexes', 16, 10).hit, true); // '8,10'
  assert.equal(resolveDefenderLoss('Retreat 3 Hexes', 11, 11).hit, true); // differential +11 -> column 15 cell '11'
  assert.equal(resolveDefenderLoss('Retreat 3 Hexes', 9, 11).hit, false); // differential +9 -> dash cell, column 14
  assert.throws(() => resolveDefenderLoss('50%', -11, 7)); // below 11-66 scale
  assert.throws(() => resolveDefenderLoss('Retreat 1 Hex', -11, 13)); // above 2-12 scale
  assert.throws(() => resolveDefenderLoss('50%', -12, 30)); // no column for differential
  assert.throws(() => resolveDefenderLoss('nope', 0, 30));
});
