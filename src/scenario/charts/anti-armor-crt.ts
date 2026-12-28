/**
 * Chart [14.6] — Anti-Armor Fire Combat Results Table.
 *
 * Transcribed visually from the primary source (S1, PDF page 98) and
 * cross-checked cell-by-cell against the duplicate printing (S6.4, PDF page 3,
 * chart 14.6). Both printings agree on every column header, dice row, cell
 * value, and note (the two scans are pixel-identical chart plates; both show
 * the same print speck after the `22` in row 25,26 under column 15, read as
 * 22).
 *
 * Conventions:
 * - Rows are printed as two-die pairs `11,12` … `65,66`: the two dice are
 *   read as a two-digit number, so the valid die rolls are 11-16, 21-26,
 *   …, 61-66 (36 rolls in 18 printed pairs). Each pair parses to an
 *   inclusive range { min: 11, max: 12 } … { min: 65, max: 66 }.
 * - Columns are the Anti-Armor Points bands `0*` through `16+` (17 columns);
 *   the `0*` column applies only if 1...4 Raw Anti-Armor Points (see notes).
 * - A cell prints an integer number of armor-protection points to be lost,
 *   or an en dash `–` meaning no result on that die roll (value === null).
 */

import type { SourceReference } from '../campaign.js';

export const ANTI_ARMOR_CRT_SOURCES = {
  chart: {
    sourceId: 'S1',
    pdfPage: 98,
    reference: 'chart [14.6] Anti-Armor Fire Combat Results Table',
  },
  duplicateChart: {
    sourceId: 'S6.4',
    pdfPage: 3,
    reference:
      'chart [14.6] Anti-Armor Fire Combat Results Table (duplicate printing)',
  },
} as const satisfies Record<string, SourceReference>;

/** Anti-Armor Points column headers, left to right, as printed. */
export const ANTI_ARMOR_POINT_COLUMNS = [
  '0*',
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  '11',
  '12',
  '13',
  '14',
  '15',
  '16+',
] as const;

export interface AntiArmorCrtCell {
  /** Cell text exactly as printed, e.g. '22', or '–'. */
  printed: string;
  /** Armor Protection Points that must be lost; null when the cell prints an en dash. */
  value: number | null;
}

export interface AntiArmorCrtRow {
  /** Dice pair exactly as printed, e.g. '11,12'. */
  diceLabel: string;
  /** Inclusive die range; the printed pair `11,12` parses to { min: 11, max: 12 }. */
  diceRange: { min: number; max: number };
  /** One cell per Anti-Armor Points column (17 cells), in printed column order. */
  cells: AntiArmorCrtCell[];
  source: SourceReference;
  corroboratingSource: SourceReference;
}

function parseCell(printed: string): AntiArmorCrtCell {
  if (printed === '–') {
    return { printed, value: null };
  }
  if (!/^[0-9]{1,2}$/.test(printed)) {
    throw new Error(`Malformed anti-armor CRT cell: ${JSON.stringify(printed)}`);
  }
  return { printed, value: Number(printed) };
}

function row(diceLabel: string, printedCells: readonly string[]): AntiArmorCrtRow {
  if (printedCells.length !== ANTI_ARMOR_POINT_COLUMNS.length) {
    throw new Error(
      `Anti-armor CRT row ${diceLabel} has ${printedCells.length} cells, expected ${ANTI_ARMOR_POINT_COLUMNS.length}`,
    );
  }
  const match = /^([0-9]{2}),([0-9]{2})$/.exec(diceLabel);
  if (!match) {
    throw new Error(`Malformed anti-armor CRT dice label: ${JSON.stringify(diceLabel)}`);
  }
  const min = Number(match[1]);
  const max = Number(match[2]);
  if (min < 11 || max > 66 || min > max) {
    throw new Error(`Anti-armor CRT dice label out of die range 11-66: ${JSON.stringify(diceLabel)}`);
  }
  const label = `chart [14.6] Anti-Armor Fire Combat Results Table, row ${diceLabel}`;
  return {
    diceLabel,
    diceRange: { min, max },
    cells: printedCells.map(parseCell),
    source: { ...ANTI_ARMOR_CRT_SOURCES.chart, reference: label },
    corroboratingSource: { ...ANTI_ARMOR_CRT_SOURCES.duplicateChart, reference: label },
  };
}

/**
 * The 18 dice-pair rows of chart [14.6], in printed (top-to-bottom) order.
 * Row 25,26 column 15 prints `22` followed by a print speck in both the S1
 * and S6.4 plates; transcribed as 22.
 */
export const ANTI_ARMOR_CRT_ROWS: readonly AntiArmorCrtRow[] = [
  row('11,12', ['–', '–', '–', '1', '2', '3', '4', '6', '8', '10', '11', '12', '14', '16', '18', '20', '22']),
  row('13,14', ['–', '–', '–', '1', '3', '4', '5', '6', '8', '10', '11', '13', '15', '17', '19', '20', '22']),
  row('15,16', ['–', '–', '1', '1', '3', '4', '5', '7', '9', '10', '12', '13', '15', '17', '19', '21', '23']),
  row('21,22', ['–', '–', '1', '2', '4', '5', '6', '8', '9', '11', '12', '14', '16', '18', '20', '21', '23']),
  row('23,24', ['–', '–', '1', '2', '4', '5', '6', '8', '10', '11', '13', '14', '16', '18', '20', '22', '24']),
  row('25,26', ['–', '–', '2', '3', '4', '6', '7', '9', '10', '12', '13', '15', '17', '19', '20', '22', '24']),
  row('31,32', ['–', '1', '2', '3', '5', '6', '8', '9', '11', '12', '14', '15', '17', '19', '21', '23', '25']),
  row('33,34', ['–', '1', '2', '3', '5', '7', '8', '10', '11', '13', '14', '16', '18', '20', '21', '23', '25']),
  row('35,36', ['–', '1', '3', '4', '5', '7', '9', '10', '12', '13', '15', '16', '18', '20', '22', '24', '26']),
  row('41,42', ['–', '2', '3', '4', '6', '7', '9', '11', '12', '14', '15', '17', '19', '21', '22', '24', '26']),
  row('43,44', ['–', '2', '3', '5', '6', '8', '10', '11', '13', '14', '16', '17', '19', '21', '23', '25', '27']),
  row('45,46', ['–', '2', '4', '5', '7', '8', '10', '12', '13', '15', '16', '18', '20', '22', '23', '25', '27']),
  row('51,52', ['1', '3', '4', '6', '7', '9', '11', '12', '14', '15', '17', '19', '20', '22', '24', '26', '28']),
  row('53,54', ['1', '3', '4', '6', '8', '9', '11', '13', '14', '16', '17', '20', '21', '23', '25', '27', '29']),
  row('55,56', ['1', '3', '5', '7', '8', '10', '12', '13', '15', '16', '19', '21', '22', '24', '26', '28', '30']),
  row('61,62', ['1', '4', '5', '7', '8', '10', '12', '14', '15', '17', '19', '22', '23', '25', '27', '29', '31']),
  row('63,64', ['1', '4', '6', '8', '9', '11', '13', '14', '16', '18', '21', '22', '24', '26', '28', '29', '32']),
  row('65,66', ['2', '4', '6', '8', '9', '11', '13', '15', '17', '19', '21', '23', '24', '26', '28', '30', '32']),
];

/**
 * Notes printed beneath the table (wrapped paragraphs transcribed verbatim;
 * lines joined with single spaces; italics/bold not preserved). Three
 * printed blocks: the `0*` footnote, the Modifiers paragraph, and the Terrain
 * paragraph.
 */
export const ANTI_ARMOR_CRT_NOTES: ReadonlyArray<{ text: string; source: SourceReference }> = [
  {
    text: '*Only if 1...4 Raw Anti-Armor Points (before any terrain effects). Nr = Number of Armor Protection Points that must be lost.',
    source: {
      sourceId: ANTI_ARMOR_CRT_SOURCES.chart.sourceId,
      pdfPage: ANTI_ARMOR_CRT_SOURCES.chart.pdfPage,
      reference: 'chart [14.6] Anti-Armor Fire Combat Results Table, footnote below the table',
    },
  },
  {
    text: 'Modifiers: Phasing Player decreases his dice roll by one row (an 11 or 12 is unaffected).',
    source: {
      sourceId: ANTI_ARMOR_CRT_SOURCES.chart.sourceId,
      pdfPage: ANTI_ARMOR_CRT_SOURCES.chart.pdfPage,
      reference: 'chart [14.6] Anti-Armor Fire Combat Results Table, Modifiers paragraph',
    },
  },
  {
    text: 'Terrain: Shift left one column if the non-Phasing Player’s units are in Level 1 Fortification, Rough or Heavy Vegetation. Shift left two columns if the non-Phasing Player’s units are in a Level two or three Fortification or Mountain hex. In addition, shift left one column if all of the attacking forces are attacking through a slope hexside, or shift left two columns if all of the attacking forces are attacking through a ridge hexside, or the attacker only shifts two columns left if attacking down an escarpment hexside (his forces may not be harmed). A shift to less than zero is treated as zero Anti-Armor Points.',
    source: {
      sourceId: ANTI_ARMOR_CRT_SOURCES.chart.sourceId,
      pdfPage: ANTI_ARMOR_CRT_SOURCES.chart.pdfPage,
      reference: 'chart [14.6] Anti-Armor Fire Combat Results Table, Terrain paragraph',
    },
  },
];

/**
 * Look up the table row covering a two-die roll read as a two-digit number
 * (valid rolls: 11-16, 21-26, …, 61-66); throws on any other value.
 */
export function getAntiArmorCrtRow(dice: number): AntiArmorCrtRow {
  const found = ANTI_ARMOR_CRT_ROWS.find(
    (r) => dice >= r.diceRange.min && dice <= r.diceRange.max,
  );
  if (!found) {
    throw new TypeError(
      `No chart [14.6] anti-armor row for die roll ${JSON.stringify(dice)} (expected 11-66)`,
    );
  }
  return found;
}

/** Column index for a number of Anti-Armor Points: 0 -> '0*', 1-15 -> that column, 16+ -> '16+'. */
export function antiArmorColumnIndex(antiArmorPoints: number): number {
  if (!Number.isInteger(antiArmorPoints) || antiArmorPoints < 0) {
    throw new TypeError(
      `Anti-Armor Points must be a non-negative integer, got ${JSON.stringify(antiArmorPoints)}`,
    );
  }
  if (antiArmorPoints === 0) return 0;
  if (antiArmorPoints <= 15) return antiArmorPoints;
  return ANTI_ARMOR_POINT_COLUMNS.length - 1;
}

export interface AntiArmorFireResult {
  row: AntiArmorCrtRow;
  columnIndex: number;
  columnHeader: string;
  cell: AntiArmorCrtCell;
  /** Armor Protection Points that must be lost; null when the cell prints an en dash. */
  armorPointsLost: number | null;
}

/** Resolve chart [14.6] for a die roll and a number of Anti-Armor Points. */
export function resolveAntiArmorFire(dice: number, antiArmorPoints: number): AntiArmorFireResult {
  const r = getAntiArmorCrtRow(dice);
  const columnIndex = antiArmorColumnIndex(antiArmorPoints);
  const cell = r.cells[columnIndex];
  if (!cell) {
    throw new Error(`Chart [14.6] row ${r.diceLabel} has no cell for column index ${columnIndex}`);
  }
  const columnHeader = ANTI_ARMOR_POINT_COLUMNS[columnIndex];
  if (columnHeader === undefined) {
    throw new Error(`Chart [14.6] column index ${columnIndex} has no printed header`);
  }
  return { row: r, columnIndex, columnHeader, cell, armorPointsLost: cell.value };
}

/** Structural validation of the transcribed table; returns a list of issues ([] when clean). */
export function validateAntiArmorCrtData(): string[] {
  const issues: string[] = [];
  const expectedRowCount = 18;
  if (ANTI_ARMOR_CRT_ROWS.length !== expectedRowCount) {
    issues.push(`Expected ${expectedRowCount} rows, found ${ANTI_ARMOR_CRT_ROWS.length}`);
  }
  const expectedColumnCount = ANTI_ARMOR_POINT_COLUMNS.length;
  // Expected printed dice-pair sequence: 11,12 / 13,14 / 15,16 / 21,22 / ... / 65,66.
  const expectedDiceLabels = [1, 2, 3, 4, 5, 6].flatMap((tens) =>
    [1, 3, 5].map((units) => `${tens}${units},${tens}${units + 1}`),
  );
  if (ANTI_ARMOR_CRT_ROWS.length !== expectedDiceLabels.length) {
    issues.push(`Expected ${expectedDiceLabels.length} dice-pair rows, found ${ANTI_ARMOR_CRT_ROWS.length}`);
  }
  for (const [i, r] of ANTI_ARMOR_CRT_ROWS.entries()) {
    const label = r.diceLabel;
    if (expectedDiceLabels[i] !== label) {
      issues.push(`${label}: dice-pair out of sequence (expected ${expectedDiceLabels[i] ?? 'none'})`);
    }
    if (r.cells.length !== expectedColumnCount) {
      issues.push(`${label}: expected ${expectedColumnCount} cells, found ${r.cells.length}`);
    }
    for (const cell of r.cells) {
      if (cell.value !== null) {
        if (!Number.isInteger(cell.value) || cell.value < 0 || cell.value > 99) {
          issues.push(`${label}: cell ${JSON.stringify(cell.printed)} value out of range`);
        }
        if (String(cell.value) !== cell.printed) {
          issues.push(`${label}: cell printed ${JSON.stringify(cell.printed)} does not match value ${cell.value}`);
        }
      }
    }
    for (const key of ['source', 'corroboratingSource'] as const) {
      const ref = r[key];
      if (ref.sourceId === 'S1' && ref.pdfPage !== 98) {
        issues.push(`${label}: ${key} should cite S1 PDF 98, found page ${ref.pdfPage}`);
      }
      if (ref.sourceId === 'S6.4' && ref.pdfPage !== 3) {
        issues.push(`${label}: ${key} should cite S6.4 PDF 3, found page ${ref.pdfPage}`);
      }
    }
  }
  const lastRow = ANTI_ARMOR_CRT_ROWS[ANTI_ARMOR_CRT_ROWS.length - 1];
  if (!lastRow || lastRow.diceRange.max !== 66) {
    issues.push(`Last row should end at die 66, found ${lastRow?.diceLabel ?? 'none'}`);
  }
  return issues;
}
