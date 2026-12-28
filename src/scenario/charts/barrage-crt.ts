/**
 * Chart [12.6] — Barrage Against Land Units Combat Results Table.
 *
 * Transcribed visually from the primary source (S1, PDF page 97) and
 * cross-checked cell-by-cell against the duplicate printing (S6.4, PDF page 2,
 * chart 12.6). Both printings agree on every label, die range, and note.
 *
 * Conventions:
 * - Die ranges are printed as `11...53` (three dot glyphs, verified at 1200 DPI)
 *   and are parsed as inclusive ranges { min: 11, max: 53 }.
 * - A single printed value (e.g. `66`) is a one-value range { min: 66, max: 66 }.
 * - An en dash `–` means "no result on this die roll" (range === null).
 * - Column headers are the barrage-point bands `1,2` through `17+`.
 */

import type { SourceReference } from '../campaign.js';

export const BARRAGE_CRT_SOURCES = {
  chart: {
    sourceId: 'S1',
    pdfPage: 97,
    reference: 'chart [12.6] Barrage Against Land Units Combat Results Table',
  },
  duplicateChart: {
    sourceId: 'S6.4',
    pdfPage: 2,
    reference:
      'chart [12.6] Barrage Against Land Units Combat Results Table (duplicate printing)',
  },
} as const satisfies Record<string, SourceReference>;

export type BarrageTargetClass = 'Infantry' | 'Armor' | 'Gun' | 'Truck';

export type BarrageResult = 'No effect' | 'Pinned' | '1' | '2';

/** Barrage-point column headers, left to right, as printed. */
export const BARRAGE_POINT_COLUMNS = [
  '1,2',
  '3,4',
  '5,6',
  '7,8',
  '9,10',
  '11,12',
  '13,14',
  '15,16',
  '17+',
] as const;

export interface BarrageCrtCell {
  /** Cell text exactly as printed, e.g. '11...53', '66', or '–'. */
  printed: string;
  /** Inclusive die range; null when the cell prints an en dash (no result). */
  range: { min: number; max: number } | null;
}

export interface BarrageCrtRow {
  targetClass: BarrageTargetClass;
  result: BarrageResult;
  /** One cell per barrage-point column (9 cells), in printed column order. */
  cells: BarrageCrtCell[];
  source: SourceReference;
  corroboratingSource: SourceReference;
}

const NO_EFFECT = 'No effect';

function parseCell(printed: string): BarrageCrtCell {
  if (printed === '–') {
    return { printed, range: null };
  }
  const match = /^([0-9]{2})(?:\.\.\.([0-9]{2}))?$/.exec(printed);
  if (!match) {
    throw new Error(`Malformed barrage CRT cell: ${JSON.stringify(printed)}`);
  }
  const min = Number(match[1]);
  const max = match[2] === undefined ? min : Number(match[2]);
  if (min < 11 || max > 66 || min > max) {
    throw new Error(`Barrage CRT cell out of die range 11-66: ${JSON.stringify(printed)}`);
  }
  return { printed, range: { min, max } };
}

function row(
  targetClass: BarrageTargetClass,
  result: BarrageResult,
  printedCells: readonly string[],
): BarrageCrtRow {
  if (printedCells.length !== BARRAGE_POINT_COLUMNS.length) {
    throw new Error(
      `Barrage CRT row ${targetClass}/${result} has ${printedCells.length} cells, expected ${BARRAGE_POINT_COLUMNS.length}`,
    );
  }
  const label = `chart [12.6] Barrage Against Land Units CRT, row ${targetClass} / ${result}`;
  return {
    targetClass,
    result,
    cells: printedCells.map(parseCell),
    source: { ...BARRAGE_CRT_SOURCES.chart, reference: label },
    corroboratingSource: { ...BARRAGE_CRT_SOURCES.duplicateChart, reference: label },
  };
}

/**
 * The 13 target-class rows of chart [12.6], in printed (top-to-bottom) order.
 * Armor has no `2` result row; Gun has no `Pinned` row — as printed.
 */
export const BARRAGE_CRT_ROWS: readonly BarrageCrtRow[] = [
  row('Infantry', NO_EFFECT, ['11...53', '11...44', '11...41', '11...34', '11...24', '11...16', '–', '–', '–']),
  row('Infantry', 'Pinned', ['54...66', '45...66', '42...65', '35...64', '25...61', '21...44', '11...35', '11...32', '11...31']),
  row('Infantry', '1', ['–', '–', '66', '65...66', '62...66', '45...66', '36...64', '33...56', '32...55']),
  row('Infantry', '2', ['–', '–', '–', '–', '–', '–', '65...66', '61...66', '56...66']),
  row('Armor', NO_EFFECT, ['11...62', '11...54', '11...45', '11...36', '11...31', '11...22', '11...14', '–', '–']),
  row('Armor', 'Pinned', ['63...66', '55...66', '46...66', '41...66', '32...66', '23...66', '15...63', '11...62', '11...54']),
  row('Armor', '1', ['–', '–', '–', '–', '–', '–', '64...66', '63...66', '55...66']),
  row('Gun', NO_EFFECT, ['11...61', '11...54', '11...46', '11...36', '11...26', '11...22', '11...12', '–', '–']),
  row('Gun', '1', ['62...66', '55...66', '51...66', '41...66', '31...66', '23...64', '13...56', '11...54', '11...36']),
  row('Gun', '2', ['–', '–', '–', '–', '–', '65...66', '61...66', '55...66', '41...66']),
  row('Truck', NO_EFFECT, ['11...66', '11...64', '11...62', '11...56', '11...55', '11...53', '11...46', '11...42', '11...32']),
  row('Truck', '1', ['–', '65...66', '63...66', '61...66', '56...63', '54...63', '51...61', '43...61', '33...61']),
  row('Truck', '2', ['–', '–', '–', '–', '64...66', '64...66', '62...66', '62...66', '62...66']),
];

/**
 * Notes printed beneath the table (single wrapped paragraph, transcribed
 * verbatim; lines joined with single spaces; "Pinned" prints bold).
 */
export const BARRAGE_CRT_NOTES: ReadonlyArray<{ text: string; source: SourceReference }> = [
  {
    text: 'Pinned = The unit may not Retreat Before Assault, may not participate in Assault. 1 = Infantry* or Armor: Lose one TOE Strength Point and Pinned. Guns or Trucks: Lose one TOE Strength Point. 2 = As above, except lose two points. *If the Infantry is in Trucks, eliminate one Truck Point.',
    source: {
      sourceId: BARRAGE_CRT_SOURCES.chart.sourceId,
      pdfPage: BARRAGE_CRT_SOURCES.chart.pdfPage,
      reference: 'chart [12.6] Barrage Against Land Units CRT, notes below the table',
    },
  },
];

/** Look up a table row by target class and result; throws on unknown pairs. */
export function getBarrageCrtRow(
  targetClass: BarrageTargetClass,
  result: BarrageResult,
): BarrageCrtRow {
  const found = BARRAGE_CRT_ROWS.find(
    (r) => r.targetClass === targetClass && r.result === result,
  );
  if (!found) {
    throw new TypeError(
      `No chart [12.6] barrage row for target class ${JSON.stringify(targetClass)} with result ${JSON.stringify(result)}`,
    );
  }
  return found;
}

/** Structural validation of the transcribed table; returns a list of issues ([] when clean). */
export function validateBarrageCrtData(): string[] {
  const issues: string[] = [];
  const expectedRowCount = 13;
  if (BARRAGE_CRT_ROWS.length !== expectedRowCount) {
    issues.push(`Expected ${expectedRowCount} rows, found ${BARRAGE_CRT_ROWS.length}`);
  }
  const expectedGroups: Record<BarrageTargetClass, number> = {
    Infantry: 4,
    Armor: 3,
    Gun: 3,
    Truck: 3,
  };
  for (const [targetClass, expectedCount] of Object.entries(expectedGroups)) {
    const count = BARRAGE_CRT_ROWS.filter((r) => r.targetClass === targetClass).length;
    if (count !== expectedCount) {
      issues.push(
        `Target class ${targetClass}: expected ${expectedCount} rows, found ${count}`,
      );
    }
  }
  for (const r of BARRAGE_CRT_ROWS) {
    const label = `${r.targetClass} / ${r.result}`;
    if (r.cells.length !== BARRAGE_POINT_COLUMNS.length) {
      issues.push(`${label}: expected ${BARRAGE_POINT_COLUMNS.length} cells, found ${r.cells.length}`);
    }
    for (const cell of r.cells) {
      if (cell.range !== null) {
        if (cell.range.min < 11 || cell.range.max > 66 || cell.range.min > cell.range.max) {
          issues.push(`${label}: cell ${JSON.stringify(cell.printed)} range outside 11-66 or inverted`);
        }
      }
    }
    for (const key of ['source', 'corroboratingSource'] as const) {
      const ref = r[key];
      if (ref.sourceId === 'S1' && ref.pdfPage !== 97) {
        issues.push(`${label}: ${key} should cite S1 PDF 97, found page ${ref.pdfPage}`);
      }
      if (ref.sourceId === 'S6.4' && ref.pdfPage !== 2) {
        issues.push(`${label}: ${key} should cite S6.4 PDF 2, found page ${ref.pdfPage}`);
      }
    }
  }
  return issues;
}
