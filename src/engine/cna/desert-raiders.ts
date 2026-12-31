/**
 * S1 rule area 27.0 — Desert raiders (LRDG / DSA) and commandos (Layforce, SAS).
 *
 * Source attribution (registered sources only, all visually verified against
 * rendered page images):
 * - S1 PDF page 38: 27.1 LRDG (27.11 max two in play; 27.12 formed only from
 *   units at maximum Morale Level via training; 27.13 formed only from Recce /
 *   Armored Car TOE Strength Points in the Organization Phase, replacing the
 *   point on the map and never returning to Recce/AC; 27.14 CPA 50, no combat
 *   ratings, no normal combat (27.3), no Stacking Points; 27.15 no CP cost to
 *   form; 27.16 if eliminated a new one is formable from that counter 4
 *   Game-Turns later — printed example: eliminated OpStage 2 of "July II"
 *   Game-Turn → formable in the Organization Phase of the 3rd OpStage of
 *   "August II" Game-Turn), 27.2 DSA (same as LRDG except only ONE in play and
 *   formed only from GERMAN, not Italian, Armored Recce/Armored Car units),
 *   27.3 hidden movement (27.31–27.38).
 * - S1 PDF page 39: 27.4 spotting (27.41–27.44), 27.5 raids (27.51–27.59),
 *   27.6 Raid on Rommel (27.61–27.65), 27.7 Commandos "Layforce" (27.71–27.75).
 * - S1 PDF page 40: 27.76–27.77 Layforce RPs/ship transport, 27.8 SAS Brigade
 *   (27.81–27.89), 27.9 tables.
 * - S1 PDF page 103 (printed chart page 8): chart [27.91] DESERT RAIDER RAIDS
 *   TABLE — transcribed verbatim below as RAID_TABLE_27_91.
 * - S1 PDF page 98 (printed chart page 3): chart [27.93] SPECIAL AIR SERVICE
 *   BRIGADE RAID TABLE — SAS_RAID_TABLE_27_93 = [0, 10, 25, 25, 33, 50] percent
 *   of planes on the ground destroyed for die 1..6.
 * - Chart [27.92] RAID ON ROMMEL TABLE is NOT present anywhere in the S1
 *   printing (rule 27.63's cross-reference "(27.64)" is itself erroneous; the
 *   index on S1 PDF 111 lists only 27.91 and 27.93). The 27.61–27.65 text
 *   mechanics are implemented WITHOUT inventing table contents; the two-dice
 *   roll is returned for lookup against a table marked untranscribed. Filed as
 *   needs-human in docs/source-issues.md (SI-020).
 *
 * Chart-vs-text discrepancy (recorded, chart semantics implemented): S1 PDF 39
 * case 27.55(b) says the guarded-dump two-dice sum must be HIGHER than the
 * guards' Raw Defensive Strength for the raider to survive, while chart
 * [27.91] (S1 PDF 103) says the sum must be EQUAL TO OR GREATER than the
 * total Raw Close Assault Defense Points of the combat units in the hex. The
 * chart is implemented (sum >= raw defense survives); the discrepancy is noted
 * here and in docs/rules-coverage.md rather than silently resolved.
 *
 * Turn labels: the printed example in 27.16 uses date-like Game-Turn labels
 * ("July II", "August II"). The repo has no turn→date mapping (campaign turns
 * are integers 1..111 with operationStage 1..3, see src/scenario/campaign.ts),
 * so positions are transcribed as numeric CampaignPosition values and the
 * printed labels are kept as opaque strings in the golden vector only.
 * The 27.16 threshold is counted in GAME-TURN space, exactly as printed:
 * "four Game-Turns later" — OpStage 2 of "July II" → Organization Phase of
 * the 3rd OpStage of "August II" is July III, July IV, Aug I, Aug II = 4
 * Game-Turns; REFORM_GAME_TURNS_LATER = 4 (turn-space).
 *
 * Percentage raid results: where a chart says "10%" without a rounding rule
 * (supplies, planes per chart), the destroyed count is Math.floor(count *
 * percent / 100); where the text says "10% (at least ...)" (planes, 27.54), the
 * minimum is 1 when any planes are present. No other rounding is invented.
 */

import type { OperationsStage, Side } from '../types.js';
import type { CampaignPosition, SourceReference } from '../../scenario/campaign.js';
import { ALEXANDRIA_HEXES } from '../../scenario/campaign.js';
import { MAX_BASIC_MORALE } from '../../scenario/mechanics/morale.js';

export const DESERT_RAIDERS_RULE_IDS = {
  lrdgGeneral: 'cna.27.1',
  lrdgMaxInPlay: 'cna.27.11',
  lrdgFormationMoraleTraining: 'cna.27.12',
  lrdgFormationSourceAndPhase: 'cna.27.13',
  lrdgCharacteristics: 'cna.27.14',
  lrdgFormationCost: 'cna.27.15',
  lrdgReformTiming: 'cna.27.16',
  dsaGeneral: 'cna.27.2',
  hiddenMovement: 'cna.27.31',
  initialPlacementOffMap: 'cna.27.32',
  hiddenUntilRaidOrSpotted: 'cna.27.33',
  noZoc: 'cna.27.34',
  weeklySupplyDraw: 'cna.27.35',
  reactionCapability: 'cna.27.36',
  cpaCap50: 'cna.27.37',
  noFuelConsumptionOrBreakdown: 'cna.27.38',
  spottingEvents: 'cna.27.41',
  noEnemyOccupiedEntryExceptRaid: 'cna.27.42',
  raidSpotRoll: 'cna.27.43',
  guardSpotAttempt: 'cna.27.44',
  harassmentRaid: 'cna.27.51',
  waterPipelineRaid: 'cna.27.52',
  airfieldRaid: 'cna.27.53',
  planeRaid: 'cna.27.54',
  supplyDumpRaid: 'cna.27.55',
  dummyDumpReveal: 'cna.27.56',
  convoyAttackDeclaration: 'cna.27.57',
  convoyRaid: 'cna.27.58',
  convoyInterception: 'cna.27.59',
  raidOnRommel: 'cna.27.61',
  rommelEntry: 'cna.27.62',
  rommelRollAndCost: 'cna.27.63',
  rommelRaidCaps: 'cna.27.64',
  rommelFlavorModifier: 'cna.27.65',
  layforceGeneral: 'cna.27.71',
  layforceCoastalPlacement: 'cna.27.72',
  layforceAlexandriaTurnAndLandingCost: 'cna.27.73',
  layforceFreeSupply: 'cna.27.74',
  layforceNoTrucksOnCommandoRaid: 'cna.27.75',
  layforceRps: 'cna.27.76',
  layforceShipTransport: 'cna.27.77',
  sasGeneral: 'cna.27.81',
  sasAirfieldRaidCondition: 'cna.27.82',
  sasTransport: 'cna.27.83',
  sasTransportSupply: 'cna.27.84',
  sasPlaneDestructionAttempt: 'cna.27.85',
  sasRaidTableRoll: 'cna.27.86',
  sasRaidCostAndFrequency: 'cna.27.87',
  sasContinualMovementAndLrdgStack: 'cna.27.88',
  sasReplacement: 'cna.27.89',
  raiderRaidsTable: 'cna.27.91',
  rommelTable: 'cna.27.92',
  sasRaidTable: 'cna.27.93',
} as const;

export const DESERT_RAIDERS_SOURCES: readonly SourceReference[] = [
  { sourceId: 'S1', pdfPage: 38, reference: '27.0–27.39 LRDG/DSA formation, hidden movement, weekly supply' },
  { sourceId: 'S1', pdfPage: 39, reference: '27.4–27.59 spotting, raids, convoy interception, Raid on Rommel, 27.7 Layforce' },
  { sourceId: 'S1', pdfPage: 40, reference: '27.76–27.93 Layforce RPs/ships, SAS Brigade, tables' },
  { sourceId: 'S1', pdfPage: 98, reference: 'chart [27.93] SAS Brigade Raid Table (printed page 3)' },
  { sourceId: 'S1', pdfPage: 103, reference: 'chart [27.91] Desert Raider Raids Table (printed page 8)' },
];

/* ------------------------------------------------------------- *
 * 27.1/27.2 — Formation eligibility and caps (LRDG and DSA)   *
 * ------------------------------------------------------------- */

export type DesertRaiderKind = 'lrdg' | 'dsa';

/** 27.11: at most 2 LRDG counters in play at any time. */
export const LRDG_MAX_IN_PLAY = 2;
/** 27.2: only ONE DSA counter in play at any time. */
export const DSA_MAX_IN_PLAY = 1;

/**
 * 27.13: desert raiders are formed only from Recce / Armored Car TOE Strength
 * Points. The glossary combat-unit sub-category id for these units is
 * 'armored-recce-armored-car-units' (S1 3.4, src/scenario/mechanics/glossary.ts).
 */
export const RAIDER_SOURCE_CATEGORY_IDS: readonly string[] = ['armored-recce-armored-car-units'];

export interface RaiderFormationCandidate {
  side: Side;
  /** 'german' | 'italian' | 'commonwealth' — 27.2: DSA requires GERMAN. */
  nationality: string;
  /** Glossary sub-category id of the source unit (27.13). */
  categoryId: string;
  /** TOE Strength Points of the source point; must be >= 1 (27.13). */
  toeStrengthPoints: number;
  /** Current Morale Level; must equal the maximum (27.12). */
  moraleLevel: number;
  /** 27.12: must have reached max Morale Level via training. */
  trainedToMaxMorale: boolean;
}

export type RaiderFormationRejection =
  | 'wrong-phase'
  | 'max-in-play'
  | 'not-recce-or-armored-car'
  | 'no-toe-strength-point'
  | 'not-max-morale'
  | 'not-trained'
  | 'dsa-requires-german';

/**
 * 27.11–27.13 + 27.2: is a raider of `kind` formable from `candidate` in the
 * Organization Phase given `inPlayCount` existing raiders of that kind?
 * 27.15: forming costs no CP (FORMATION_CP_COST = 0).
 */
export const RAIDER_FORMATION_CP_COST = 0;

export function canFormDesertRaider(input: {
  kind: DesertRaiderKind;
  candidate: RaiderFormationCandidate;
  inPlayCount: number;
  phase: string;
}): { ok: true } | { ok: false; reason: RaiderFormationRejection } {
  if (input.phase !== ORGANIZATION_PHASE_ID) {
    return { ok: false, reason: 'wrong-phase' };
  }
  const maxInPlay = input.kind === 'lrdg' ? LRDG_MAX_IN_PLAY : DSA_MAX_IN_PLAY;
  if (input.inPlayCount >= maxInPlay) {
    return { ok: false, reason: 'max-in-play' };
  }
  if (input.kind === 'dsa' && input.candidate.nationality !== 'german') {
    return { ok: false, reason: 'dsa-requires-german' };
  }
  if (!RAIDER_SOURCE_CATEGORY_IDS.includes(input.candidate.categoryId)) {
    return { ok: false, reason: 'not-recce-or-armored-car' };
  }
  if (!Number.isSafeInteger(input.candidate.toeStrengthPoints) || input.candidate.toeStrengthPoints < 1) {
    return { ok: false, reason: 'no-toe-strength-point' };
  }
  if (input.candidate.moraleLevel !== MAX_BASIC_MORALE) {
    return { ok: false, reason: 'not-max-morale' };
  }
  if (!input.candidate.trainedToMaxMorale) {
    return { ok: false, reason: 'not-trained' };
  }
  return { ok: true };
}

/** Phase id of the Organization Phase (27.13 formation window). */
export const ORGANIZATION_PHASE_ID = 'organization';

/* ------------------------------------------------------------- *
 * 27.16 — Reform timing after elimination (printed golden)       *
 * ------------------------------------------------------------- */

/**
 * Linear OpStage index of a campaign position: (turn-1)*3 + (opStage-1).
 * The repo's turns are integers 1..111 with operationStage 1..3.
 */
export function opStageIndex(pos: CampaignPosition): number {
  return (pos.turn - 1) * 3 + (pos.operationStage - 1);
}

/**
 * 27.16 (S1 PDF 38, verbatim): "If an LRDG unit is eliminated, a new one may
 * be formed (from that eliminated counter) four Game-Turns later." Printed
 * example: eliminated in Operations Stage 2 of the "July II" Game-Turn →
 * formable in the Organization Phase of the 3rd Operations Stage of the
 * "August II" Game-Turn. Counted in Game-Turn space, July II → August II is
 * exactly 4 Game-Turns (July III, July IV, Aug I, Aug II). Date-like turn
 * labels are opaque in the repo (numeric turns), so the threshold is
 * turn-space: REFORM_GAME_TURNS_LATER = 4.
 */
export const REFORM_GAME_TURNS_LATER = 4;

/** Printed 27.16 example, labels kept as opaque strings (no turn→date mapping). */
export const RAIDER_REFORM_EXAMPLE_27_16 = {
  eliminatedAt: { gameTurnLabel: 'July II', opStage: 2 },
  reformableAt: { gameTurnLabel: 'August II', opStage: 3 },
} as const;

/** 27.16: formable again once at least REFORM_GAME_TURNS_LATER Game-Turns have passed. */
export function raiderReformableAt(
  eliminatedAt: CampaignPosition,
  at: CampaignPosition,
): boolean {
  return at.turn - eliminatedAt.turn >= REFORM_GAME_TURNS_LATER;
}

/* ------------------------------------------------------------- *
 * 27.14 / 27.37 — CPA 50 cap; 27.38 — no fuel/breakdown         *
 * ------------------------------------------------------------- */

/** 27.14: desert raiders have CPA 50, no combat ratings, no Stacking Points. */
export const RAIDER_CPA = 50;
export const RAIDER_COMBAT_RATINGS = null;
export const RAIDER_STACKING_POINTS = 0;

/** 27.37: a raider that ever exceeds 50 CPA is eliminated. */
export function raiderEliminatedByCpa(cpa: number): boolean {
  return cpa > RAIDER_CPA;
}

/** 27.38: raiders consume no fuel (except the 27.35 draw) and never break down. */
export const RAIDERS_NO_FUEL_CONSUMPTION = true;
export const RAIDERS_NO_BREAKDOWN = true;

/** 27.36: raiders have the Reaction capability. */
export const RAIDERS_HAVE_REACTION_CAPABILITY = true;

/* ------------------------------------------------------------- *
 * 27.3 — Hidden movement                                        *
 * ------------------------------------------------------------- */

/**
 * 27.32: initial placement is off the map (hexId = null) on the raiding
 * player's secret private record; normal Movement rules (vehicle, Recce type)
 * apply thereafter except that raiders may not move off-map again.
 */
export function raiderInitialPlacementHexId(): null {
  return null;
}

/** 27.32: after initial placement a raider may never leave the map again. */
export function raiderMayMoveOffMap(): false {
  return false;
}

/**
 * 27.33: a hidden raider is revealed (counter placed in the hex of the event)
 * when it raids (27.5) or is spotted (27.4).
 */
export function revealRaider<T extends { hidden: boolean; hexId: string | null }>(
  raider: T,
  eventHexId: string,
): T & { hidden: false; hexId: string } {
  return { ...raider, hidden: false, hexId: eventHexId };
}

/** 27.34: raiders exert no ZOC and need not stop when entering an enemy ZOC. */
export const RAIDERS_EXERT_NO_ZOC = true;
export const RAIDERS_NEED_NOT_STOP_IN_ENEMY_ZOC = true;

/**
 * 27.34/27.42: entering an enemy-occupied hex is permitted ONLY as a raid
 * (27.5); otherwise a hidden raider may never enter enemy-occupied hexes.
 */
export function raiderEntryIntoEnemyOccupiedHexIsRaid(): true {
  return true;
}

/* ------------------------------------------------------------- *
 * 27.35 — Weekly supply draw (once per OpStage)                  *
 * ------------------------------------------------------------- */

/**
 * 27.35: once a week — during a given Game-Turn (not Operations Stage) — a
 * raider must pass through a Friendly supply dump, oasis, or bir and draw
 * 1 Ammo Point + 2 Fuel Points;
 * if none is available it must wait. No travel without 2 Fuel Points per
 * Game-Turn; water may be drawn from any oasis/bir; if no water has been drawn
 * by the end of a Game-Turn the raider is eliminated; a raider can go 5
 * OpStages between resupplies.
 */
export const WEEKLY_SUPPLY_DRAW = { ammoPoints: 1, fuelPoints: 2 } as const;
export const RESUPPLY_WINDOW_OPSTAGES = 5;
export const MIN_FUEL_POINTS_TO_TRAVEL_PER_GAME_TURN = 2;

export function canRaiderTravelThisTurn(fuelPointsAvailable: number): boolean {
  return fuelPointsAvailable >= MIN_FUEL_POINTS_TO_TRAVEL_PER_GAME_TURN;
}

/** 27.35: eliminated if no water was drawn by the end of the Game-Turn. */
export function raiderEliminatedForNoWater(waterDrawnThisGameTurn: boolean): boolean {
  return !waterDrawnThisGameTurn;
}

/** 27.35: at most RESUPPLY_WINDOW_OPSTAGES may pass between resupplies. */
export function withinResupplyWindow(
  lastResupplyAt: CampaignPosition,
  at: CampaignPosition,
): boolean {
  return opStageIndex(at) - opStageIndex(lastResupplyAt) <= RESUPPLY_WINDOW_OPSTAGES;
}

/* ------------------------------------------------------------- *
 * 27.4 — Spotting (27.41–27.44)                                *
 * ------------------------------------------------------------- */

/** 27.43: on a raid the raiding player rolls 1 die; a 6 means spotted → eliminated. */
export const RAID_SPOT_ON_DIE = 6;

export function raidSpotRoll(die: number): { spotted: boolean; raiderEliminated: boolean } {
  assertDie(die);
  return { spotted: die === RAID_SPOT_ON_DIE, raiderEliminated: die === RAID_SPOT_ON_DIE };
}

/**
 * 27.41: a raider is spotted when it enters an enemy-controlled hex OR when
 * an enemy combat unit enters the raider's hex.
 */
export function spottingEvents(input: {
  raiderEntersEnemyControlledHex: boolean;
  enemyCombatUnitEntersRaiderHex: boolean;
}): boolean {
  return input.raiderEntersEnemyControlledHex || input.enemyCombatUnitEntersRaiderHex;
}

/** 27.44: an enemy unit may spend 1 CP to try to spot a raider it knows is there. */
export const GUARD_SPOT_ATTEMPT_CP_COST = 1;
/** 27.44: a phasing unit may try to spot only once per Operations Stage. */
export const PHASING_SPOT_ATTEMPTS_PER_OPERATIONS_STAGE = 1;

export function canAttemptSpot(input: {
  cpAvailable: number;
  isPhasingUnit: boolean;
  attemptsThisOperationsStage: number;
}): boolean {
  if (input.cpAvailable < GUARD_SPOT_ATTEMPT_CP_COST) return false;
  if (input.isPhasingUnit && input.attemptsThisOperationsStage >= PHASING_SPOT_ATTEMPTS_PER_OPERATIONS_STAGE) {
    return false;
  }
  return true;
}

/* ------------------------------------------------------------- *
 * 27.5 — Raids: general rules + chart [27.91] (S1 PDF 103)      *
 * ------------------------------------------------------------- */

/** Chart [27.91] general note: every raid requires expenditure of 5 CP by the raider. */
export const RAID_CP_COST = 5;
/** Chart [27.91]: no target in a Major City hex may be raided. */
export function isRaidableTargetHex(isMajorCityHex: boolean): boolean {
  return !isMajorCityHex;
}
/** 27.53: air landing strips are immune to airfield raids. */
export const AIRFIELD_RAID_IMMUNE_FACILITY = 'air-landing-strip';
/**
 * Chart [27.91]: no raider may perform the same raid in the same hex, or
 * attack the same truck convoy, more than once per OpStage.
 */
export function canRaidTargetAgainThisOpStage(
  lastRaidAt: CampaignPosition | null,
  targetKey: string,
  lastRaidTargetKey: string | null,
  at: CampaignPosition,
): boolean {
  if (lastRaidAt === null || lastRaidTargetKey !== targetKey) return true;
  return opStageIndex(at) !== opStageIndex(lastRaidAt);
}

/** 27.52/27.87: monthly raids require at least 6 OpStages between attempts. */
export const MIN_OPSTAGES_BETWEEN_MONTHLY_RAIDS = 6;

export function monthlyRaidSpacingSatisfied(
  lastRaidAt: CampaignPosition | null,
  at: CampaignPosition,
): boolean {
  if (lastRaidAt === null) return true;
  return opStageIndex(at) - opStageIndex(lastRaidAt) >= MIN_OPSTAGES_BETWEEN_MONTHLY_RAIDS;
}

/** 27.53: an airfield may not be raided more than once per Game-Turn. */
export function airfieldRaidableThisGameTurn(
  lastAirfieldRaidAt: CampaignPosition | null,
  at: CampaignPosition,
): boolean {
  if (lastAirfieldRaidAt === null) return true;
  return at.turn !== lastAirfieldRaidAt.turn;
}

/**
 * Chart [27.91] row "Target Water Pipeline" (27.52): die 1–4 target
 * destroyed, die 5–6 no effect; one attempt per OpStage; 5 CP; once per month
 * with at least 6 OpStages between raids.
 */
export const RAID_TABLE_27_91 = {
  waterPipeline: { destroyedOn: [1, 2, 3, 4], noEffectOn: [5, 6] },
  airfield: { capacityReducedOn: [1, 2], noEffectOn: [3, 4, 5, 6] },
  planesOnGround: { destroyedPercent: 10, destroyedOn: [1, 2], noEffectOn: [3, 4, 5], raiderEliminatedOn: [6] },
  supplyDump: { destroyedPercent: 10, destroyedOn: [1, 2], noEffectOn: [3, 4, 5], eliminatedIfCombatUnitsPresentOn: [6] },
  trucksInConvoy: { truckPointDestroyedOn: [1, 2], noEffectOn: [3, 4, 5], rpSecondRollEliminatedOn: [5, 6] },
} as const;

export function assertDie(die: number): void {
  if (!Number.isInteger(die) || die < 1 || die > 6) {
    throw new RangeError(`die roll must be an integer 1..6, got ${die}`);
  }
}

/** 27.52 / chart 27.91: water pipeline raid result. */
export function resolveWaterPipelineRaid(die: number): {
  pipelineDestroyed: boolean;
  raiderEliminated: boolean;
} {
  assertDie(die);
  return { pipelineDestroyed: die <= 4, raiderEliminated: false };
}

/**
 * 27.53 / chart 27.91: airfield raid — die 1–2 reduce airfield capacity one
 * level (Case 36.00), die 3–6 nothing; no casualties; SGSUs are NOT combat
 * units for this; air landing strips immune; airfields in major cities may
 * not be raided; once per airfield per Game-Turn.
 */
export function resolveAirfieldRaid(die: number): {
  capacityReducedOneLevel: boolean;
  raiderEliminated: boolean;
} {
  assertDie(die);
  return { capacityReducedOneLevel: die <= 2, raiderEliminated: false };
}

/**
 * 27.54 / chart 27.91: planes on the ground — die 1–2 destroy 10% (at least
 * one, if any planes are present) of ALL planes in the hex, planes chosen by
 * the raider; die 3–5 no effect; die 6 planes unaffected AND the raider is
 * eliminated. Planes in airfields/landing strips only (not flying boats); not
 * if enemy combat units are in the hex or in major cities.
 */
export const PLANE_RAID_DESTROY_PERCENT = 10;

export function planesDestroyedByRaid(planeCount: number): number {
  if (planeCount <= 0) return 0;
  return Math.max(1, Math.floor((planeCount * PLANE_RAID_DESTROY_PERCENT) / 100));
}

export function resolvePlaneRaid(die: number): {
  planesDestroyedPercent: number;
  raiderEliminated: boolean;
} {
  assertDie(die);
  return {
    planesDestroyedPercent: die <= 2 ? PLANE_RAID_DESTROY_PERCENT : 0,
    raiderEliminated: die === 6,
  };
}

/**
 * 27.53+27.54 combined raid: raiding player may combine airfield and
 * planes-on-ground attacks in the same hex into a single raid expending 10 CP,
 * results determined separately with the airfield first.
 */
export const COMBINED_AIRFIELD_PLANE_RAID_CP_COST = 10;

export function resolveCombinedAirfieldPlaneRaid(
  airfieldDie: number,
  planeDie: number,
): { airfield: ReturnType<typeof resolveAirfieldRaid>; planes: ReturnType<typeof resolvePlaneRaid>; raiderEliminated: boolean } {
  const airfield = resolveAirfieldRaid(airfieldDie);
  const planes = resolvePlaneRaid(planeDie);
  return { airfield, planes, raiderEliminated: airfield.raiderEliminated || planes.raiderEliminated };
}

/** Chart 27.91 supply-dump row percent. */
export const DUMP_RAID_DESTROY_PERCENT = 10;

export function suppliesDestroyedByRaid(supplyAmount: number): number {
  if (supplyAmount <= 0) return 0;
  return Math.floor((supplyAmount * DUMP_RAID_DESTROY_PERCENT) / 100);
}

/**
 * 27.55(a) / chart 27.91 "supply dump with no combat units": die 1–2 → 10% of
 * supplies in the dump destroyed, die 3–6 no effect.
 */
export function resolveUnguardedDumpRaid(die: number): {
  suppliesDestroyedPercent: number;
  raiderEliminated: boolean;
} {
  assertDie(die);
  return {
    suppliesDestroyedPercent: die <= 2 ? DUMP_RAID_DESTROY_PERCENT : 0,
    raiderEliminated: false,
  };
}

/**
 * 27.55(b) / chart 27.91 "supply dump WITH combat units in hex": roll two
 * dice and add; if the sum is EQUAL TO OR GREATER than the total Raw Close
 * Assault Defense Points of the combat units in the hex (ignore parentheses) the
 * raider survives and attacks as the unguarded case; if the sum is LESS the
 * raider is eliminated; if a 6 is rolled on either die the raider is
 * eliminated. (Text 27.55(b) says "higher than Raw Defensive Strength"; the
 * chart's equal-or-greater semantics are implemented — see header note.)
 * Unlike other raids a guarded dump MAY be attacked.
 */
export function resolveGuardedDumpRaid(
  die1: number,
  die2: number,
  guardRawDefensePoints: number,
): { raiderSurvives: boolean; raiderEliminated: boolean; sum: number } {
  assertDie(die1);
  assertDie(die2);
  if (!Number.isFinite(guardRawDefensePoints) || guardRawDefensePoints < 0) {
    throw new RangeError(`guard raw defense points must be a non-negative number, got ${guardRawDefensePoints}`);
  }
  const sum = die1 + die2;
  if (die1 === 6 || die2 === 6) {
    return { raiderSurvives: false, raiderEliminated: true, sum };
  }
  if (sum >= guardRawDefensePoints) {
    return { raiderSurvives: true, raiderEliminated: false, sum };
  }
  return { raiderSurvives: false, raiderEliminated: true, sum };
}

/** 27.56: if the raiders survive and the dump is dummy, it is revealed immediately. */
export const DUMMY_DUMP_REVEALED_ON_SURVIVAL = true;

export interface ConvoyTruck {
  carriesRps: boolean;
}

/**
 * 27.58 / chart 27.91 "trucks in convoy": raider expends 5 CP and rolls 1 die;
 * 1–2 → one Truck TOE Point (plus cargo) destroyed — truck type (heavy /
 * medium / light) chosen by the defender, cargo type by the raider; 3–6 fail.
 * If any truck carries RPs the raider adds +1 to the die roll and a resulting
 * 6 (or higher) eliminates the raider; if ALL trucks carry RPs the raider is
 * automatically eliminated and no trucks are affected.
 */
export function resolveTruckConvoyRaid(
  die: number,
  trucks: readonly ConvoyTruck[],
): { effectiveDie: number; truckPointDestroyed: boolean; raiderEliminated: boolean } {
  assertDie(die);
  if (trucks.length === 0) {
    throw new RangeError('convoy raid requires at least one truck in the hex');
  }
  const anyRps = trucks.some((t) => t.carriesRps);
  const allRps = trucks.every((t) => t.carriesRps);
  if (allRps) {
    return { effectiveDie: die, truckPointDestroyed: false, raiderEliminated: true };
  }
  const effectiveDie = anyRps ? die + 1 : die;
  return {
    effectiveDie,
    truckPointDestroyed: effectiveDie >= 1 && effectiveDie <= 2,
    raiderEliminated: anyRps ? effectiveDie >= 6 : false,
  };
}

/* ------------------------------------------------------------- *
 * 27.59 — Convoy interception during Truck Convoy Movement      *
 * ------------------------------------------------------------- */

/**
 * 27.59: during the Truck Convoy Movement Phase a convoy passing within 4
 * Movement CPs of a desert raider may be halted and attacked; the convoy uses
 * 5 CP (not required to exceed its CPA) as does the raider; the raider may
 * expend up to 5 additional CP to leave the hex and pays all CPs it uses.
 */
export const CONVOY_INTERCEPT_WITHIN_MOVEMENT_CPS = 4;
export const CONVOY_INTERCEPT_CP_COST = 5;
export const RAIDER_LEAVE_HEX_MAX_ADDITIONAL_CP = 5;

export function canInterceptConvoy(distanceInMovementCps: number): boolean {
  return distanceInMovementCps <= CONVOY_INTERCEPT_WITHIN_MOVEMENT_CPS;
}

/* ------------------------------------------------------------- *
 * 27.6 — Raid on Rommel (27.61–27.65)                           *
 * ------------------------------------------------------------- */

/** 27.61: only a CW LRDG may attempt to Assassinate/Capture Rommel. */
export function canAttemptRommelRaid(raider: { kind: DesertRaiderKind; side: Side }): boolean {
  return raider.kind === 'lrdg' && raider.side === 'commonwealth';
}

/** 27.63: cost 10 CP; if the LRDG has no CPs remaining it is also eliminated. */
export const ROMMEL_RAID_CP_COST = 10;

export function rommelRaidEliminatedIfNoCpRemaining(cpAfterCost: number): boolean {
  return cpAfterCost <= 0;
}

/** 27.63: the CW rolls TWO dice and consults the Raid on Rommel Table. */
export function rollRommelRaidDice(die1: number, die2: number): { die1: number; die2: number; table: 'cna.27.92-untranscribed' } {
  assertDie(die1);
  assertDie(die2);
  // Chart [27.92] is absent from the S1 printing (SI-020); the roll is returned
  // for lookup against a table that is deliberately NOT invented.
  return { die1, die2, table: 'cna.27.92-untranscribed' };
}

/** 27.64: max 4 Raids on Rommel per Campaign Game, only 1 in any shorter Scenario. */
export const ROMMEL_RAIDS_MAX_CAMPAIGN = 4;
export const ROMMEL_RAIDS_MAX_SHORT_SCENARIO = 1;

export function rommelRaidAllowed(raidsSoFar: number, isCampaignGame: boolean): boolean {
  return raidsSoFar < (isCampaignGame ? ROMMEL_RAIDS_MAX_CAMPAIGN : ROMMEL_RAIDS_MAX_SHORT_SCENARIO);
}

/** 27.65: flavor +1 modifier (e.g. related to McLean/Burton/Tone). */
export const ROMMEL_RAID_FLAVOR_MODIFIER = 1;

/* ------------------------------------------------------------- *
 * 27.7 — Commandos "Layforce" (27.71–27.77)                    *
 * ------------------------------------------------------------- */

/** 27.71: "A" Bn Special Service Brigade (CW), Cmdr Lt. Col. R.E. Laycock. */
export const LAYFORCE_UNIT = {
  name: '"A" Bn Special Service Brigade (CW)',
  commander: 'Lt. Col. R.E. Laycock',
} as const;

/** 27.72: if it starts an OpStage in Alexandria it may be placed that OpStage in any coastal hex. */
export function layforceMayBePlacedInCoastalHex(
  startsOpStageInAlexandria: boolean,
  targetIsCoastalHex: boolean,
): boolean {
  return startsOpStageInAlexandria && targetIsCoastalHex;
}

/** 27.73: must spend one full Game-Turn in Alexandria before landing. */
export const LAYFORCE_GAME_TURNS_IN_ALEXANDRIA = 1;

/**
 * 27.73: landing expends 5 CP per 50 hexes moved by the transporting ship(s)
 * that OpStage (or fraction), plus the terrain cost of the landing hex.
 */
export const LAYFORCE_LANDING_CP_PER_HEXES = 5;
export const LAYFORCE_LANDING_HEXES_PER_UNIT = 50;

export function layforceLandingCp(shipHexesMovedThisOpStage: number, landingHexTerrainCost: number): number {
  if (!Number.isFinite(shipHexesMovedThisOpStage) || shipHexesMovedThisOpStage < 0) {
    throw new RangeError(`ship hexes moved must be a non-negative number, got ${shipHexesMovedThisOpStage}`);
  }
  if (!Number.isFinite(landingHexTerrainCost) || landingHexTerrainCost < 0) {
    throw new RangeError(`terrain cost must be a non-negative number, got ${landingHexTerrainCost}`);
  }
  return Math.ceil(shipHexesMovedThisOpStage / LAYFORCE_LANDING_HEXES_PER_UNIT) * LAYFORCE_LANDING_CP_PER_HEXES + landingHexTerrainCost;
}

/** 27.74: no supplies needed for the first 3 OpStages after landing (incl. the landing OpStage). */
export const LAYFORCE_FREE_SUPPLY_OPSTAGES = 3;

export function layforceNeedsSupply(
  landingOpStage: CampaignPosition,
  at: CampaignPosition,
): boolean {
  return opStageIndex(at) - opStageIndex(landingOpStage) >= LAYFORCE_FREE_SUPPLY_OPSTAGES;
}

/** 27.75: if used for a commando raid, trucks may not be loaded with it. */
export function layforceMayNotBeLoadedOnTrucksForCommandoRaid(): true {
  return true;
}

/**
 * 27.76 (and 27.89): replacing one lost TOE point requires 3 Infantry RPs
 * trained for a 12-OpStage period with the unit in Alexandria.
 */
export const RP_REPLACEMENT_COST = { infantryRps: 3, trainingOpStages: 12 } as const;

/** 27.77: Layforce may be transported by a Commonwealth Fleet ship. */
export function layforceTransportedByCommonwealthShip(): true {
  return true;
}

/**
 * 27.77: if the transporting ship(s) remain in the landing coastal hex,
 * Layforce may retreat into the ship (this satisfies mandated retreats) and
 * may freely re-embark; once moved into a ship, the ship immediately moves
 * back to Alexandria.
 */
export function layforceMayRetreatIntoShip(shipRemainsInLandingCoastalHex: boolean): boolean {
  return shipRemainsInLandingCoastalHex;
}
export const LAYFORCE_EMBARKED_SHIP_RETURNS_TO = ALEXANDRIA_HEXES;

/* ------------------------------------------------------------- *
 * 27.8 — SAS Brigade (27.81–27.89) + chart [27.93] (S1 PDF 98)   *
 * ------------------------------------------------------------- */

/** 27.81: SAS Brigade is a battalion-size infantry unit, basic CPA 15 (OA sheets 04.46). */
export const SAS_CPA = 15;
/** 27.88: if a CW SAS stacks with an LRDG its CPA increases to 30 and it is hidden like an LRDG. */
export const SAS_CPA_STACKED_WITH_LRDG = 30;

export function sasCpa(stackedWithLrdg: boolean): number {
  return stackedWithLrdg ? SAS_CPA_STACKED_WITH_LRDG : SAS_CPA;
}

/**
 * 27.82: SAS may raid enemy airfields guarded or unguarded, but may complete
 * the raid (plane-destruction roll) only if NO Axis combat units are in the
 * hex; if present it must eliminate/force them to retreat first (normal combat).
 */
export function sasMayCompleteAirfieldRaid(axisCombatUnitsInHex: boolean): boolean {
  return !axisCombatUnitsInHex;
}

/**
 * 27.83: SAS debarked from any ONE Commonwealth ship in any coastal hex at 5
 * CP per 50 Movement Points (or fraction) used by the ship; airdropped
 * (Case 42.4) at 5 CP. SAS may be motorized but NOT if transported by air/sea
 * on a raid; it moves as normal infantry or commando.
 */
export const SAS_SEA_DEBARK_CP_PER_MOVEMENT_POINTS = 5;
export const SAS_SEA_DEBARK_MOVEMENT_POINTS_PER_UNIT = 50;
export const SAS_AIRDROP_CP_COST = 5;

export function sasDebarkCp(shipMovementPointsUsed: number): number {
  if (!Number.isFinite(shipMovementPointsUsed) || shipMovementPointsUsed < 0) {
    throw new RangeError(`ship movement points must be a non-negative number, got ${shipMovementPointsUsed}`);
  }
  return Math.ceil(shipMovementPointsUsed / SAS_SEA_DEBARK_MOVEMENT_POINTS_PER_UNIT) * SAS_SEA_DEBARK_CP_PER_MOVEMENT_POINTS;
}

/** 27.84: sea/air transported SAS is in supply for 3 consecutive OpStages (incl. the transportation OpStage). */
export const SAS_TRANSPORT_SUPPLY_OPSTAGES = 3;

export function sasTransportedNeedsOwnSupply(
  transportationOpStage: CampaignPosition,
  at: CampaignPosition,
): boolean {
  return opStageIndex(at) - opStageIndex(transportationOpStage) >= SAS_TRANSPORT_SUPPLY_OPSTAGES;
}

/**
 * Chart [27.93] (S1 PDF 98): SAS Raid Table — percent of planes on the ground
 * in the hex destroyed for die 1..6: 0, 10, 25, 25, 33, 50.
 */
export const SAS_RAID_TABLE_27_93: readonly number[] = [0, 10, 25, 25, 33, 50];

/**
 * 27.85/27.86: SAS may attempt to destroy planes on any Axis Air Facility
 * with no Axis combat units present at attempt time, in any Movement or
 * Combat Segment; roll 1 die and remove the resultant percentage of EACH type
 * and make of plane present (SAS TOE Strength irrelevant).
 */
export function sasMayAttemptPlaneDestruction(axisCombatUnitsPresentAtAttempt: boolean): boolean {
  return !axisCombatUnitsPresentAtAttempt;
}

export function sasRaidDestroyedPercent(die: number): number {
  assertDie(die);
  return SAS_RAID_TABLE_27_93[die - 1] as number;
}

/** 27.86: planes removed per type/make present = floor(count * percent / 100). */
export function sasRaidPlanesDestroyed(die: number, planesOfTypePresent: number): number {
  if (!Number.isFinite(planesOfTypePresent) || planesOfTypePresent < 0) {
    throw new RangeError(`planes present must be a non-negative number, got ${planesOfTypePresent}`);
  }
  return Math.floor((planesOfTypePresent * sasRaidDestroyedPercent(die)) / 100);
}

/** 27.87: the SAS raid costs 3 CP in addition to other CPs that OpStage; one such raid per month, ≥6 OpStages between raids. */
export const SAS_RAID_CP_COST = 3;

/** 27.88: SAS may move after its raid per continual movement/cohesion; the LRDG must escort a stacked SAS back ("returned home"). */
export const SAS_MAY_MOVE_AFTER_RAID = true;
export const LRDG_MUST_ESCORT_STACKED_SAS_HOME = true;

/** 27.89: if the SAS Brigade is eliminated entirely it may never be received/replaced. */
export function sasReplaceableAfterTotalElimination(): false {
  return false;
}
