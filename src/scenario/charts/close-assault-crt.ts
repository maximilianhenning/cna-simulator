import type { SourceReference } from '../campaign.js';

/**
 * Chart [15.79] "THE CLOSE ASSAULT COMBAT RESULTS TABLE" — BOTH HALVES.
 *
 * Primary source: S1 (SPI 1979 rulebook) PDF page 99. Duplicate printing:
 * S6.4 PDF page 4 (same plate; the two renders were checked identical, so one
 * visual read cross-checks both). The attacker-loss half (top half of the
 * rotated page, label column "Attkr."/"Losses") was transcribed first; the
 * defender-loss half (bottom half of the rotated page, label column
 * "Dfndr."/"Losses") is transcribed in CLOSE_ASSAULT_CRT_DEFENDER_ROWS below.
 * Both halves share the same 18 differential columns and header staircase.
 *
 * Transcription notes (verified against the page image by pixel analysis and
 * zoomed OCR; OCR alone was not trusted):
 * - The subtitle prints as "Final CloseAssaultDifferential" (spacing run together);
 *   transcribed here as "Final Close Assault Differential" with spacing normalized.
 * - The differential header cells are printed in a 3-row staircase; the "ET" and
 *   "Seq" labels in columns 1 and 18 are transcribed as printed and are NOT
 *   interpreted here. The differential-to-column mapping uses only the numeric
 *   header cells, so differentials below -11 or above +17 have no column.
 * - The row-label column prints "Attkr." over "Losses" at both the far left and
 *   the far right of the table.
 * - The word "Overrun" prints above header columns 16-18 (1-based).
 * - Capt row cells in columns 7-18 and Eng row cells in columns 16-18 are truly
 *   blank (zero ink, confirmed by pixel analysis and OCR), not dashes.
 * - The printed dice-range gaps in column 1 (37-40, 47-50, 57-60 are absent)
 *   are transcribed as printed.
 * Defender-loss half transcription notes (visually verified cell-by-cell against
 * the S1 PDF 99 page image; cross-checked against S6.4 PDF 4):
 * - The defender half reuses the same differential header columns (-11..+17);
 *   its own row-label column prints "Dfndr." over "Losses".
 * - Row order as printed: 50%, 40%, 30%, 25%, 20%, 15%, 10%, 5%, 0, Capt,
 *   then the three retreat rows printed as "Retreat 1 Hex", "Retreat 2 Hexes",
 *   "Retreat 3 Hexes".
 * - Percentage rows use the 11-66 dice scale; Capt and Retreat rows use the
 *   2d6 sum scale 2-12 (per the RETREAT/CAPT notes, the defending Player's
 *   dice sum is compared against these rows).
 * - Comma-list cells (e.g. '7-9,12', '2,5-7,9,11') are printed lists of dice
 *   sums, transcribed as printed.
 */

export const CLOSE_ASSAULT_CRT_SOURCES = {
  chart: {
    sourceId: 'S1',
    pdfPage: 99,
    reference: 'chart [15.79] The Close Assault Combat Results Table (attacker-loss half)',
  },
  duplicateChart: {
    sourceId: 'S6.4',
    pdfPage: 4,
    reference: 'chart [15.79] The Close Assault Combat Results Table (attacker-loss half), duplicate printing',
  },
  defenderChart: {
    sourceId: 'S1',
    pdfPage: 99,
    reference: 'chart [15.79] The Close Assault Combat Results Table (defender-loss half)',
  },
  defenderDuplicateChart: {
    sourceId: 'S6.4',
    pdfPage: 4,
    reference: 'chart [15.79] The Close Assault Combat Results Table (defender-loss half), duplicate printing',
  },
} as const satisfies Record<string, SourceReference>;

export const CLOSE_ASSAULT_CRT_TITLE = '[15.79] THE CLOSE ASSAULT COMBAT RESULTS TABLE';
export const CLOSE_ASSAULT_CRT_SUBTITLE = 'Final Close Assault Differential';
export const CLOSE_ASSAULT_CRT_ROW_LABEL_COLUMN = ['Attkr.', 'Losses'] as const;
/** The defender-loss half prints its own row-label column "Dfndr." over "Losses". */
export const CLOSE_ASSAULT_CRT_DEFENDER_ROW_LABEL_COLUMN = ['Dfndr.', 'Losses'] as const;
/** "Overrun" prints above 1-based header columns 16-18. */
export const CLOSE_ASSAULT_CRT_OVERRUN_COLUMNS = { first: 16, last: 18 } as const;

/** A printed header cell: '' means the staircase cell is blank. */
export interface CloseAssaultCrtColumnHeader {
  /** Top header row (row A). */
  a: string;
  /** Middle header row (row B). */
  b: string;
  /** Bottom header row (row C). */
  c: string;
}

export interface CloseAssaultCrtColumn {
  /** 0-based column index. */
  index: number;
  header: CloseAssaultCrtColumnHeader;
  /**
   * Differentials that map to this column, taken from the numeric header cells
   * (top to bottom, left to right within the staircase). "ET"/"Seq" header labels
   * are not differentials and are not included.
   */
  differentials: ReadonlyArray<number>;
}

function headerColumn(index: number, a: string, b: string, c: string): CloseAssaultCrtColumn {
  const differentials: number[] = [];
  for (const cell of [a, b, c]) {
    if (/^[+-]?\d+$/.test(cell)) differentials.push(Number.parseInt(cell, 10));
  }
  return { index, header: { a, b, c }, differentials };
}

/** The 18 differential columns of the attacker-loss half, left to right. */
export const CLOSE_ASSAULT_CRT_COLUMNS: ReadonlyArray<CloseAssaultCrtColumn> = [
  headerColumn(0, '-11', 'ET', 'Seq'),
  headerColumn(1, '-8', '-9', '-10'),
  headerColumn(2, '', '-6', '-7'),
  headerColumn(3, '', '-4', '-5'),
  headerColumn(4, '', '', '-3'),
  headerColumn(5, '', '', '-2'),
  headerColumn(6, '', '', '-1'),
  headerColumn(7, '', '', '0'),
  headerColumn(8, '', '', '+1'),
  headerColumn(9, '', '', '+2'),
  headerColumn(10, '', '', '+3'),
  headerColumn(11, '', '', '+4'),
  headerColumn(12, '', '+5', '+6'),
  headerColumn(13, '', '+7', '+8'),
  headerColumn(14, '', '+9', '+10'),
  headerColumn(15, '+11', '+12', '+13'),
  headerColumn(16, '+14', '+15', '+16'),
  headerColumn(17, '+17', 'ET', 'Seq'),
];

export const CLOSE_ASSAULT_CRT_MIN_DIFFERENTIAL = -11;
export const CLOSE_ASSAULT_CRT_MAX_DIFFERENTIAL = 17;

export type CloseAssaultCrtCellKind = 'dash' | 'blank' | 'dice-ranges';

export interface CloseAssaultCrtCell {
  /** Cell text exactly as printed: '–' (en dash), '' (truly blank), or e.g. '11-15', '66', '9-10,12'. */
  printed: string;
  kind: CloseAssaultCrtCellKind;
  /** Parsed dice-sum ranges; null for 'dash' and 'blank' cells. */
  ranges: ReadonlyArray<{ min: number; max: number }> | null;
}

export function parseCloseAssaultCrtCell(printed: string): CloseAssaultCrtCell {
  if (printed === '–') return { printed, kind: 'dash', ranges: null };
  if (printed === '') return { printed, kind: 'blank', ranges: null };
  const parts = printed.split(',');
  const ranges: Array<{ min: number; max: number }> = [];
  for (const part of parts) {
    const m = /^(\d{1,2})(?:-(\d{1,2}))?$/.exec(part);
    if (!m) throw new Error(`Malformed Close Assault CRT cell: ${JSON.stringify(printed)}`);
    const min = Number(m[1]);
    const max = m[2] === undefined ? min : Number(m[2]);
    if (max < min) throw new Error(`Reversed range in Close Assault CRT cell: ${JSON.stringify(printed)}`);
    ranges.push({ min, max });
  }
  return { printed, kind: 'dice-ranges', ranges };
}

/** Serialize a parsed cell back to its printed form (round-trip check). */
export function serializeCloseAssaultCrtCell(cell: CloseAssaultCrtCell): string {
  if (cell.kind !== 'dice-ranges' || cell.ranges === null) return cell.printed;
  return cell.ranges
    .map((r) => (r.min === r.max ? String(r.min) : `${r.min}-${r.max}`))
    .join(',');
}

export type CloseAssaultCrtRowKind = 'percentage' | 'capt' | 'eng' | 'retreat';

export interface CloseAssaultCrtRow {
  /** Row label exactly as printed: '50%' … '0', 'Capt', 'Eng'. */
  label: string;
  kind: CloseAssaultCrtRowKind;
  /** Dice-sum scale for this row: 11-66 for percentage rows, 2-12 for Capt/Eng rows. */
  diceSumScale: { min: number; max: number };
  /** 18 cells, left to right (one per column). */
  cells: ReadonlyArray<CloseAssaultCrtCell>;
  source: SourceReference;
  corroboratingSource: SourceReference;
}

function row(
  label: string,
  kind: CloseAssaultCrtRowKind,
  printedCells: ReadonlyArray<string>,
  half: 'attacker-loss half' | 'defender-loss half' = 'attacker-loss half',
): CloseAssaultCrtRow {
  const diceSumScale = kind === 'percentage' ? { min: 11, max: 66 } : { min: 2, max: 12 };
  return {
    label,
    kind,
    diceSumScale,
    cells: printedCells.map(parseCloseAssaultCrtCell),
    source: {
      sourceId: 'S1',
      pdfPage: 99,
      reference: `chart [15.79] Close Assault Combat Results Table (${half}), row ${label}`,
    },
    corroboratingSource: {
      sourceId: 'S6.4',
      pdfPage: 4,
      reference: `chart [15.79] Close Assault Combat Results Table (${half}), row ${label} (duplicate printing)`,
    },
  };
}

/** A row of the defender-loss half (same columns, "Dfndr."/"Losses" label column). */
function defenderRow(label: string, kind: CloseAssaultCrtRowKind, printedCells: ReadonlyArray<string>): CloseAssaultCrtRow {
  return row(label, kind, printedCells, 'defender-loss half');
}

/**
 * The 11 rows of the attacker-loss half, top to bottom as printed.
 * Percentage rows use the 11-66 dice scale; Capt/Eng rows use the 2d6 sum scale 2-12.
 */
export const CLOSE_ASSAULT_CRT_ROWS: ReadonlyArray<CloseAssaultCrtRow> = [
  row('50%', 'percentage', [
    '11-15', '11-12', '11', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–',
  ]),
  row('40%', 'percentage', [
    '16-24', '13-16', '12-14', '11', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–',
  ]),
  row('30%', 'percentage', [
    '25-33', '21-26', '15-23', '12-15', '11-12', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–',
  ]),
  row('25%', 'percentage', [
    '34-36', '31-34', '24-32', '16-23', '13-16', '11-12', '11', '11', '11', '11', '–', '–', '–', '–', '–', '–', '–', '–',
  ]),
  row('20%', 'percentage', [
    '41-46', '35-43', '33-41', '24-33', '21-26', '13-18', '12-13', '12', '12', '12', '11-12', '11-12', '11', '–', '–', '–', '–', '–',
  ]),
  row('15%', 'percentage', [
    '51-56', '44-53', '42-51', '34-44', '31-36', '21-33', '14-26', '13-24', '13-22', '13-16', '13-16', '13-15', '12-13', '11-12', '11', '–', '–', '–',
  ]),
  row('10%', 'percentage', [
    '61-63', '54-62', '52-56', '45-53', '41-46', '34-44', '31-42', '25-36', '23-33', '21-31', '21-26', '16-25', '14-21', '13-21', '12-16', '11-16', '11-13', '11-12',
  ]),
  row('5%', 'percentage', [
    '64-66', '63-65', '61-63', '54-61', '51-56', '45-54', '43-52', '41-51', '34-46', '32-44', '31-42', '26-41', '22-35', '22-33', '21-31', '21-26', '14-21', '13-16',
  ]),
  row('0', 'percentage', [
    '–', '66', '64-66', '62-66', '61-66', '55-66', '53-66', '52-66', '51-66', '45-66', '43-66', '42-66', '36-66', '34-66', '32-66', '31-66', '22-66', '21-66',
  ]),
  row('Capt', 'capt', [
    '2-7', '2-6', '2-5', '2-4', '2-3', '2', '', '', '', '', '', '', '', '', '', '', '', '',
  ]),
  row('Eng', 'eng', [
    '10-12', '10-11', '11-12', '12', '11-12', '10-11', '10-12', '9-10,12', '9-11', '9-12', '8-10,12', '8-10', '9-10,12', '10-12', '9-11', '', '', '',
  ]),
];

export const CLOSE_ASSAULT_CRT_ROW_LABELS: ReadonlyArray<string> = CLOSE_ASSAULT_CRT_ROWS.map((r) => r.label);

/**
 * The 13 rows of the defender-loss half, top to bottom as printed.
 * Percentage rows use the 11-66 dice scale; Capt and Retreat rows use the
 * 2d6 sum scale 2-12. Same 18 differential columns as the attacker half.
 */
export const CLOSE_ASSAULT_CRT_DEFENDER_ROWS: ReadonlyArray<CloseAssaultCrtRow> = [
  defenderRow('50%', 'percentage', [
    '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '11-13', '11-16',
  ]),
  defenderRow('40%', 'percentage', [
    '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '11', '11-12', '11-13', '14-25', '21-26',
  ]),
  defenderRow('30%', 'percentage', [
    '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '11', '12-14', '13-16', '14-22', '26-33', '31-36',
  ]),
  defenderRow('25%', 'percentage', [
    '–', '–', '–', '–', '–', '–', '–', '–', '–', '11', '11', '11-12', '12-14', '15-22', '21-26', '23-33', '34-43', '41-46',
  ]),
  defenderRow('20%', 'percentage', [
    '–', '–', '–', '–', '–', '11', '11', '11-12', '11-13', '12-13', '12-14', '13-16', '15-23', '23-31', '31-41', '34-46', '44-55', '51-56',
  ]),
  defenderRow('15%', 'percentage', [
    '–', '–', '–', '11', '11-13', '12-13', '12-16', '13-23', '14-22', '14-23', '15-25', '21-33', '24-36', '32-45', '42-56', '51-62', '56-63', '61-63',
  ]),
  defenderRow('10%', 'percentage', [
    '11', '11', '11-13', '12-15', '14-21', '14-23', '21-26', '24-32', '23-33', '24-33', '26-42', '24-45', '41-54', '46-61', '61-63', '63-64', '64', '64-65',
  ]),
  defenderRow('5%', 'percentage', [
    '12-16', '12-23', '14-26', '16-31', '22-41', '24-44', '31-46', '33-51', '34-51', '41-52', '43-54', '46-56', '55-62', '62-64', '64-65', '65', '65-66', '66',
  ]),
  defenderRow('0', 'percentage', [
    '21-66', '24-66', '31-66', '32-66', '42-66', '45-66', '51-66', '52-66', '52-66', '53-66', '55-66', '61-66', '63-66', '65-66', '66', '66', '–', '–',
  ]),
  defenderRow('Capt', 'capt', [
    '–', '–', '–', '–', '–', '–', '–', '2', '2', '2', '2-3', '2-3', '2-4', '2-4', '2-5', '2-6', '2-7', '2-8',
  ]),
  defenderRow('Retreat 1 Hex', 'retreat', [
    '–', '–', '–', '–', '10', '9', '8', '5-6', '4-6', '5-7', '4-7', '3-7', '7-9', '7-9,12', '4-7,12', '3-4,6-9', '2,5-7,9,11', '2-9,11',
  ]),
  defenderRow('Retreat 2 Hexes', 'retreat', [
    '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '11', '11', '5', '5', '8', '12', '8,10', '10',
  ]),
  defenderRow('Retreat 3 Hexes', 'retreat', [
    '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '–', '11', '12', '12',
  ]),
];

export const CLOSE_ASSAULT_CRT_DEFENDER_ROW_LABELS: ReadonlyArray<string> = CLOSE_ASSAULT_CRT_DEFENDER_ROWS.map((r) => r.label);

export interface CloseAssaultCrtNote {
  text: string;
  /** Which half/rows of chart [15.79] this note applies to. */
  appliesTo: string;
  source: SourceReference;
  corroboratingSource: SourceReference;
}

function note(text: string, appliesTo: string, ref: string): CloseAssaultCrtNote {
  return {
    text,
    appliesTo,
    source: { sourceId: 'S1', pdfPage: 99, reference: `chart [15.79] Close Assault Combat Results Table, notes paragraph (${ref})` },
    corroboratingSource: { sourceId: 'S6.4', pdfPage: 4, reference: `chart [15.79] Close Assault Combat Results Table, notes paragraph (${ref}), duplicate printing` },
  };
}

/**
 * The notes paragraph printed below the table, transcribed verbatim (wrapped
 * lines joined with single spaces; terms joined to their definitions with ' = '
 * per the established chart-notes convention; apostrophes as ’).
 */
export const CLOSE_ASSAULT_CRT_NOTES: ReadonlyArray<CloseAssaultCrtNote> = [
  note(
    'CAPT = If the Player’s dice sum lies within the range of numbers listed, proceed to the Prisoners Captured Results Table (15.7).',
    'attacker-loss half (Capt row)',
    'CAPT sentence',
  ),
  note(
    'RETREAT = If the defending Player’s dice sum lies within the range of numbers listed, his forces occupying the attacked hex(es) must retreat at least that number of hexes or suffer additional casualties.',
    'defender-loss half only (not the attacker half)',
    'RETREAT sentence',
  ),
  note(
    'ENG = If the defending Player retreats after combat this result has no effect. If the defending Player does not retreat after combat and the dice sum lies within the range of numbers listed the result is an Engaged. If the dice sum does not lie within the range of numbers listed the result is In Contact.',
    'attacker-loss half (Eng row)',
    'ENG sentences',
  ),
  note(
    'Note: The attacking forces are never required to perform an Involuntary Retreat.',
    'both halves (attacking forces)',
    'Note sentence',
  ),
];

export function getCloseAssaultCrtRow(label: string): CloseAssaultCrtRow {
  const found = CLOSE_ASSAULT_CRT_ROWS.find((r) => r.label === label);
  if (!found) throw new Error(`Unknown Close Assault CRT row label: ${JSON.stringify(label)}`);
  return found;
}

/** Same lookup over the defender-loss half rows (labels may coincide with attacker-half labels). */
export function getCloseAssaultCrtDefenderRow(label: string): CloseAssaultCrtRow {
  const found = CLOSE_ASSAULT_CRT_DEFENDER_ROWS.find((r) => r.label === label);
  if (!found) throw new Error(`Unknown Close Assault CRT defender row label: ${JSON.stringify(label)}`);
  return found;
}

/** 0-based column index for a Final Close Assault Differential; throws if it has no column. */
export function closeAssaultColumnIndexForDifferential(differential: number): number {
  if (!Number.isInteger(differential)) {
    throw new Error(`Close Assault differential must be an integer, got ${differential}`);
  }
  const col = CLOSE_ASSAULT_CRT_COLUMNS.find((c) => c.differentials.includes(differential));
  if (!col) {
    throw new Error(
      `No Close Assault CRT column for differential ${differential} (covered range ${CLOSE_ASSAULT_CRT_MIN_DIFFERENTIAL}..${CLOSE_ASSAULT_CRT_MAX_DIFFERENTIAL})`,
    );
  }
  return col.index;
}

export interface CloseAssaultAttackerLossResult {
  row: CloseAssaultCrtRow;
  differential: number;
  columnIndex: number;
  column: CloseAssaultCrtColumn;
  cell: CloseAssaultCrtCell;
  /** True if diceSum lies within one of the cell's printed ranges (dash/blank cells never hit). */
  hit: boolean;
}

/** Shared lookup implementation over one half's row array. */
function resolveLossInRows(
  rows: ReadonlyArray<CloseAssaultCrtRow>,
  rowLabel: string,
  differential: number,
  diceSum: number,
): CloseAssaultAttackerLossResult {
  const r = rows.find((row) => row.label === rowLabel);
  if (!r) throw new Error(`Unknown Close Assault CRT row label: ${JSON.stringify(rowLabel)}`);
  if (!Number.isInteger(diceSum) || diceSum < r.diceSumScale.min || diceSum > r.diceSumScale.max) {
    throw new Error(
      `Dice sum ${diceSum} outside the printed ${r.diceSumScale.min}-${r.diceSumScale.max} scale of Close Assault CRT row ${JSON.stringify(rowLabel)}`,
    );
  }
  const column = CLOSE_ASSAULT_CRT_COLUMNS.find((c) => c.differentials.includes(differential));
  if (!column) {
    if (!Number.isInteger(differential)) {
      throw new Error(`Close Assault differential must be an integer, got ${differential}`);
    }
    throw new Error(
      `No Close Assault CRT column for differential ${differential} (covered range ${CLOSE_ASSAULT_CRT_MIN_DIFFERENTIAL}..${CLOSE_ASSAULT_CRT_MAX_DIFFERENTIAL})`,
    );
  }
  const columnIndex = column.index;
  const cell = r.cells[columnIndex];
  if (!cell) throw new Error(`Close Assault CRT row ${JSON.stringify(rowLabel)} has no cell for column ${columnIndex}`);
  const hit = cell.kind === 'dice-ranges' && cell.ranges !== null
    ? cell.ranges.some((range) => diceSum >= range.min && diceSum <= range.max)
    : false;
  return { row: r, differential, columnIndex, column, cell, hit };
}

/**
 * Resolve one attacker-loss table lookup: row by label, column by Final Close
 * Assault Differential, and whether the dice sum falls in the printed range(s).
 * Throws if the dice sum is outside the row's printed dice-sum scale.
 */
export function resolveAttackerLoss(rowLabel: string, differential: number, diceSum: number): CloseAssaultAttackerLossResult {
  return resolveLossInRows(CLOSE_ASSAULT_CRT_ROWS, rowLabel, differential, diceSum);
}

export interface CloseAssaultDefenderLossResult {
  row: CloseAssaultCrtRow;
  differential: number;
  columnIndex: number;
  column: CloseAssaultCrtColumn;
  cell: CloseAssaultCrtCell;
  /** True if diceSum lies within one of the cell's printed ranges (dash/blank cells never hit). */
  hit: boolean;
}

/**
 * Resolve one defender-loss table lookup over CLOSE_ASSAULT_CRT_DEFENDER_ROWS:
 * row by label, column by Final Close Assault Differential, and whether the
 * defending Player's dice sum falls in the printed range(s). Throws if the
 * dice sum is outside the row's printed dice-sum scale.
 */
export function resolveDefenderLoss(rowLabel: string, differential: number, diceSum: number): CloseAssaultDefenderLossResult {
  return resolveLossInRows(CLOSE_ASSAULT_CRT_DEFENDER_ROWS, rowLabel, differential, diceSum);
}

function validateRows(rows: ReadonlyArray<CloseAssaultCrtRow>, expectedCount: number, problems: string[]): void {
  if (rows.length !== expectedCount) {
    problems.push(`expected ${expectedCount} rows, found ${rows.length}`);
  }
  for (const r of rows) {
    if (r.cells.length !== CLOSE_ASSAULT_CRT_COLUMNS.length) {
      problems.push(`row ${r.label}: expected ${CLOSE_ASSAULT_CRT_COLUMNS.length} cells, found ${r.cells.length}`);
    }
    if (r.source.sourceId !== 'S1' || r.source.pdfPage !== 99) {
      problems.push(`row ${r.label}: primary source is not S1 PDF 99`);
    }
    if (r.corroboratingSource.sourceId !== 'S6.4' || r.corroboratingSource.pdfPage !== 4) {
      problems.push(`row ${r.label}: corroborating source is not S6.4 PDF 4`);
    }
    for (const cell of r.cells) {
      if (serializeCloseAssaultCrtCell(cell) !== cell.printed) {
        problems.push(`row ${r.label}: cell ${JSON.stringify(cell.printed)} does not round-trip`);
      }
      if (cell.kind === 'dice-ranges' && cell.ranges !== null) {
        for (const range of cell.ranges) {
          if (range.min < r.diceSumScale.min || range.max > r.diceSumScale.max) {
            problems.push(
              `row ${r.label}: cell ${JSON.stringify(cell.printed)} range ${range.min}-${range.max} outside row scale ${r.diceSumScale.min}-${r.diceSumScale.max}`,
            );
          }
        }
      }
    }
  }
}

/** Structural validation of both transcribed halves of chart [15.79]; returns a list of problems (empty = clean). */
export function validateCloseAssaultCrtData(): string[] {
  const problems: string[] = [];

  if (CLOSE_ASSAULT_CRT_COLUMNS.length !== 18) {
    problems.push(`expected 18 columns, found ${CLOSE_ASSAULT_CRT_COLUMNS.length}`);
  }
  CLOSE_ASSAULT_CRT_COLUMNS.forEach((col, i) => {
    if (col.index !== i) problems.push(`column index mismatch at position ${i}: ${col.index}`);
  });

  const seen = new Set<number>();
  for (const col of CLOSE_ASSAULT_CRT_COLUMNS) {
    for (const d of col.differentials) {
      if (seen.has(d)) problems.push(`differential ${d} maps to more than one column`);
      seen.add(d);
    }
  }
  for (let d = CLOSE_ASSAULT_CRT_MIN_DIFFERENTIAL; d <= CLOSE_ASSAULT_CRT_MAX_DIFFERENTIAL; d++) {
    if (!seen.has(d)) problems.push(`differential ${d} has no column`);
  }
  if (seen.size !== CLOSE_ASSAULT_CRT_MAX_DIFFERENTIAL - CLOSE_ASSAULT_CRT_MIN_DIFFERENTIAL + 1) {
    problems.push(`expected ${CLOSE_ASSAULT_CRT_MAX_DIFFERENTIAL - CLOSE_ASSAULT_CRT_MIN_DIFFERENTIAL + 1} distinct differentials, found ${seen.size}`);
  }

  validateRows(CLOSE_ASSAULT_CRT_ROWS, 11, problems);
  validateRows(CLOSE_ASSAULT_CRT_DEFENDER_ROWS, 13, problems);

  for (const n of CLOSE_ASSAULT_CRT_NOTES) {
    if (n.source.sourceId !== 'S1' || n.source.pdfPage !== 99) {
      problems.push(`note ${JSON.stringify(n.text.slice(0, 24))}…: primary source is not S1 PDF 99`);
    }
    if (n.corroboratingSource.sourceId !== 'S6.4' || n.corroboratingSource.pdfPage !== 4) {
      problems.push(`note ${JSON.stringify(n.text.slice(0, 24))}…: corroborating source is not S6.4 PDF 4`);
    }
  }

  return problems;
}
