/**
 * Rule area 17.0 — Morale.
 *
 * Sources (all visually verified against the rendered page images):
 *   - Rule text cases 17.0–17.28 .............. S1 PDF 27 (continues on PDF 28)
 *   - Rule text cases 17.3 (Training) and 17.5 (Voluntary Surrender) ... S1 PDF 28
 *   - chart [17.4] Morale Modifier Table ....... S1 PDF 100 (top-left chart)
 *   - chart [17.6] Training ................... S1 PDF 100 (top-right chart) — see SI-019
 *
 * chart [17.4] is transcribed literally, cell by cell, including the printed
 * gap in row −4 (valid roll 56 is covered by no cell; every other row covers
 * all 36 valid two-dice rolls). The gap is NOT silently repaired — lookups
 * on that single cell fail loudly and the ambiguity is logged as SI-018
 * (needs-human) in docs/source-issues.md.
 *
 * chart [17.6] per-unit-type Operations-Stage requirements were read
 * inconsistently between two zoomed reads of S1 PDF 100 (Commando 12 vs 10,
 * Commonwealth 6 vs 12); the values are therefore NOT transcribed and
 * `trainingStagesRequiredByChart17_6()` fails loudly pending SI-019
 * (needs-human) in docs/source-issues.md.
 *
 * Dice-roll convention: a two-dice roll is written as a two-digit number whose
 * digits are the two dice (each 1–6), so valid rolls are 11…66 excluding any
 * number containing a digit 0 or 7–9 (e.g. 17, 20, 70 are impossible). Chart
 * ranges such as "34…41" therefore span the impossible 37–40 gap and are
 * stored as plain inclusive [lo, hi] numeric ranges over the 11–66 roll space.
 */

import { deepFreeze } from '../../engine/json.js';
import type { SourceReference } from '../campaign.js';
import { battleCohesion } from '../cohesion.js';
import type { CohesionUnit } from '../cohesion.js';

export const MORALE_SOURCES = {
  rules: { sourceId: 'S1', pdfPage: 27, reference: '17.0–17.28 (rule text continues on PDF 28)' },
  trainingAndVoluntarySurrender: { sourceId: 'S1', pdfPage: 28, reference: '17.3 Training, 17.5 Voluntary Surrender' },
  chart17_4: { sourceId: 'S1', pdfPage: 100, reference: 'chart [17.4] Morale Modifier Table (top-left chart)' },
  chart17_6: { sourceId: 'S1', pdfPage: 100, reference: 'chart [17.6] Training (top-right chart; values pending SI-019)' },
} as const satisfies Record<string, SourceReference>;

export const MORALE_RULE_IDS = {
  general: 'cna.17.0',
  fixedRating: 'cna.17.11',
  cohesionAdjustment: 'cna.17.21',
  chartLookup: 'cna.17.22',
  adjustedClamp: 'cna.17.23',
  edgeRows: 'cna.17.24',
  surrenderResult: 'cna.17.25',
  surrenderExceptions: 'cna.17.26',
  mixedCohesionLargestUnit: 'cna.17.27',
  rommelBonus: 'cna.17.28',
  trainingRatings: 'cna.17.31',
  commonwealthTrainingAreas: 'cna.17.32',
  noCpExpenditure: 'cna.17.33',
  sixStagesRaise: 'cna.17.34',
  battalionPresent: 'cna.17.35',
  optionalPermanent: 'cna.17.36',
  trainingAreas: 'cna.17.37',
  maySurrender: 'cna.17.51',
  conditions: 'cna.17.52',
  anyEnemyCombatUnit: 'cna.17.53',
  acceptanceCost: 'cna.17.54',
  partialDestruction: 'cna.17.55',
  destructionRoll: 'cna.17.56',
} as const;

/** Basic Morale Ratings on the OA sheets run from +3 to −3 (17.0). */
export const MAX_BASIC_MORALE = 3;
export const MIN_BASIC_MORALE = -3;
/** Adjusted Basic Morale is limited to +3/−3 (17.23, chart [17.4] footnote). */
export const MAX_ADJUSTED_MORALE = 3;
export const MIN_ADJUSTED_MORALE = -3;
/** Chart [17.4] edge rows: cohesion ≥ +8 uses the "+8+" row, ≤ −17 the "−17−" row (17.24). */
export const MORALE_CHART_TOP_ROW_LEVEL = 8;
export const MORALE_CHART_BOTTOM_ROW_LEVEL = -17;
/** 17.26: a unit whose Basic Morale is at least +1 ignores Surrender results … */
export const SURRENDER_IGNORE_MIN_BASIC_MORALE = 1;
/** … unless its cohesion is at or below −11 … */
export const SURRENDER_IGNORE_COHESION_LIMIT = -11;
/** … or the enemy is at least 3× its strength (17.26). */
export const SURRENDER_IGNORE_ENEMY_STRENGTH_RATIO = 3;
/** 17.26: an ignored Surrender result is treated as a −4 modifier. */
export const SURRENDER_IGNORED_TREATED_AS_MODIFIER = -4;
/** 17.28: Axis units stacked with Rommel at the instant of assault add +1 more. */
export const ROMMEL_ADJUSTED_MORALE_BONUS = 1;
/** 17.34: each completed training period raises the Untrained rating by +1, never above the designated Basic Morale. */
export const TRAINING_RAISE_PER_COMPLETED_PERIOD = 1;
/** 17.35: the combat battalion must be present each Operations Stage at ≥ ½ TOE strength. */
export const TRAINING_MIN_TOE_STRENGTH_FRACTION = 0.5;
/** 17.54: the enemy must accept a voluntary surrender by expending 2 CPs. */
export const VOLUNTARY_SURRENDER_ACCEPTANCE_COST_CP = 2;
/** 17.56: one die; tanks+guns destroyed = (die−1)×10% of TOE SP, trucks = (die−1)×20%, fractions rounded down. */
export const VOLUNTARY_SURRENDER_TANKS_GUNS_PERCENT_PER_DIE = 10;
export const VOLUNTARY_SURRENDER_TRUCKS_PERCENT_PER_DIE = 20;

export type MoraleModifierColumn = '+4' | '+3' | '+2' | '+1' | 'NO' | '-1' | '-2' | '-3' | '-4' | 'SURR';

/** Printed column headings of chart [17.4], left to right. */
export const MORALE_MODIFIER_COLUMNS: readonly MoraleModifierColumn[] = deepFreeze([
  '+4', '+3', '+2', '+1', 'NO', '-1', '-2', '-3', '-4', 'SURR',
]);

/** A printed cell is a list of inclusive two-digit dice ranges; an empty list is the printed en-dash "–". */
export type MoraleChartCell = readonly (readonly [number, number])[];

export interface MoraleChartRow {
  /** Disorganization (cohesion) level key; 8 is the printed "+8+" row, −17 the printed "−17−" row (17.24). */
  level: number;
  /** Cells in MORALE_MODIFIER_COLUMNS order. */
  cells: readonly MoraleChartCell[];
}

/** chart [17.4] footnote, verbatim (S1 PDF 100). */
export const MORALE_CHART_17_4_FOOTNOTE =
  'NO = No change to the unit\'s Basic Morale. SURR = All of the units Surrender. (exception: See case 17.26.) Number = Add (or subtract) that number to the unit\'s Basic Morale for that combat. Note limitations on maximum and minimum adjusted Basic Morale.';

function row(level: number, ...cells: readonly (readonly (readonly [number, number])[])[]): MoraleChartRow {
  return { level, cells: deepFreeze(cells.map(cell => deepFreeze(cell))) };
}

const DASH: readonly [number, number][] = [];

/**
 * chart [17.4] Morale Modifier Table, transcribed cell by cell from S1 PDF 100
 * (top-left chart), printed top-to-bottom from "+8+" down to "−17−".
 * Row −4 prints no cell covering roll 56 (SI-018, needs-human); transcribed literally.
 */
export const MORALE_CHART_17_4: readonly MoraleChartRow[] = deepFreeze([
  row(8,  [[11, 26]], [[31, 46]], [[51, 65]], [[66, 66]], DASH, DASH, DASH, DASH, DASH, DASH),
  row(7,  [[11, 16]], [[21, 36]], [[41, 56]], [[61, 66]], DASH, DASH, DASH, DASH, DASH, DASH),
  row(6,  [[11, 12]], [[13, 25]], [[26, 36]], [[41, 66]], DASH, DASH, DASH, DASH, DASH, DASH),
  row(5,  [[11, 11]], [[12, 21]], [[22, 33]], [[34, 65]], [[66, 66]], DASH, DASH, DASH, DASH, DASH),
  row(4,  DASH, [[11, 14]], [[15, 31]], [[32, 56]], [[61, 66]], DASH, DASH, DASH, DASH, DASH),
  row(3,  DASH, [[11, 13]], [[14, 21]], [[22, 44]], [[45, 66]], DASH, DASH, DASH, DASH, DASH),
  row(2,  DASH, DASH, [[11, 12]], [[13, 36]], [[41, 66]], DASH, DASH, DASH, DASH, DASH),
  row(1,  DASH, DASH, DASH, [[11, 26]], [[31, 66]], DASH, DASH, DASH, DASH, DASH),
  row(0,  DASH, DASH, DASH, [[11, 11]], [[12, 65]], [[66, 66]], DASH, DASH, DASH, DASH),
  row(-1, DASH, DASH, DASH, DASH, [[11, 54]], [[55, 65]], [[66, 66]], DASH, DASH, DASH),
  row(-2, DASH, DASH, DASH, DASH, [[11, 46]], [[51, 56]], [[61, 66]], DASH, DASH, DASH),
  row(-3, DASH, DASH, DASH, DASH, [[11, 42]], [[43, 46]], [[51, 66]], DASH, DASH, DASH),
  // Printed gap: roll 56 is covered by no cell in this row (SI-018, needs-human).
  row(-4, DASH, DASH, DASH, DASH, [[11, 33]], [[34, 41]], [[42, 55]], [[61, 66]], DASH, DASH),
  row(-5, DASH, DASH, DASH, DASH, [[11, 23]], [[24, 32]], [[33, 46]], [[51, 66]], DASH, DASH),
  row(-6, DASH, DASH, DASH, DASH, [[11, 12]], [[13, 25]], [[26, 36]], [[41, 63]], [[64, 66]], DASH),
  row(-7, DASH, DASH, DASH, DASH, [[11, 11]], [[12, 16]], [[21, 33]], [[34, 51]], [[52, 63]], [[64, 66]]),
  row(-8, DASH, DASH, DASH, DASH, DASH, [[11, 13]], [[14, 31]], [[32, 44]], [[45, 61]], [[62, 66]]),
  row(-9, DASH, DASH, DASH, DASH, DASH, [[11, 11]], [[12, 26]], [[31, 41]], [[42, 55]], [[56, 66]]),
  row(-10, DASH, DASH, DASH, DASH, DASH, DASH, [[11, 21]], [[22, 34]], [[35, 53]], [[54, 66]]),
  row(-11, DASH, DASH, DASH, DASH, DASH, DASH, [[11, 14]], [[15, 33]], [[34, 46]], [[51, 66]]),
  row(-12, DASH, DASH, DASH, DASH, DASH, DASH, [[11, 11]], [[12, 26]], [[31, 44]], [[45, 66]]),
  row(-13, DASH, DASH, DASH, DASH, DASH, DASH, [[11, 11]], [[12, 21]], [[22, 36]], [[41, 66]]),
  row(-14, DASH, DASH, DASH, DASH, DASH, DASH, DASH, [[11, 16]], [[21, 33]], [[34, 66]]),
  row(-15, DASH, DASH, DASH, DASH, DASH, DASH, DASH, [[11, 11]], [[12, 26]], [[31, 66]]),
  row(-16, DASH, DASH, DASH, DASH, DASH, DASH, DASH, DASH, [[11, 21]], [[22, 66]]),
  row(-17, DASH, DASH, DASH, DASH, DASH, DASH, DASH, DASH, DASH, [[11, 66]]),
]);

/** Printed row order of chart [17.4], top ("+8+") to bottom ("−17−"). */
export const MORALE_CHART_ROW_LEVELS: readonly number[] = deepFreeze(
  MORALE_CHART_17_4.map(entry => entry.level),
);

export type MoraleChartResult =
  | { kind: 'modifier'; modifier: number }
  | { kind: 'none' }
  | { kind: 'surrender' };

function isValidRollDigitPart(roll: number): boolean {
  const tens = Math.floor(roll / 10);
  const ones = roll % 10;
  return tens >= 1 && tens <= 6 && ones >= 1 && ones <= 6;
}

/** A valid chart [17.4] roll is a two-digit number with both digits 1–6 (11…66, no 0/7–9 digits). */
export function isValidMoraleDiceRoll(roll: number): boolean {
  return Number.isInteger(roll) && roll >= 11 && roll <= 66 && isValidRollDigitPart(roll);
}

function assertValidRoll(roll: number): void {
  if (!Number.isInteger(roll)) {
    throw new TypeError(`Two-dice roll must be an integer; received ${roll}`);
  }
  if (!isValidMoraleDiceRoll(roll)) {
    throw new RangeError(`Invalid two-dice roll ${roll}: chart [17.4] rolls are 11–66 with both digits 1–6`);
  }
}

function assertCohesionInteger(cohesionLevel: number): void {
  if (!Number.isInteger(cohesionLevel)) {
    throw new TypeError(`Cohesion level must be an integer; received ${cohesionLevel}`);
  }
}

/**
 * 17.24: cohesion levels at or above +8 use the printed "+8+" row; at or
 * below −17 use the printed "−17−" row. Returns the chart row key.
 */
export function moraleChartRowLevel(cohesionLevel: number): number {
  assertCohesionInteger(cohesionLevel);
  if (cohesionLevel >= MORALE_CHART_TOP_ROW_LEVEL) {
    return MORALE_CHART_TOP_ROW_LEVEL;
  }
  if (cohesionLevel <= MORALE_CHART_BOTTOM_ROW_LEVEL) {
    return MORALE_CHART_BOTTOM_ROW_LEVEL;
  }
  return cohesionLevel;
}

function findRow(level: number): MoraleChartRow {
  const found = MORALE_CHART_17_4.find(entry => entry.level === level);
  if (found === undefined) {
    throw new RangeError(`chart [17.4] has no row for level ${level}`);
  }
  return found;
}

/**
 * 17.22: look up chart [17.4] with the unit's Cohesion (Disorganization) Level
 * as the row (edge-clamped per 17.24) and the two-dice roll as the column.
 * Returns the printed cell: a morale modifier, NO change, or SURR (17.25).
 * Row −4 / roll 56 has no printed cell (SI-018) and fails loudly.
 */
export function moraleChartResult(cohesionLevel: number, roll: number): MoraleChartResult {
  const rowLevel = moraleChartRowLevel(cohesionLevel);
  assertValidRoll(roll);
  const chartRow = findRow(rowLevel);
  for (let columnIndex = 0; columnIndex < MORALE_MODIFIER_COLUMNS.length; columnIndex += 1) {
    const column = MORALE_MODIFIER_COLUMNS[columnIndex] as MoraleModifierColumn;
    const cell = chartRow.cells[columnIndex] as MoraleChartCell;
    if (cell.some(([lo, hi]) => roll >= lo && roll <= hi)) {
      if (column === 'NO') {
        return { kind: 'none' };
      }
      if (column === 'SURR') {
        return { kind: 'surrender' };
      }
      return { kind: 'modifier', modifier: Number(column) };
    }
  }
  throw new RangeError(
    `chart [17.4] row ${rowLevel} prints no cell covering roll ${roll} (SI-018, needs-human); refusing to invent a result`,
  );
}

function assertBasicMorale(basicMorale: number): void {
  if (!Number.isInteger(basicMorale)) {
    throw new TypeError(`Basic Morale Rating must be an integer; received ${basicMorale}`);
  }
  if (basicMorale < MIN_BASIC_MORALE || basicMorale > MAX_BASIC_MORALE) {
    throw new RangeError(`Basic Morale Rating must be within +3…−3 (17.0); received ${basicMorale}`);
  }
}

function clampAdjustedMorale(value: number): number {
  // 17.23: adjusted Basic Morale limited to +3/−3.
  return Math.max(MIN_ADJUSTED_MORALE, Math.min(MAX_ADJUSTED_MORALE, value));
}

/**
 * 17.23 + 17.28: adjusted Basic Morale = Basic Morale + chart modifier
 * (+1 more if Axis stacked with Rommel at the instant of assault, 17.28),
 * clamped to +3/−3. `modifier` 0 stands for the printed NO cell.
 */
export function adjustedMoraleRating(
  basicMorale: number,
  modifier: number,
  options?: { rommelStacked?: boolean | undefined },
): number {
  assertBasicMorale(basicMorale);
  if (!Number.isInteger(modifier) || modifier < -4 || modifier > 4) {
    throw new RangeError(`Morale modifier must be an integer within −4…+4; received ${modifier}`);
  }
  const rommel = options?.rommelStacked === true ? ROMMEL_ADJUSTED_MORALE_BONUS : 0;
  return clampAdjustedMorale(basicMorale + modifier + rommel);
}

export type AssaultMoraleOutcome =
  | { kind: 'assault'; adjustedMorale: number; modifier: number }
  | { kind: 'surrender' }
  | { kind: 'mutual-surrender-ignored' };

/**
 * Full 17.2x resolution for one side at the instant of Close Assault.
 *
 * - 17.22 chart [17.4] lookup (row edge-clamped per 17.24).
 * - 17.25: a SURR result means all of the unit's units Surrender.
 * - 17.26: if BOTH sides roll SURR the result is ignored — no assault occurs
 *   and both sides remain Engaged. A unit with Basic Morale ≥ +1 otherwise
 *   ignores a SURR result (treated as a −4 modifier) UNLESS its cohesion
 *   is ≤ −11 or the enemy is at least 3× its strength.
 * - 17.23/17.28: adjusted morale clamped to ±3, with the Rommel +1.
 *
 * `cohesionLevel` must already be the battle cohesion when several units with
 * differing cohesion are involved (17.27 → Largest Unit Rule 6.27, see
 * `assaultCohesionLevel`).
 */
export function resolveAssaultMorale(args: {
  basicMorale: number;
  cohesionLevel: number;
  roll: number;
  enemyResultIsSurrender: boolean;
  enemyStrengthAtLeast3x: boolean;
  rommelStacked?: boolean;
}): AssaultMoraleOutcome {
  const { basicMorale, cohesionLevel, roll, enemyResultIsSurrender, enemyStrengthAtLeast3x } = args;
  assertBasicMorale(basicMorale);
  const raw = moraleChartResult(cohesionLevel, roll);
  if (raw.kind === 'surrender') {
    if (enemyResultIsSurrender) {
      // 17.26: both sides SURR — ignored, no assault, both sides Engaged.
      return { kind: 'mutual-surrender-ignored' };
    }
    const ignoresSurrender =
      basicMorale >= SURRENDER_IGNORE_MIN_BASIC_MORALE &&
      cohesionLevel > SURRENDER_IGNORE_COHESION_LIMIT &&
      !enemyStrengthAtLeast3x;
    if (!ignoresSurrender) {
      // 17.25: all of the unit's units Surrender (prisoners per Section 28.0).
      return { kind: 'surrender' };
    }
    // 17.26 exception: treated as a −4 modifier instead.
    return {
      kind: 'assault',
      modifier: SURRENDER_IGNORED_TREATED_AS_MODIFIER,
      adjustedMorale: adjustedMoraleRating(basicMorale, SURRENDER_IGNORED_TREATED_AS_MODIFIER, {
        rommelStacked: args.rommelStacked,
      }),
    };
  }
  const modifier = raw.kind === 'none' ? 0 : raw.modifier;
  return {
    kind: 'assault',
    modifier,
    adjustedMorale: adjustedMoraleRating(basicMorale, modifier, { rommelStacked: args.rommelStacked }),
  };
}

/**
 * 17.27: when units of differing Cohesion are in the same assault, the
 * Disorganization Level used is the battle cohesion per the Largest Unit Rule
 * (6.27) — delegates to the existing `battleCohesion` implementation.
 */
export function assaultCohesionLevel(units: readonly CohesionUnit[]): number {
  return battleCohesion(units).cohesionLevel;
}

/* ------------------------------------------------------------------ */
/* 17.3 Training                                                       */
/* ------------------------------------------------------------------ */

/**
 * 17.34: every completed training period raises the Untrained (parenthesized)
 * rating by +1 (17.31 two ratings on the OA sheet), never above the
 * designated Basic Morale. The number of Operations Stages per raise per unit
 * type is chart [17.6] (S1 PDF 100), whose values are pending SI-019.
 */
export function raiseUntrainedMoraleRating(untrainedRating: number, designatedBasicMorale: number): number {
  assertBasicMorale(untrainedRating);
  assertBasicMorale(designatedBasicMorale);
  return Math.min(
    designatedBasicMorale,
    untrainedRating + TRAINING_RAISE_PER_COMPLETED_PERIOD,
  );
}

/**
 * 17.33: NO CP expenditure is allowed during an Operations Stage in which a
 * unit trains, and training is interrupted (does not count) otherwise.
 */
export function trainingCountsThisOperationsStage(args: {
  cpExpendedDuringStage: number;
  interrupted: boolean;
}): boolean {
  if (typeof args.cpExpendedDuringStage !== 'number' || !Number.isFinite(args.cpExpendedDuringStage)) {
    throw new TypeError('cpExpendedDuringStage must be a finite number');
  }
  if (typeof args.interrupted !== 'boolean') {
    throw new TypeError('interrupted must be a boolean');
  }
  if (args.interrupted) {
    return false;
  }
  return args.cpExpendedDuringStage === 0;
}

/**
 * 17.35: the combat battalion must be present in the training area each
 * Operations Stage and be at ≥ ½ TOE strength; instruction battalions do not
 * count against stacking (caller-side concern).
 */
export function combatBattalionPresentForTraining(args: { present: boolean; toeStrengthFraction: number }): boolean {
  if (typeof args.present !== 'boolean') {
    throw new TypeError('present must be a boolean');
  }
  if (typeof args.toeStrengthFraction !== 'number' || !Number.isFinite(args.toeStrengthFraction)) {
    throw new TypeError('toeStrengthFraction must be a finite number');
  }
  return args.present && args.toeStrengthFraction >= TRAINING_MIN_TOE_STRENGTH_FRACTION;
}

/**
 * chart [17.6] (S1 PDF 100, top-right) prints the Operations Stages of training
 * required per unit type. Two independent zoomed reads of the page disagreed
 * (Commando 12 vs 10; Commonwealth unit 6 vs 12), so the values are NOT
 * transcribed here; this fails loudly pending the needs-human ruling SI-019.
 */
export function trainingStagesRequiredByChart17_6(_unitType: string): number {
  throw new Error(
    'chart [17.6] per-unit-type Operations-Stage values are pending needs-human ruling SI-019 ' +
      '(conflicting zoomed reads of S1 PDF 100); refusing to invent values',
  );
}

/* ------------------------------------------------------------------ */
/* 17.5 Voluntary surrender                                           */
/* ------------------------------------------------------------------ */

export interface VoluntarySurrenderConditions {
  /** 17.52: may NOT voluntarily surrender during Combat Segment steps b–f. */
  duringCombatSegmentStepsBtoF: boolean;
  /** 17.52: ALL units and RPs in the hex must be surrendered. */
  allUnitsAndRpsInHexSurrendered: boolean;
  /** 17.52/17.53: an adjacent enemy combat unit able to move into the hex must exist. */
  adjacentEnemyCombatUnitAbleToMoveIn: boolean;
}

/**
 * 17.51–17.53: a unit may voluntarily surrender only if not during Combat
 * Segment steps b–f, all units/RPs in the hex are surrendered, and an adjacent
 * enemy combat unit (any enemy combat unit, 17.53) able to move into the hex
 * is present.
 */
export function canVoluntarilySurrender(conditions: VoluntarySurrenderConditions): boolean {
  for (const key of Object.keys(conditions) as (keyof VoluntarySurrenderConditions)[]) {
    if (typeof conditions[key] !== 'boolean') {
      throw new TypeError(`${key} must be a boolean`);
    }
  }
  return (
    !conditions.duringCombatSegmentStepsBtoF &&
    conditions.allUnitsAndRpsInHexSurrendered &&
    conditions.adjacentEnemyCombatUnitAbleToMoveIn
  );
}

/**
 * 17.56: destruction of materiel on voluntary surrender — one die;
 * tanks+guns lose (die−1)×10% of TOE SP, trucks lose (die−1)×20% of TOE SP.
 * Returns the printed percentages; a roll of 4 gives 30% / 60%.
 */
export function voluntarySurrenderDestructionPercentages(dieRoll: number): {
  tanksAndGunsPercent: number;
  trucksPercent: number;
} {
  if (!Number.isInteger(dieRoll) || dieRoll < 1 || dieRoll > 6) {
    throw new RangeError(`Destruction die roll must be an integer 1–6; received ${dieRoll}`);
  }
  return {
    tanksAndGunsPercent: (dieRoll - 1) * VOLUNTARY_SURRENDER_TANKS_GUNS_PERCENT_PER_DIE,
    trucksPercent: (dieRoll - 1) * VOLUNTARY_SURRENDER_TRUCKS_PERCENT_PER_DIE,
  };
}

/** 17.56: fractions rounded DOWN — destroyed SP = floor(TOE SP × percent / 100). */
export function destroyedStrengthPoints(toeStrengthPoints: number, percent: number): number {
  if (typeof toeStrengthPoints !== 'number' || !Number.isFinite(toeStrengthPoints) || toeStrengthPoints < 0) {
    throw new RangeError(`TOE strength points must be a non-negative finite number; received ${toeStrengthPoints}`);
  }
  if (typeof percent !== 'number' || !Number.isFinite(percent) || percent < 0) {
    throw new RangeError(`percent must be a non-negative finite number; received ${percent}`);
  }
  return Math.floor((toeStrengthPoints * percent) / 100);
}

/* ------------------------------------------------------------------ */
/* Structural validator                                                */
/* ------------------------------------------------------------------ */

/** Counts the valid two-dice rolls (11–66, digits 1–6) inside [lo, hi]. */
export function countValidRollsInRange(lo: number, hi: number): number {
  let count = 0;
  for (let roll = lo; roll <= hi; roll += 1) {
    if (isValidMoraleDiceRoll(roll)) {
      count += 1;
    }
  }
  return count;
}

/**
 * Structural validation of the transcribed chart [17.4]: row levels, column
 * counts, range sanity, disjointness, and per-row roll coverage. Every row
 * except −4 must cover all 36 valid rolls; row −4 must cover exactly 35 with
 * the single documented gap at roll 56 (SI-018) — this pins the printed gap
 * rather than hiding it. Returns a list of issues; empty means clean.
 */
export function validateMoraleChartData(): string[] {
  const issues: string[] = [];
  const expectedLevels: number[] = [];
  for (let level = MORALE_CHART_TOP_ROW_LEVEL; level >= MORALE_CHART_BOTTOM_ROW_LEVEL; level -= 1) {
    expectedLevels.push(level);
  }
  if (MORALE_CHART_17_4.length !== expectedLevels.length) {
    issues.push(`chart [17.4] must have ${expectedLevels.length} rows; found ${MORALE_CHART_17_4.length}`);
  }
  MORALE_CHART_17_4.forEach((chartRow, index) => {
    const expectedLevel = expectedLevels[index];
    if (chartRow.level !== expectedLevel) {
      issues.push(`row ${index}: expected level ${expectedLevel}, found ${chartRow.level}`);
    }
    if (chartRow.cells.length !== MORALE_MODIFIER_COLUMNS.length) {
      issues.push(`row ${chartRow.level}: expected ${MORALE_MODIFIER_COLUMNS.length} cells, found ${chartRow.cells.length}`);
    }
    const covered: number[] = [];
    chartRow.cells.forEach((cell, columnIndex) => {
      const column = MORALE_MODIFIER_COLUMNS[columnIndex];
      let previousHi = 0;
      for (const [lo, hi] of cell) {
        if (!Number.isInteger(lo) || !Number.isInteger(hi) || lo > hi) {
          issues.push(`row ${chartRow.level} column ${column}: malformed range [${lo}, ${hi}]`);
          continue;
        }
        if (!isValidMoraleDiceRoll(lo) || !isValidMoraleDiceRoll(hi)) {
          issues.push(`row ${chartRow.level} column ${column}: range endpoint [${lo}, ${hi}] is not a valid roll number`);
        }
        if (lo <= previousHi) {
          issues.push(`row ${chartRow.level} column ${column}: overlapping ranges at [${lo}, ${hi}]`);
        }
        previousHi = hi;
        for (let roll = lo; roll <= hi; roll += 1) {
          if (isValidMoraleDiceRoll(roll)) {
            covered.push(roll);
          }
        }
      }
    });
    const unique = new Set(covered);
    if (unique.size !== covered.length) {
      issues.push(`row ${chartRow.level}: duplicate roll coverage`);
    }
    const expectedCoverage = chartRow.level === -4 ? 35 : 36;
    if (unique.size !== expectedCoverage) {
      issues.push(`row ${chartRow.level}: covers ${unique.size} valid rolls, expected ${expectedCoverage}`);
    }
    if (chartRow.level === -4 && !unique.has(56) && unique.size === 35) {
      // Documented printed gap at roll 56 (SI-018); pinned, not an error.
    } else if (chartRow.level === -4) {
      issues.push('row −4: expected the SI-018 gap to be exactly roll 56');
    }
  });
  return issues;
}
