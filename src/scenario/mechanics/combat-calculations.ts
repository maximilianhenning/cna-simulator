/**
 * Chart [11.4] — Land Combat Calculations Summary.
 *
 * Transcribed visually from the primary source (S1, PDF page 97) and
 * cross-checked against the duplicate printing (S6.4, PDF page 2, chart
 * 11.4); the two rendered page images are pixel-identical in the chart 11.4
 * area. Formula lines and notes are verbatim, including the printed singular
 * "Actual Anti-armor Point=" and the printed line order in the Close Assault
 * column (notes listed after the Raw formula, before/around the Actual
 * formula, are reproduced here in printed order with the Actual formula
 * extracted into its own field).
 *
 * Conventions:
 * - `rawFormula` / `actualFormula` are the printed formula lines verbatim
 *   (× and ÷ glyphs preserved; spacing around `=` as printed).
 * - `notes` are the remaining printed lines of the block, in printed order.
 */

import { deepFreeze } from '../../engine/json.js';
import type { SourceReference } from '../campaign.js';

export const COMBAT_CALCULATIONS_SOURCES = {
  chart: {
    sourceId: 'S1',
    pdfPage: 97,
    reference: 'chart [11.4] Land Combat Calculations Summary',
  },
  duplicateChart: {
    sourceId: 'S6.4',
    pdfPage: 2,
    reference:
      'chart [11.4] Land Combat Calculations Summary (duplicate printing; rendered page image pixel-identical to S1 PDF 97 in the chart 11.4 area)',
  },
} as const satisfies Record<string, SourceReference>;

export type CombatCalculationActivity = 'barrage' | 'anti-armor' | 'close-assault';

export interface CombatCalculationBlock {
  activity: CombatCalculationActivity;
  /** Printed activity heading, e.g. 'Barrage:', 'Anti-armor:', 'Close Assault'. */
  heading: string;
  /** Printed Raw Points formula line, verbatim. */
  rawFormula: string;
  /** Printed Actual Points formula line, verbatim. */
  actualFormula: string;
  /** Remaining printed lines of the block, verbatim, in printed order. */
  notes: readonly string[];
  source: SourceReference;
  corroboratingSource: SourceReference;
}

export const COMBAT_CALCULATION_ACTIVITIES = [
  'barrage',
  'anti-armor',
  'close-assault',
] as const satisfies readonly CombatCalculationActivity[];

export const COMBAT_CALCULATIONS = deepFreeze({
  barrage: {
    activity: 'barrage',
    heading: 'Barrage:',
    rawFormula:
      'Raw Barrage Points= Sum of the various Ratings × the respective assigned TOE Strength Points',
    actualFormula: 'Actual Barrage Points = Raw Points ÷ 10',
    notes: [
      'Ability to combine to attack a single target is affected by whether the barraging unit is Forward or Back and/or Italian.',
      'Terrain may benefit the target.',
    ],
    source: COMBAT_CALCULATIONS_SOURCES.chart,
    corroboratingSource: COMBAT_CALCULATIONS_SOURCES.duplicateChart,
  },
  'anti-armor': {
    activity: 'anti-armor',
    heading: 'Anti-armor:',
    rawFormula:
      'Raw Anti-armor Points= Sum of the various Ratings × the respective assigned TOE Strength Points',
    // Printed singular "Point" (sic) preserved verbatim.
    actualFormula: 'Actual Anti-armor Point= Raw Points ÷ 10',
    notes: [
      'Terrain may benefit either Player.',
      'Minefields benefit the non-Phasing Player.',
      "Non-phasing Player is benefitted by the Phasing Player's forces having to enter the Non-Phasing Player's hex.",
    ],
    source: COMBAT_CALCULATIONS_SOURCES.chart,
    corroboratingSource: COMBAT_CALCULATIONS_SOURCES.duplicateChart,
  },
  'close-assault': {
    activity: 'close-assault',
    heading: 'Close Assault',
    rawFormula:
      'Raw Close Assault Points= Sum of the Various respective Offensive or Defensive Ratings × the respective assigned TOE Strength Points',
    actualFormula: 'Actual Close Assault Points= Raw Points ÷ 10',
    notes: [
      'Phasing Player may be restricted because he is performing a Probe',
      "Either Player's Ratings may be reduced because their tank TOE Strength Points are not involved in a Combined Arms attack.",
      'Terrain may benefit either Player.',
      'Morale may benefit either Player.',
      'Organizational size of the units involved may benefit either Player.',
      '2:1 superiority in Raw Close Assault Points may benefit either Player.',
      'Minefields may benefit the non-Phasing Player.',
      'Engineer Units may benefit the Phasing Player.',
    ],
    source: COMBAT_CALCULATIONS_SOURCES.chart,
    corroboratingSource: COMBAT_CALCULATIONS_SOURCES.duplicateChart,
  },
} as const satisfies Record<CombatCalculationActivity, CombatCalculationBlock>);

export function getCombatCalculationBlock(
  activity: CombatCalculationActivity,
): CombatCalculationBlock {
  const block = COMBAT_CALCULATIONS[activity];
  if (!block) {
    throw new TypeError(`unknown combat calculation activity ${JSON.stringify(activity)}`);
  }
  return block;
}

/** Structural validation; returns a list of issues (empty when the data is sound). */
export function validateCombatCalculationsData(): string[] {
  const issues: string[] = [];
  for (const activity of COMBAT_CALCULATION_ACTIVITIES) {
    const block: CombatCalculationBlock = COMBAT_CALCULATIONS[activity];
    if (block.activity !== activity) {
      issues.push(`${activity}: block.activity is ${block.activity}`);
    }
    if (block.heading.length === 0) {
      issues.push(`${activity}: empty heading`);
    }
    if (!block.rawFormula.includes('×')) {
      issues.push(`${activity}: rawFormula missing the printed × glyph: ${block.rawFormula}`);
    }
    if (!block.actualFormula.includes('÷ 10')) {
      issues.push(`${activity}: actualFormula missing the printed ÷ 10: ${block.actualFormula}`);
    }
    if (block.notes.length === 0) {
      issues.push(`${activity}: no notes transcribed`);
    }
    for (const key of ['source', 'corroboratingSource'] as const) {
      const ref = block[key];
      if (ref.sourceId === 'S1' && ref.pdfPage !== 97) {
        issues.push(`${activity}: ${key} should cite S1 PDF 97, found page ${ref.pdfPage}`);
      }
      if (ref.sourceId === 'S6.4' && ref.pdfPage !== 2) {
        issues.push(`${activity}: ${key} should cite S6.4 PDF 2, found page ${ref.pdfPage}`);
      }
    }
  }
  return issues;
}
