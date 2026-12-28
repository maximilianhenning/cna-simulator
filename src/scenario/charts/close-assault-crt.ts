import type { SourceReference } from '../campaign.js';

/**
 * Chart [15.79] "THE CLOSE ASSAULT COMBAT RESULTS TABLE" — ATTACKER-LOSS HALF ONLY.
 *
 * Primary source: S1 (SPI 1979 rulebook) PDF page 99, attacker half (top half of
 * the rotated page). Duplicate printing: S6.4 PDF page 4. The defender-loss half
 * of the same chart is out of scope for this module and is not transcribed here.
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
} as const satisfies Record<string, SourceReference>;

export const CLOSE_ASSAULT_CRT_TITLE = '[15.79] THE CLOSE ASSAULT COMBAT RESULTS TABLE';
export const CLOSE_ASSAULT_CRT_SUBTITLE = 'Final Close Assault Differential';
export const CLOSE_ASSAULT_CRT_ROW_LABEL_COLUMN = ['Attkr.', 'Losses'] as const;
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

export type CloseAssaultCrtRowKind = 'percentage' | 'capt' | 'eng';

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

function row(label: string, kind: CloseAssaultCrtRowKind, printedCells: ReadonlyArray<string>): CloseAssaultCrtRow {
  const diceSumScale = kind === 'percentage' ? { min: 11, max: 66 } : { min: 2, max: 12 };
  return {
    label,
    kind,
    diceSumScale,
    cells: printedCells.map(parseCloseAssaultCrtCell),
    source: {
      sourceId: 'S1',
      pdfPage: 99,
      reference: `chart [15.79] Close Assault Combat Results Table (attacker-loss half), row ${label}`,
    },
    corroboratingSource: {
      sourceId: 'S6.4',
      pdfPage: 4,
      reference: `chart [15.79] Close Assault Combat Results Table (attacker-loss half), row ${label} (duplicate printing)`,
    },
  };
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

/**
 * Resolve one attacker-loss table lookup: row by label, column by Final Close
 * Assault Differential, and whether the dice sum falls in the printed range(s).
 * Throws if the dice sum is outside the row's printed dice-sum scale.
 */
export function resolveAttackerLoss(rowLabel: string, differential: number, diceSum: number): CloseAssaultAttackerLossResult {
  const r = getCloseAssaultCrtRow(rowLabel);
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

/** Structural validation of the transcribed attacker-loss half; returns a list of problems (empty = clean). */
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

  if (CLOSE_ASSAULT_CRT_ROWS.length !== 11) {
    problems.push(`expected 11 rows, found ${CLOSE_ASSAULT_CRT_ROWS.length}`);
  }
  for (const r of CLOSE_ASSAULT_CRT_ROWS) {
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
