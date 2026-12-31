/**
 * S1 11.0 — The Combat System (rules module).
 *
 * Cases implemented (all visually verified against the page images):
 * - 11.0  general rule and Procedure of Play ......... S1 PDF 18
 * - 11.1  unit combat characteristics (11.11-11.16) ... S1 PDF 19
 * - 11.2  CP expenditures for combat (11.21-11.27) ..... S1 PDF 19 (+ 6.3 chart, S1 PDF 96)
 * - 11.3  calculation of combat strengths (11.31-11.38) S1 PDF 19
 * - chart [11.4] Land Combat Calculations Summary .... S1 PDF 97, duplicate S6.4 PDF 2
 *   (transcribed verbatim in src/scenario/mechanics/combat-calculations.ts)
 *
 * This module implements the strength arithmetic, CP charges, and possession
 * predicates of 11.0-11.3. It deliberately does NOT implement die rolls,
 * barrage plotting, or assault resolution: those live under 12.0-15.0 and
 * are not yet implemented.
 *
 * No SI ruling in docs/source-issues.md touches the 11.x cases; no new
 * ambiguity was resolved by project decision here.
 */

import { deepFreeze } from '../json.js';
import type { SourceReference } from '../../scenario/campaign.js';
import { CP_DEFENDING_REBATE, getCpCostRow } from '../../scenario/cp-costs.js';
import { findUnitCharacteristic } from '../../scenario/mechanics/glossary.js';
import { resolveCpCost } from './cp-economy.js';

export const COMBAT_RULE_IDS = {
  section: 'cna.11.0',
  characteristics: 'cna.11.1',
  onlyArtilleryBarrage: 'cna.11.11',
  gunsVulnerable: 'cna.11.12',
  antiArmorIsDirectFire: 'cna.11.13',
  armorProtectionLimited: 'cna.11.14',
  twoAssaultRatings: 'cna.11.15',
  antiAircraftRating: 'cna.11.16',
  cpSection: 'cna.11.2',
  nonPhasingCp: 'cna.11.21',
  phasingCp: 'cna.11.22',
  phasingReducedCp: 'cna.11.23',
  segmentCaps: 'cna.11.24',
  allUnitsInHexPay: 'cna.11.25',
  hexMateBarrage: 'cna.11.26',
  defenderRebate: 'cna.11.27',
  strengthSection: 'cna.11.3',
  actualStrengthFormula: 'cna.11.32',
  zeroAtFourRaw: 'cna.11.33',
  sumRawBeforeDivide: 'cna.11.34',
  officialExample: 'cna.11.35',
  antiAircraftRawEqualsActual: 'cna.11.37',
  noToeMultiplication: 'cna.11.38',
} as const;

export const COMBAT_SOURCES = [
  {
    sourceId: 'S1',
    pdfPage: 18,
    reference: '11.0 The Combat System — general rule and Procedure of Play (four activities: Barrage, Retreat Before Assault, Anti-Armor, Close Assault; secret allocation)',
  },
  {
    sourceId: 'S1',
    pdfPage: 19,
    reference: '11.1-11.16 unit combat characteristics; 11.2-11.27 CP expenditures for combat; 11.3-11.38 calculation of combat strengths (incl. official example 11.35)',
  },
  {
    sourceId: 'S1',
    pdfPage: 97,
    reference: 'chart [11.4] Land Combat Calculations Summary',
  },
  {
    sourceId: 'S6.4',
    pdfPage: 2,
    reference: 'chart [11.4] duplicate printing (rendered page image pixel-identical to S1 PDF 97 in the chart 11.4 area)',
  },
] as const satisfies readonly SourceReference[];

const SRC_11_0: SourceReference = {
  sourceId: 'S1',
  pdfPage: 18,
  reference: '11.0 Procedure of Play — secret assignment; a unit assigned to both Anti-Armor and Close Assault divides its TOE Strength Points between the two, but an individual TOE Strength Point may never be so divided',
};

const SRC_11_1: SourceReference = {
  sourceId: 'S1',
  pdfPage: 19,
  reference: '11.1 — the OA Sheets, not the counters, carry the seven combat characteristics (3.5)',
};

const SRC_11_2: SourceReference = {
  sourceId: 'S1',
  pdfPage: 19,
  reference: '11.21-11.27 CP expenditures for combat',
};

const SRC_11_3: SourceReference = {
  sourceId: 'S1',
  pdfPage: 19,
  reference: '11.31-11.38 calculation of combat strengths',
};

// ---------------------------------------------------------------------------
// 11.3 — calculation of combat strengths
// ---------------------------------------------------------------------------

export interface CombatStrengthEntry {
  /** Printed combat rating for the activity, from the unit's OA Sheet (11.1). */
  rating: number;
  /** TOE Strength Points assigned to this activity. */
  toeStrength: number;
}

function assertRating(rating: number): void {
  if (typeof rating !== 'number' || !Number.isFinite(rating) || rating < 0) {
    throw new RangeError(`combat rating must be a finite non-negative number, got ${rating}`);
  }
}

function assertToeStrength(toeStrength: number): void {
  if (!Number.isInteger(toeStrength) || toeStrength < 0) {
    throw new RangeError(`TOE Strength Points must be a non-negative integer, got ${toeStrength}`);
  }
}

/**
 * 11.32 + chart [11.4]: Raw Points = Rating × assigned TOE Strength Points.
 * (The chart prints the same multiplication for Barrage, Anti-armor, and
 * Close Assault; 11.37 excepts Anti-aircraft.)
 */
export function rawCombatPoints(rating: number, toeStrength: number): number {
  assertRating(rating);
  assertToeStrength(toeStrength);
  return rating * toeStrength;
}

/**
 * 11.32: Actual Strength Points = Raw Points ÷ 10, the decimal being rounded
 * to the nearest whole point (printed examples: 11.4 → 11, 11.5 → 12).
 * 11.33: a unit with four or fewer Raw Points has an Actual Strength of zero.
 */
export function actualStrengthPoints(rawPoints: number): number {
  if (typeof rawPoints !== 'number' || !Number.isFinite(rawPoints) || rawPoints < 0) {
    throw new RangeError(`raw points must be a finite non-negative number, got ${rawPoints}`);
  }
  if (rawPoints <= 4) {
    return 0; // 11.33
  }
  return Math.floor(rawPoints / 10 + 0.5); // round half up: 114 -> 11, 115 -> 12
}

/**
 * 11.34: all Raw Points are totaled BEFORE the ÷ 10 — both within a hex and
 * across hexes. Hence entries are combined at the Raw level and converted
 * once; combining Actual strengths instead would be wrong.
 */
export function combinedActualStrength(entries: readonly CombatStrengthEntry[]): number {
  if (entries.length === 0) {
    return 0;
  }
  const raw = entries.reduce((sum, entry) => sum + rawCombatPoints(entry.rating, entry.toeStrength), 0);
  return actualStrengthPoints(raw);
}

/**
 * 11.37: Anti-aircraft/Flak strength does NOT use the ÷ 10 formula —
 * Raw AA Points = Actual AA Points (printed example: rating 4 × strength 2 = 8 AA Points).
 */
export function antiAircraftActualPoints(rating: number, toeStrength: number): number {
  return rawCombatPoints(rating, toeStrength);
}

/**
 * 11.0 Procedure of Play: a unit may be secretly assigned to both Anti-Armor
 * and Close Assault by dividing its TOE Strength Points between the two, but
 * an individual TOE Strength Point may never be divided — so the split is
 * always whole points.
 */
export function splitToeStrengthPoints(
  toeStrength: number,
  antiArmorPoints: number,
): { antiArmor: number; closeAssault: number } {
  assertToeStrength(toeStrength);
  if (!Number.isInteger(antiArmorPoints) || antiArmorPoints < 0 || antiArmorPoints > toeStrength) {
    throw new RangeError(
      `anti-armor TOE Strength Points must be an integer in [0, ${toeStrength}], got ${antiArmorPoints}`,
    );
  }
  return { antiArmor: antiArmorPoints, closeAssault: toeStrength - antiArmorPoints };
}

/**
 * Official example printed under 11.35 (S1 PDF 19) — the golden test vector:
 * German 90th Leichte Division at full strength, all units assigned.
 * Barrage: 361st Art Bn 3 TOE × 9 rating = 27 Raw; 190th Art Rgt 3 × 18 = 54 Raw
 * plus 3 × 9 = 27 Raw; total 108 Raw → 10.8 → 11 Actual Barrage Points.
 * Close Assault: 155th Schützen Regt 42 + 361st Art Bn 9 + III/225 and III/347
 * odd battalions 14 = 65 Raw → 6.5 → 7 Actual Close Assault Points (the 361st
 * defending would use 18 Raw from its defensive rating).
 */
export const OFFICIAL_EXAMPLE_11_35 = deepFreeze({
  source: {
    sourceId: 'S1',
    pdfPage: 19,
    reference: '11.35 official example — 90th Leichte Division barrage and close-assault strength calculations',
  } satisfies SourceReference,
  barrage: {
    entries: [
      { label: '361st Artillery Bn', rating: 9, toeStrength: 3, rawPoints: 27 },
      { label: '190th Artillery Rgt, 18-rating batteries', rating: 18, toeStrength: 3, rawPoints: 54 },
      { label: '190th Artillery Rgt, 9-rating batteries', rating: 9, toeStrength: 3, rawPoints: 27 },
    ],
    rawPoints: 108,
    actualPoints: 11,
  },
  closeAssault: {
    rawComponents: [
      { label: '155th Schützen Regt', rawPoints: 42 },
      { label: '361st Artillery Bn (offensive rating)', rawPoints: 9 },
      { label: 'III/225 and III/347 odd battalions', rawPoints: 14 },
    ],
    rawPoints: 65,
    actualPoints: 7,
    note: 'Were the 361st defending it would use 18 Raw Points from its defensive rating.',
  },
});

// ---------------------------------------------------------------------------
// 11.1 — combat characteristics and possession (11.11-11.16)
// ---------------------------------------------------------------------------

/**
 * 11.1: the OA Sheets, not the counters, carry the combat characteristics, so
 * a unit possesses a combat rating exactly when its OA-sheet rating is a
 * number (data-driven; e.g. 3.22 gun-class mentions HQ/infantry barrage
 * capability, so no category-only predicate is sound here).
 */
export function possessesCombatRating(rating: number | null | undefined): boolean {
  return typeof rating === 'number' && Number.isFinite(rating);
}

/** Printed possession rules 11.11-11.16 (S1 PDF 19), verbatim short texts. */
export const RATING_POSSESSION_RULES = [
  {
    ruleId: COMBAT_RULE_IDS.onlyArtilleryBarrage,
    text: 'Only Artillery units possess a Barrage rating.',
    source: SRC_11_1,
  },
  {
    ruleId: COMBAT_RULE_IDS.gunsVulnerable,
    text: 'All Guns (Artillery, Anti-Tank, AA) possess Vulnerability Ratings.',
    source: SRC_11_1,
  },
  {
    ruleId: COMBAT_RULE_IDS.antiArmorIsDirectFire,
    text: 'Anti-Armor Rating = the unit’s ability to destroy armored vehicles by direct fire.',
    source: SRC_11_1,
  },
  {
    ruleId: COMBAT_RULE_IDS.armorProtectionLimited,
    text: 'Armor Protection is possessed (usually) only by Tanks, Recce, Armored Cars, and SP Artillery.',
    source: SRC_11_1,
  },
  {
    ruleId: COMBAT_RULE_IDS.twoAssaultRatings,
    text: 'Each unit has two Close Assault Ratings: Offensive and Defensive.',
    source: SRC_11_1,
  },
  {
    ruleId: COMBAT_RULE_IDS.antiAircraftRating,
    text: 'The Anti-aircraft Rating is possessed for the most part only by AA/Flak units, but also by some HQ units and some Tanks.',
    source: SRC_11_1,
  },
] as const;

export type StrengthFormula =
  | 'rating-times-toe-over-10' // 11.32: Raw = Rating × TOE, Actual = Raw ÷ 10
  | 'raw-equals-actual' // 11.37: AA/Flak — no ÷ 10
  | 'no-toe-multiplication'; // 11.38: Vulnerability and Armor Protection are used for loss counts (14.42/15.85), not multiplied by TOE

/**
 * Which 11.3 strength formula applies to a given unit characteristic
 * (characteristic ids per 3.5 glossary; unknown ids throw).
 * 11.37: Anti-aircraft — raw equals actual. 11.38: Vulnerability and Armor
 * Protection do NOT use the × TOE formula. The remaining four combat
 * characteristics use 11.32. Non-combat characteristics (CPA, morale, ...)
 * have no combat-strength formula and throw.
 */
export function strengthFormulaForCharacteristic(characteristicId: string): StrengthFormula {
  const entry = findUnitCharacteristic(characteristicId);
  if (!entry) {
    throw new TypeError(`unknown unit characteristic ${JSON.stringify(characteristicId)}`);
  }
  switch (characteristicId) {
    case 'barrage-rating':
    case 'anti-armor-strength':
    case 'offensive-close-assault-rating':
    case 'defensive-assault-rating':
      return 'rating-times-toe-over-10'; // 11.32
    case 'anti-aircraft-rating':
      return 'raw-equals-actual'; // 11.37
    case 'vulnerability':
    case 'armor-protection-rating':
      return 'no-toe-multiplication'; // 11.38
    default:
      throw new TypeError(
        `characteristic ${JSON.stringify(characteristicId)} has no 11.3 combat-strength formula`,
      );
  }
}

// ---------------------------------------------------------------------------
// 11.2 — CP expenditures for combat (11.21-11.27)
// ---------------------------------------------------------------------------

/**
 * Phasing/non-phasing is a role in the Combat Segment, not a Side — either
 * player may be the Phasing player.
 */
export type CombatRole = 'phasing' | 'non-phasing';

export type PhasingCombatActivity = 'barrage' | 'anti-armor' | 'close-assault' | 'probe';

export type NonPhasingCombatActivity =
  | 'barrage'
  | 'undergo-barrage'
  | 'defend-assault'
  | 'defend-probe';

export interface CombatCpCharge {
  cp: number;
  rowId: string;
  ruleId: string;
  source: SourceReference;
  note: string;
}

function charge(rowId: string, ruleId: string, note: string): CombatCpCharge {
  const row = getCpCostRow(rowId); // throws TypeError on unknown row
  const cp = resolveCpCost(row.cost, { cpa: 0 }); // fixed-cost rows need only a valid CPA
  return { cp, rowId: row.id, ruleId, source: row.source, note };
}

/**
 * 11.22: the Phasing player expends 5 CP for any form of attack other than a
 * Probe (barrage, anti-armor, or close assault); never more than 5 CP per Combat
 * Segment. 11.23.1: a Probe costs 2 CP.
 */
export function phasingCombatCp(activity: PhasingCombatActivity): CombatCpCharge {
  switch (activity) {
    case 'barrage':
    case 'anti-armor':
    case 'close-assault':
      return charge(
        'phasing-barrage-or-assault',
        COMBAT_RULE_IDS.phasingCp,
        '11.22: 5 CP for any attack other than a Probe (barrage; anti-armor or close assault)',
      );
    case 'probe':
      return charge(
        'phasing-probe',
        COMBAT_RULE_IDS.phasingReducedCp,
        '11.23.1: 2 CP for a Probe',
      );
    default:
      throw new TypeError(`unknown phasing combat activity ${JSON.stringify(activity)}`);
  }
}

/** 11.23.2: a Phasing unit that undergoes a Barrage expends 3 CP. */
export function phasingUndergoBarrageCp(): CombatCpCharge {
  return charge(
    'phasing-undergo-barrage',
    COMBAT_RULE_IDS.phasingReducedCp,
    '11.23.2: Phasing unit undergoes a Barrage → 3 CP',
  );
}

/**
 * 11.21: the non-Phasing player expends 3 CP if it (a) barrages a Phasing
 * unit, (b) undergoes any assault except a Probe — including a Retreat Before
 * Assault into a hex it is later assaulted in — or (c) undergoes a Holding Off
 * barrage (10.3). 11.21 exception: 2 CP only when defending against a Probe.
 */
export function nonPhasingCombatCp(activity: NonPhasingCombatActivity): CombatCpCharge {
  switch (activity) {
    case 'barrage': // 11.21a (also Holding Off, 11.21c)
    case 'undergo-barrage':
    case 'defend-assault': // 11.21b
      return charge(
        'nonphasing-barrage-or-defend-assault',
        COMBAT_RULE_IDS.nonPhasingCp,
        '11.21: 3 CP — barrages a Phasing unit, undergoes any assault except a Probe, or undergoes a Holding Off barrage',
      );
    case 'defend-probe':
      return charge(
        'nonphasing-defend-probe',
        COMBAT_RULE_IDS.nonPhasingCp,
        '11.21: 2 CP only when undergoing a Probe',
      );
    default:
      throw new TypeError(`unknown non-phasing combat activity ${JSON.stringify(activity)}`);
  }
}

/**
 * 11.27: a unit defending against a full (non-Probe) Close Assault whose
 * final Assault Differential is −4 or less expends only 1 CP (the 3 CP
 * defend-assault charge less the 2 CP reacquired under the 6.3 defender
 * rebate, CP_DEFENDING_REBATE). Against a Probe the 2 CP probe charge
 * applies instead.
 */
export function closeAssaultDefenseCp(
  finalAdjustedDifferential: number,
  probe: boolean,
): CombatCpCharge {
  if (typeof finalAdjustedDifferential !== 'number' || !Number.isFinite(finalAdjustedDifferential)) {
    throw new RangeError(
      `final adjusted assault differential must be a finite number, got ${finalAdjustedDifferential}`,
    );
  }
  if (!probe && finalAdjustedDifferential <= CP_DEFENDING_REBATE.maximumFinalAdjustedDifferential) {
    const base = nonPhasingCombatCp('defend-assault');
    return {
      cp: base.cp - CP_DEFENDING_REBATE.reacquiredCp,
      rowId: base.rowId,
      ruleId: COMBAT_RULE_IDS.defenderRebate,
      source: { ...SRC_11_2 },
      note: '11.27: final Assault Differential ≤ −4 vs a full Close Assault → only 1 CP (3 CP less the 2 CP reacquired per 6.3)',
    };
  }
  return probe ? nonPhasingCombatCp('defend-probe') : nonPhasingCombatCp('defend-assault');
}

/** 11.24: per-Combat-Segment caps — Phasing ≤ 5 CP, non-Phasing ≤ 3 CP (11.27 excepted). */
export function combatSegmentCpCap(role: CombatRole): number {
  switch (role) {
    case 'phasing':
      return 5;
    case 'non-phasing':
      return 3;
    default:
      throw new TypeError(`unknown combat role ${JSON.stringify(role)}`);
  }
}

export const COMBAT_SEGMENT_CP_CAP_RULE_ID = COMBAT_RULE_IDS.segmentCaps;

/**
 * 11.25 (official example, S1 PDF 19): CP expenditures apply to ALL units in
 * the hex, even non-participating ones — e.g. when the 7th Armored Division
 * Close Assaults while withholding the 1st KRRC, the entire division expends
 * 5 CP each, including the 1st KRRC.
 */
export function hexWideCpPerUnit(
  charge: CombatCpCharge,
  unitCount: number,
): { perUnitCp: number; totalCp: number; ruleId: string } {
  if (!Number.isInteger(unitCount) || unitCount < 0) {
    throw new RangeError(`unit count must be a non-negative integer, got ${unitCount}`);
  }
  return {
    perUnitCp: charge.cp,
    totalCp: charge.cp * unitCount,
    ruleId: COMBAT_RULE_IDS.allUnitsInHexPay,
  };
}

/**
 * 11.26: generally the Phasing player expends 5 CP and the non-Phasing
 * player 3 CP in a Combat Segment except for a Probe; however, units in the
 * same hex as Probing units that Barrage the Enemy expend the full barrage
 * charge regardless of the Probe attempt — 5 CP for the Phasing player (the
 * printed figure), 3 CP for the non-Phasing player.
 */
export function hexMateBarrageCp(role: CombatRole): CombatCpCharge {
  switch (role) {
    case 'phasing':
      return phasingCombatCp('barrage');
    case 'non-phasing':
      return nonPhasingCombatCp('barrage');
    default:
      throw new TypeError(`unknown combat role ${JSON.stringify(role)}`);
  }
}

export { SRC_11_0, SRC_11_1, SRC_11_2, SRC_11_3 };
