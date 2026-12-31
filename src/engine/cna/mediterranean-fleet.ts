/**
 * S1 rule area 30.0 — Commonwealth Mediterranean fleet (ships, off-shore
 * bombardment, damage, Italian Chariot raids, naval transport of troops)
 * plus the port charts the section cross-references ([55.3] Port Capacity
 * and Efficiency Level Chart, [30.46] Chariot Table, [30.6] Fleet
 * Reinforcement Schedule, Air Bombardment Table Commonwealth Fleet row).
 *
 * Source attribution (registered sources only; dense charts verified
 * against rendered page images during reading):
 * - S1 PDF page 41: 30.0 general (ships abstracted; only BB/CL/DD take part
 *   in barrage and AA fire); [30.11] counters have names and represent ship
 *   types; [30.12] each counter has two strength numbers — Gun Rating (=
 *   Actual Barrage Strength Points) and AA/Flak rating — printed example
 *   Queen Elizabeth: Gun/barrage 6, AA 12; a ship is fully sunk only when
 *   ALL Gun and AA points are lost, proportionally; [30.13] Gun Rating is the
 *   damage-resistance track (sunk = all Gun Points eliminated); [30.14] no
 *   Stacking Points — ships stack freely in any coastal/all-sea hex;
 *   [30.15] Movement Range 100 sea hexes from Alexandria; ships may NOT be
 *   placed west of hexrow xx29 on Map B; ships do not move — they are placed
 *   in their assigned hex at the start of the Operations Stage; [30.16] no
 *   fuel/ammunition; a ship must spend 2 Operations Stages in Port per 1
 *   Operations Stage in action, and no single ship may spend more than 3
 *   consecutive Operations Stages at sea (else 6 in Port); [30.17] San
 *   Giorgio (Italian, partially sunk in Tobruk harbor): fires as artillery
 *   until removed or sunk, may not move, may fire into adjacent hexes
 *   including at Commonwealth ships adjacent through sea hexsides.
 * - S1 PDF page 42: 30.2 off-shore bombardment — [30.21] ships bombard any
 *   coastal hex they are in; battleships and heavy cruisers (4-pointers) may
 *   additionally bombard any hex adjacent to the coastal hex they are in;
 *   [30.22] Ship Gun Ratings = Actual Artillery Strength Points, no
 *   ammunition, HALVED when firing 2 hexes distant (BB/heavy cruisers firing
 *   at an adjacent hex are halved); [30.23] bombardment by moving from the
 *   home Port (usually Alexandria) to any hex within Movement Range —
 *   printed example: Valiant (BB) + Ajax (heavy cruiser) to the Derna hex in
 *   the Fleet Assignment Segment, and one Barrage Step of that Operations
 *   Stage may bombard Derna and adjacent hexes; [30.24] each ship's Barrage
 *   Strength is usable only ONCE per Operations Stage (in the 30.23 example
 *   the Commonwealth could fire twice, once per ship; which Barrage Step is
 *   the player's choice). 30.3 attacking ships — [30.31] damage sources:
 *   air bombardment (39.3), coastal guns (30.35), Italian Chariot raid
 *   (30.4); [30.32] enemy bombers/fighter-bombers/torpedo planes bomb a
 *   ship counter in the same hex to reduce its Gun Rating / put it out of
 *   action; [30.33] bombing ships requires an assigned mission — an
 *   unassigned plane in the same hex may NOT attack (41.3/41.7); [30.34]
 *   damage is in Gun Rating Points per the Air Bombardment Table — printed
 *   example: Ajax (Gun 4, AA 4) suffering two Damage Points has Gun Rating 2;
 *   [30.35] artillery units (Vulnerability Rating <= 6) and emplaced guns in
 *   the same hex may fire at ships as artillery but may not fire that Stage
 *   against land units; total Raw Artillery Points are halved, then the Air
 *   Bombardment Table Bomb Points column applies; emplaced guns (0 CPA) are
 *   NOT halved; [30.36] a ship with Gun Rating < 50% of Face Value may not
 *   leave Port until repaired (prose: "to better than 50%"); if the entire
 *   Gun Rating is eliminated the ship is sunk, unrecoverable; [30.37] repair
 *   = stay in Alexandria 6 consecutive Operations Stages to repair one Gun
 *   Rating level; moving before 6 Stages restarts the count. 30.4 Italian
 *   10th Light Flotilla Chariot Raids — [30.41] from July 1941 the Axis may
 *   attempt a raid on Alexandria; [30.42] planned 2 weeks (6 Operations
 *   Stages) in advance, occurs on the 7th Operations Stage after the
 *   planning stage; [30.43] occurs in the Air Mission Completion Segment of
 *   the Land Support Air Phase (after ships set out) of the Ship Assignment
 *   Phase; [30.44] the Axis announces and rolls one die on the Chariot Table
 *   [30.46]; [30.45] no supplies needed; only ONCE per game; campaign game
 *   only; [30.46] Chariot Table (S1 PDF 177, top-left): die 1 -> roll three
 *   dice; 2,3 -> two dice; 4,5 -> one die; 6 -> no effect; the total of the
 *   rolled dice = Damage Points (per 30.34) distributable among the ships
 *   in the hex at the Axis player's choice. 30.5 naval transport of troops
 *   (Commonwealth only; supplies by sea = 00.00) — [30.51] transfers between
 *   ports depend on Port Personnel Capacity; ports incapacitated by Enemy
 *   Air Bombardment (39.3) cannot receive/ship personnel; [30.52] only ONE
 *   transfer of personnel per Operations Stage per port, in the Truck Convoy
 *   Movement Phase; only one transfer (E-W) per Operations Stage in any one
 *   port regardless of direction; [30.53] a personnel transfer may affect
 *   shipments of supplies received (30.57); [30.54] troops embarked/debarked
 *   at a port are limited by Port Personnel Capacity = the number of
 *   Stacking Points the port can take in/send out in a given Operations
 *   Stage ([55.3] In/Out columns), limited by the SMALLER of the embarkation
 *   and debarkation ports; [30.55] the unit must start the Operations Stage in
 *   the port of debarkation, spends no CP in earlier phases, and in the
 *   Truck Convoy Segment is transferred to the port of embarkation, landing
 *   at CP cost = CPA; [30.56] no transfer when a port is incapacitated by
 *   Enemy Air Bombardment (39.3); transfers only between Friendly-controlled
 *   ports ("Control" = last Player to occupy the hex); [30.57] a port
 *   handling troops/supplies is reduced per 30.59 — printed example: Benghazi
 *   bringing in troops reduces its supply transport capacity by 25% for that
 *   Operations Stage; [30.58] ports blockable by mines etc. (50.2); if a
 *   port is below 2/3 (67%, rounded UP) of capacity it may not receive or
 *   send personnel; a totally incapacitated port may not receive or send;
 *   [30.59] the Port Capacity Chart is a separate sheet ([55.3]). 30.6 Fleet
 *   Reinforcement Schedule heading (table on S1 PDF 142).
 * - S1 PDF page 142 (left half): chart [30.6] COMMONWEALTH FLEET
 *   REINFORCEMENT SCHEDULE — transcribed verbatim as
 *   FLEET_REINFORCEMENT_SCHEDULE_30_6. Footnotes: "Deploy:" = beginning of
 *   the first Operations Stage of the first Game-Turn; "3/8:" = third
 *   Operations Stage of the eighth Game-Turn; "1/33:" = first Operations
 *   Stage of the thirty-third Game-Turn; "BB, etc.:" type as printed on the
 *   counter; all deploy at the Alexandria port hex except that any ONE of
 *   the three starred light cruisers (CL*) and any TWO of the seven starred
 *   destroyers (DD†) may deploy at Valetta (Malta).
 * - S1 PDF pages 107–108: AIR BOMBARDMENT TABLE incl. the Commonwealth Fleet
 *   row (key: "a = Use only when attacking ships of the Commonwealth Fleet.
 *   Attacks consisting of Bomb and Torpedo Points are performed as two
 *   attacks...") — cited for [30.34]/[30.35]; the full CRT is NOT
 *   transcribed here, so table lookups are left to the caller.
 * - S1 PDF page 177 (top-left): chart [30.46] CHARIOT TABLE — transcribed
 *   verbatim as CHARIOT_TABLE_30_46.
 * - S1 PDF page 110 (left chart): chart [55.3] PORT CAPACITY AND EFFICIENCY
 *   LEVEL CHART — transcribed verbatim as PORT_CAPACITY_CHART_55_3, incl.
 *   header notes (efficiency: a loss of one level decreases capacity by 1
 *   over the listed level; reinforcements never affected; SP and tonnage
 *   independent; "*" Bizerta may not be used by the Axis before Game-Turn 35;
 *   "†" Tobruk begins below its listed efficiency due to the San Giorgio
 *   partially blocking the harbor; any one 0-SP unit may be shipped in).
 * - S1 PDF page 79: Case 60.45 initial Commonwealth fleet = 1 BB + 3 CL +
 *   7 DD; per SI-004 (docs/source-issues.md) conflicting S2/S4 deployment
 * * lists are ignored. Also pre-existing as INITIAL_FLEET in
 *   src/scenario/initial-support.ts.
 *
 * Interpretation notes (documented, not presented as official errata):
 * - [30.36] boundary: the operative prohibition is "Gun Rating < 50% of Face
 *   Value may not leave Port"; the repair-target prose says "better than
 *   50%". Implemented literally: blocked iff gunRating * 2 < faceGunRating
 *   (exactly 50% may leave). Flagged for human review.
 * - [30.22] halving returns the exact gunRating / 2 (the rule prints no
 *   rounding rule; no rounding is invented).
 * - [30.15] "west of hexrow xx29 on Map B": hex IDs are letter + 4 digits
 *   (parseHexId: first pair northSouth, second pair eastWest). Per the
 *   binding docs/map-coordinate-system.md, digits 3-4 (eastWest) INCREASE
 *   EASTWARD (Tobruk C4807 at 23.98E vs Sidi Barrani C4331 at 25.9E; on Map
 *   B, Jalo B0513 at 21.55E is west of Derna B5925 at 22.63E), so "west of
 *   hexrow xx29" = Map B hexes with eastWest < 29 (the xx29 line itself is
 *   allowed). Encoded as isWestOfMapBHexRow29(). The resulting tension with
 *   the glossed [30.23] Derna (B5925, eastWest 25) example is flagged as
 *   SI-021 in docs/source-issues.md.
 * - [30.41] "July 1941" is kept as an opaque label string (the repo has no
 *   turn->date mapping, campaign turns are integers 1..111), same approach
 *   as the printed date-like Game-Turn labels in 27.16.
 * - [30.42] the raid occurs on the 7th Operations Stage after the planning
 *   stage, counted in linear OpStage index (turn-1)*3 + (operationStage-1).
 */

import type { OperationsStage } from '../types.js';
import type { CampaignPosition, SourceReference } from '../../scenario/campaign.js';
import { ALEXANDRIA_HEXES } from '../../scenario/campaign.js';
import { parseHexId } from '../../scenario/map-grid.js';
import { opStageIndex } from './desert-raiders.js';
import { TRUCK_CONVOY_MOVEMENT_PHASE_ID } from './reinforcements.js';

export const MEDITERRANEAN_FLEET_RULE_IDS = {
  fleetGeneral: 'cna.30.0',
  shipCounters: 'cna.30.11',
  gunAndAaRatings: 'cna.30.12',
  gunRatingDamageResistance: 'cna.30.13',
  noStackingPoints: 'cna.30.14',
  movementRangeAndPlacement: 'cna.30.15',
  noFuelAmmoAndPortCycle: 'cna.30.16',
  sanGiorgio: 'cna.30.17',
  bombardmentGeneral: 'cna.30.2',
  bombardmentTargets: 'cna.30.21',
  bombardmentStrengthHalvedAtTwoHexes: 'cna.30.22',
  bombardmentByMovingFromPort: 'cna.30.23',
  barrageOncePerOpStagePerShip: 'cna.30.24',
  attackingShipsGeneral: 'cna.30.3',
  damageSources: 'cna.30.31',
  airBombardmentOfShips: 'cna.30.32',
  assignedMissionRequired: 'cna.30.33',
  damageInGunRatingPoints: 'cna.30.34',
  artilleryAgainstShips: 'cna.30.35',
  gunRatingLossPortRestrictionAndSinking: 'cna.30.36',
  repairInAlexandria: 'cna.30.37',
  chariotRaidsGeneral: 'cna.30.4',
  chariotEarliestJuly1941: 'cna.30.41',
  chariotPlannedSixOpStagesAhead: 'cna.30.42',
  chariotOccurrenceSegment: 'cna.30.43',
  chariotAnnounceAndRoll: 'cna.30.44',
  chariotOncePerGameCampaignOnly: 'cna.30.45',
  chariotTable: 'cna.30.46',
  navalTransportGeneral: 'cna.30.5',
  portPersonnelCapacity: 'cna.30.51',
  oneTransferPerOpStagePerPort: 'cna.30.52',
  transferAffectsSupplies: 'cna.30.53',
  embarkDebarkLimitSmallerPort: 'cna.30.54',
  transferMovementRules: 'cna.30.55',
  incapacitatedAndFriendlyPorts: 'cna.30.56',
  supplyCapacityReducedByTroopTransfer: 'cna.30.57',
  twoThirdsCapacityPersonnelBan: 'cna.30.58',
  portCapacityChartReference: 'cna.30.59',
  fleetReinforcementSchedule: 'cna.30.6',
  portCapacityChart: 'cna.55.3',
  initialFleetCase60_45: 'cna.60.45',
} as const;

export const MEDITERRANEAN_FLEET_SOURCES: readonly SourceReference[] = [
  { sourceId: 'S1', pdfPage: 41, reference: '30.0–30.17 fleet general, ship counters, ratings, placement, port cycle, San Giorgio' },
  { sourceId: 'S1', pdfPage: 42, reference: '30.2 bombardment (30.21–30.24), 30.3 attacking ships (30.31–30.37), 30.4 Chariot raids (30.41–30.46), 30.5 naval transport (30.51–30.59), 30.6 heading' },
  { sourceId: 'S1', pdfPage: 107, reference: 'Air Bombardment Table, Bomb Points column (cited by 30.34/30.35; full CRT not transcribed)' },
  { sourceId: 'S1', pdfPage: 108, reference: 'Air Bombardment Table incl. Commonwealth Fleet row (key a) and key text (cited by 30.34/30.35)' },
  { sourceId: 'S1', pdfPage: 142, reference: 'chart [30.6] Commonwealth Fleet Reinforcement Schedule (left half of page)' },
  { sourceId: 'S1', pdfPage: 177, reference: 'chart [30.46] Chariot Table (top-left of page)' },
  { sourceId: 'S1', pdfPage: 110, reference: 'chart [55.3] Port Capacity and Efficiency Level Chart (left chart of page)' },
  { sourceId: 'S1', pdfPage: 79, reference: 'Case 60.45 initial Commonwealth fleet (1 BB + 3 CL + 7 DD); SI-004: conflicting S2/S4 deployment lists ignored' },
];

/* ------------------------------------------------------------- *
 * 30.11–30.14 — ship counters and characteristics               *
 * ------------------------------------------------------------- */

export type ShipType = 'BB' | 'CA' | 'CL' | 'CL-AA' | 'DD';

export interface ShipCounter {
  readonly name: string;
  readonly type: ShipType;
  /** [30.12] face (printed) Gun Rating = Actual Barrage Strength Points. */
  readonly faceGunRating: number;
  /** [30.12] face (printed) AA/Flak rating. */
  readonly faceAaRating: number;
  /** Current Gun Rating; sunk when this reaches 0 ([30.13]/[30.36]). */
  readonly gunRating: number;
  /** Current AA rating; lost proportionally with Gun Rating ([30.12]). */
  readonly aaRating: number;
  /** Hex the ship is placed in for the current Operations Stage, or null if in Port/off-map. */
  hexId: string | null;
  /** [30.36] entire Gun Rating eliminated => sunk, unrecoverable. */
  sunk: boolean;
}

export function makeShip(name: string, type: ShipType, faceGunRating: number, faceAaRating: number): ShipCounter {
  if (!Number.isInteger(faceGunRating) || faceGunRating <= 0) {
    throw new RangeError(`face Gun Rating must be a positive integer, got ${faceGunRating}`);
  }
  if (!Number.isFinite(faceAaRating) || faceAaRating < 0) {
    throw new RangeError(`face AA rating must be a non-negative number, got ${faceAaRating}`);
  }
  return { name, type, faceGunRating, faceAaRating, gunRating: faceGunRating, aaRating: faceAaRating, hexId: null, sunk: false };
}

/** [30.14] ships have no Stacking Points and stack freely in any coastal/all-sea hex. */
export const SHIPS_HAVE_NO_STACKING_POINTS = true;

/** [30.12] printed example: Queen Elizabeth — Gun/barrage 6, AA 12 (S1 PDF 41). */
export const QUEEN_ELIZABETH_GOLDEN_30_12 = Object.freeze({ name: 'Queen Elizabeth', type: 'BB' as const, gunRating: 6, aaRating: 12 });

/** [30.34] printed example: Ajax (Gun 4, AA 4) suffering two Damage Points -> Gun Rating 2 (S1 PDF 42). */
export const AJAX_DAMAGE_EXAMPLE_30_34 = Object.freeze({ name: 'Ajax', gunBefore: 4, aaBefore: 4, damagePoints: 2, gunAfter: 2 });

/** [30.23] printed example: Valiant (BB) + Ajax (heavy cruiser) may move from Alexandria to the Derna hex in the Fleet Assignment Segment and bombard Derna + adjacent hexes (S1 PDF 42). */
export const VALIANT_AJAX_DERNA_EXAMPLE_30_23 = Object.freeze({
  ships: ['Valiant', 'Ajax'],
  targetHexId: 'B5925', // Derna (src/scenario/campaign.ts VICTORY_LOCATIONS)
  segment: 'fleet-assignment',
});

/** [30.31] the only damage sources against ships: air bombardment (39.3), coastal guns (30.35), Chariot raid (30.4). */
export const SHIP_DAMAGE_SOURCES_30_31 = Object.freeze(['air-bombardment-39.3', 'coastal-guns-30.35', 'chariot-raid-30.4'] as const);

/* ------------------------------------------------------------- *
 * 30.12/30.34/30.36 — damage application                        *
 * ------------------------------------------------------------- */

/**
 * Apply damagePoints (Gun Rating Points per the Air Bombardment Table,
 * [30.34]) to a ship. Gun Rating is reduced point-for-point; the AA rating
 * is lost PROPORTIONALLY ([30.12]: the ship is fully sunk only when all Gun
 * and AA points are lost proportionally), so aa = faceAa * gun / faceGun.
 * If the entire Gun Rating is eliminated the ship is sunk and unrecoverable
 * ([30.36]). Returns a new ShipCounter; the input is not mutated.
 */
export function applyShipDamage(ship: ShipCounter, damagePoints: number): ShipCounter {
  if (!Number.isInteger(damagePoints) || damagePoints < 0) {
    throw new RangeError(`damage points must be a non-negative integer, got ${damagePoints}`);
  }
  const gunRating = Math.max(0, ship.gunRating - damagePoints);
  const sunk = gunRating === 0;
  const aaRating = sunk ? 0 : ship.faceAaRating * (gunRating / ship.faceGunRating);
  return { ...ship, gunRating, aaRating, sunk };
}

/** Current Gun Rating as a fraction of face value ([30.36] 50% threshold). */
export function gunRatingFraction(ship: ShipCounter): number {
  return ship.gunRating / ship.faceGunRating;
}

/**
 * [30.36] a ship whose Gun Rating is below 50% of its Face Value may not
 * leave Port. Operative clause implemented literally: blocked iff
 * gunRating * 2 < faceGunRating (exactly 50% may leave; the "better than
 * 50%" repair-target prose is noted in the header, not decided as errata).
 * A sunk ship may never leave Port.
 */
export function mayLeavePort(ship: ShipCounter): boolean {
  if (ship.sunk) return false;
  return ship.gunRating * 2 >= ship.faceGunRating;
}

/* ------------------------------------------------------------- *
 * 30.37 — repair in Alexandria                                  *
 * ------------------------------------------------------------- */

/** [30.37] 6 consecutive Operations Stages in Alexandria repair one Gun Rating level. */
export const REPAIR_CONSECUTIVE_ALEXANDRIA_OPSTAGES = 6;

/** Advance the consecutive-Alexandria repair count; moving before 6 Stages restarts it ([30.37]). */
export function advanceRepairStreak(consecutiveStagesInAlexandria: number, movedThisStage: boolean): number {
  if (!Number.isInteger(consecutiveStagesInAlexandria) || consecutiveStagesInAlexandria < 0) {
    throw new RangeError(`consecutive stages must be a non-negative integer, got ${consecutiveStagesInAlexandria}`);
  }
  return movedThisStage ? 0 : consecutiveStagesInAlexandria + 1;
}

/** Whether the streak has reached the 6-stage threshold for one repaired Gun Rating level ([30.37]). */
export function gunLevelRepairedAt(consecutiveStagesInAlexandria: number): boolean {
  return consecutiveStagesInAlexandria >= REPAIR_CONSECUTIVE_ALEXANDRIA_OPSTAGES;
}

/** Apply one repaired Gun Rating level (capped at face); AA restored proportionally per [30.12]. */
export function applyRepair(ship: ShipCounter): ShipCounter {
  if (ship.sunk) {
    throw new RangeError(`sunk ship ${ship.name} is unrecoverable ([30.36])`);
  }
  const gunRating = Math.min(ship.faceGunRating, ship.gunRating + 1);
  return { ...ship, gunRating, aaRating: ship.faceAaRating * (gunRating / ship.faceGunRating) };
}

/* ------------------------------------------------------------- *
 * 30.15/30.16 — placement, range, port cycle                    *
 * ------------------------------------------------------------- */

/** [30.15] Movement Range: 100 sea hexes from Alexandria (S1 PDF 41). */
export const SHIP_MOVEMENT_RANGE_SEA_HEXES = 100;

/** [30.15] ships may NOT be placed west of hexrow xx29 on Map B (S1 PDF 41). */
export const MAP_B_HEXROW_LIMIT_EASTWEST = 29;

/**
 * [30.15] West-of-hexrow-xx29 test on Map B. Hex IDs are letter + 4 digits;
 * per docs/map-coordinate-system.md the eastWest pair (digits 3-4) increases
 * EASTWARD, so "west of hexrow xx29" = Map B hexes with eastWest < 29 (the
 * xx29 line itself is not west of itself and is allowed). See header note
 * and SI-021 in docs/source-issues.md.
 */
export function isWestOfMapBHexRow29(hexId: string): boolean {
  const { mapSection, eastWest } = parseHexId(hexId); // throws on invalid IDs
  return mapSection === 'B' && eastWest < MAP_B_HEXROW_LIMIT_EASTWEST;
}

/** [30.15] whether a ship may be placed in the given hex at all (hexrow limit; sea/coastal check is the caller's, map data lives in track/map). */
export function shipMayBePlacedInHex(hexId: string): boolean {
  return !isWestOfMapBHexRow29(hexId);
}

/** [30.15] range check: sea-hex distance from Alexandria must be <= 100. */
export function withinFleetMovementRange(seaHexesFromAlexandria: number): boolean {
  if (!Number.isFinite(seaHexesFromAlexandria) || seaHexesFromAlexandria < 0) {
    throw new RangeError(`sea-hex distance must be a non-negative number, got ${seaHexesFromAlexandria}`);
  }
  return seaHexesFromAlexandria <= SHIP_MOVEMENT_RANGE_SEA_HEXES;
}

/** [30.16] a ship must spend 2 Operations Stages in Port per 1 Operations Stage in action. */
export const PORT_OPSTAGES_PER_SEA_OPSTAGE = 2;

/** [30.16] no single ship may spend more than 3 consecutive Operations Stages at sea. */
export const MAX_CONSECUTIVE_SEA_OPSTAGES = 3;

/** [30.16] exceeding the 3-consecutive-sea-Stage limit forces 6 Operations Stages in Port. */
export const MANDATORY_PORT_OPSTAGES_AFTER_EXCEEDING = 6;

/** [30.16] port stages owed for a number of sea stages (2:1 ratio). */
export function portOpStagesOwedForSeaOpStages(seaOpStages: number): number {
  if (!Number.isInteger(seaOpStages) || seaOpStages < 0) {
    throw new RangeError(`sea OpStages must be a non-negative integer, got ${seaOpStages}`);
  }
  return seaOpStages * PORT_OPSTAGES_PER_SEA_OPSTAGE;
}

/** Advance the consecutive-at-sea streak; spending the stage in Port resets it ([30.16]). */
export function advanceSeaStreak(consecutiveSeaOpStages: number, atSeaThisOpStage: boolean): number {
  if (!Number.isInteger(consecutiveSeaOpStages) || consecutiveSeaOpStages < 0) {
    throw new RangeError(`consecutive sea OpStages must be a non-negative integer, got ${consecutiveSeaOpStages}`);
  }
  return atSeaThisOpStage ? consecutiveSeaOpStages + 1 : 0;
}

/** [30.16] mandatory port stages once the streak exceeds MAX_CONSECUTIVE_SEA_OPSTAGES. */
export function mandatoryPortOpStages(consecutiveSeaOpStages: number): number {
  return consecutiveSeaOpStages > MAX_CONSECUTIVE_SEA_OPSTAGES ? MANDATORY_PORT_OPSTAGES_AFTER_EXCEEDING : 0;
}

/* ------------------------------------------------------------- *
 * 30.17 — San Giorgio (Tobruk harbor)                           *
 * ------------------------------------------------------------- */

/** [30.17] the Italian San Giorgio, partially sunk in Tobruk harbor (C4807). */
export const SAN_GIORGIO_30_17 = Object.freeze({
  name: 'San Giorgio',
  hexId: 'C4807', // Tobruk (src/scenario/campaign.ts VICTORY_LOCATIONS)
  mayMove: false,
  firesAsArtillery: true,
  mayFireIntoAdjacentHexesIncludingSeaHexsides: true,
  effectEndsWhenRemovedOrSunk: true,
});

/* ------------------------------------------------------------- *
 * 30.21–30.24 — off-shore bombardment                            *
 * ------------------------------------------------------------- */

/** [30.21] battleships and heavy cruisers (4-pointers) may bombard adjacent hexes, not just their own coastal hex. */
export function shipMayBombardAdjacentHexes(type: ShipType): boolean {
  return type === 'BB' || type === 'CA';
}

/**
 * [30.21] whether `ship` placed in coastal hex `shipHexId` may bombard
 * `targetHexId`. Any ship may bombard the coastal hex it is in; only BB/CA
 * may bombard a hex adjacent to that coastal hex. `targetIsAdjacentToShipHex`
 * is supplied by the caller (map adjacency, track/map).
 */
export function canBombardTarget(
  ship: ShipCounter,
  shipHexId: string,
  targetHexId: string,
  targetIsAdjacentToShipHex: boolean,
): boolean {
  if (ship.sunk) return false;
  if (targetHexId === shipHexId) return true;
  return targetIsAdjacentToShipHex && shipMayBombardAdjacentHexes(ship.type);
}

/**
 * [30.22] bombardment strength = Ship Gun Rating (= Actual Artillery
 * Strength Points, no ammunition); HALVED when firing 2 hexes distant —
 * i.e. a BB/CA firing at an adjacent hex (the [30.23] Derna example) fires
 * at half strength. Returns the exact gunRating / 2; the rule prints no
 * rounding rule and none is invented. Returns 0 when the target is not
 * bombable ([30.21]).
 */
export function bombardmentStrength(
  ship: ShipCounter,
  shipHexId: string,
  targetHexId: string,
  targetIsAdjacentToShipHex: boolean,
): number {
  if (!canBombardTarget(ship, shipHexId, targetHexId, targetIsAdjacentToShipHex)) return 0;
  if (targetHexId === shipHexId) return ship.gunRating;
  return ship.gunRating / 2; // adjacent hex = 2 hexes distant ([30.22])
}

/**
 * [30.24] each ship's Barrage Strength is usable only ONCE per Operations
 * Stage. `shipsThatFiredThisOpStage` is the set of ship names already fired.
 */
export function canBarrageThisOpStage(ship: ShipCounter, shipsThatFiredThisOpStage: ReadonlySet<string>): boolean {
  return !ship.sunk && !shipsThatFiredThisOpStage.has(ship.name);
}

/* ------------------------------------------------------------- *
 * 30.32/30.33/30.35 — attacking ships                            *
 * ------------------------------------------------------------- */

/** [30.33] an unassigned plane in the same hex may NOT attack a ship (41.3/41.7); bombing ships requires an assigned mission ([30.32]). */
export const UNASSIGNED_PLANE_MAY_NOT_ATTACK_SHIP = true;

/**
 * [30.35] Raw Artillery Points of artillery units (Vulnerability Rating
 * <= 6) firing at ships in the same hex are halved before the Air
 * Bombardment Table Bomb Points column applies; emplaced guns (0 CPA) are
 * NOT halved. Returns the bomb points to look up in the Air Bombardment
 * Table (S1 PDF 107–108; the CRT itself is not transcribed here).
 */
export function artilleryBombPointsAgainstShips(rawArtilleryPoints: number, isEmplacedGun: boolean): number {
  if (!Number.isFinite(rawArtilleryPoints) || rawArtilleryPoints < 0) {
    throw new RangeError(`raw artillery points must be a non-negative number, got ${rawArtilleryPoints}`);
  }
  return isEmplacedGun ? rawArtilleryPoints : rawArtilleryPoints / 2;
}

/* ------------------------------------------------------------- *
 * 30.4 — Italian 10th Light Flotilla Chariot raids                *
 * ------------------------------------------------------------- */

/** [30.41] from July 1941 the Axis may attempt a raid on Alexandria. Kept as an opaque label (no turn->date mapping in the repo; see header). */
export const CHARIOT_RAID_EARLIEST_LABEL = 'July 1941';

/** [30.42] the raid is planned 2 weeks (6 Operations Stages) in advance. */
export const CHARIOT_PLAN_OPSTAGES = 6;

/** [30.42] the raid occurs on the 7th Operations Stage after the planning stage. */
export const CHARIOT_RAID_OFFSET_OPSTAGES = 7;

/** [30.43] occurrence segment: Air Mission Completion Segment of the Land Support Air Phase (after ships set out) of the Ship Assignment Phase. */
export const CHARIOT_RAID_SEGMENT_30_43 = Object.freeze({
  phase: 'ship-assignment',
  subPhase: 'land-support-air',
  segment: 'air-mission-completion',
});

/** [30.45] only ONCE per game, and campaign game only. */
export const CHARIOT_RAIDS_MAX_PER_GAME = 1;

/** [30.45] whether a Chariot raid may still be attempted. */
export function chariotRaidAllowed(raidsSoFarThisGame: number, isCampaignGame: boolean): boolean {
  if (!Number.isInteger(raidsSoFarThisGame) || raidsSoFarThisGame < 0) {
    throw new RangeError(`raids so far must be a non-negative integer, got ${raidsSoFarThisGame}`);
  }
  return isCampaignGame && raidsSoFarThisGame < CHARIOT_RAIDS_MAX_PER_GAME;
}

/**
 * [30.46] CHARIOT TABLE (S1 PDF 177, top-left), verbatim: die 1 -> roll
 * three dice; 2,3 -> two dice; 4,5 -> one die; 6 -> no effect. Value =
 * number of dice the Axis rolls; their total is the Damage Points.
 */
export const CHARIOT_TABLE_30_46: Readonly<Record<1 | 2 | 3 | 4 | 5 | 6, number>> = Object.freeze({ 1: 3, 2: 2, 3: 2, 4: 1, 5: 1, 6: 0 });

export function assertChariotDie(die: number): void {
  if (!Number.isInteger(die) || die < 1 || die > 6) {
    throw new RangeError(`die roll must be an integer 1..6, got ${die}`);
  }
}

/** [30.46] dice count for a Chariot Table roll. */
export function chariotDiceCount(die: number): number {
  assertChariotDie(die);
  return CHARIOT_TABLE_30_46[die as 1 | 2 | 3 | 4 | 5 | 6];
}

/** [30.42] whether the raid planned at `plannedAt` occurs at `at` (7th Operations Stage after the planning stage). */
export function chariotRaidDueAt(plannedAt: CampaignPosition, at: CampaignPosition): boolean {
  return opStageIndex(at) - opStageIndex(plannedAt) === CHARIOT_RAID_OFFSET_OPSTAGES;
}

/**
 * [30.46] distribute the rolled Damage Points among the ships in the hex at
 * the Axis player's choice. `allocation` maps ship name -> damage points; the
 * total may not exceed `totalDamagePoints`. Returns the damaged ships.
 */
export function distributeChariotDamage(
  shipsInHex: readonly ShipCounter[],
  allocation: Readonly<Record<string, number>>,
  totalDamagePoints: number,
): ShipCounter[] {
  if (!Number.isInteger(totalDamagePoints) || totalDamagePoints < 0) {
    throw new RangeError(`total damage points must be a non-negative integer, got ${totalDamagePoints}`);
  }
  const byName = new Map(shipsInHex.map((s) => [s.name, s]));
  let sum = 0;
  for (const [name, points] of Object.entries(allocation)) {
    if (!Number.isInteger(points) || points < 0) {
      throw new RangeError(`allocation for ${name} must be a non-negative integer, got ${points}`);
    }
    if (!byName.has(name)) {
      throw new RangeError(`no ship named ${name} in the raid hex`);
    }
    sum += points;
  }
  if (sum > totalDamagePoints) {
    throw new RangeError(`allocation ${sum} exceeds rolled damage ${totalDamagePoints}`);
  }
  return shipsInHex.map((s) => {
    const points = allocation[s.name] ?? 0;
    return points > 0 ? applyShipDamage(s, points) : s;
  });
}

/* ------------------------------------------------------------- *
 * 30.5 + [55.3] — naval transport of troops, port capacity        *
 * ------------------------------------------------------------- */

/** [30.52]/[30.55] personnel transfers happen in the Truck Convoy Movement Phase; the phase id constant TRUCK_CONVOY_MOVEMENT_PHASE_ID is shared from ./reinforcements.js (value per src/scenario/sequence.ts). */

/** [30.58] a port below 2/3 (67%, rounded UP) of capacity may not receive or send personnel. */
export const PERSONNEL_TRANSFER_MIN_CAPACITY_FRACTION = 0.67;

/** [30.57] printed example: Benghazi bringing in troops -> supply transport capacity reduced 25% that Operations Stage. */
export const BENGHAZI_TROOP_TRANSFER_SUPPLY_MULTIPLIER_30_57 = 0.75;

/** [55.3] PORT CAPACITY AND EFFICIENCY LEVEL CHART (S1 PDF 110, left chart), verbatim. spOut/efficiencyLevel null = printed "na". */
export interface PortCapacityRow {
  readonly port: string;
  /** Stacking Points that may be shipped IN in one Operations Stage. */
  readonly spIn: number;
  /** Stacking Points that may be shipped OUT in one Operations Stage (null = "na"). */
  readonly spOut: number | null;
  /** Efficiency Level (null = "na"). */
  readonly efficiencyLevel: number | null;
  /** Maximum Tonnage shipped in and/or out in one Operations Stage. */
  readonly maxTonnage: number;
  readonly footnote?: '*' | '†';
}

export const PORT_CAPACITY_CHART_55_3: readonly PortCapacityRow[] = Object.freeze([
  { port: 'Tripoli', spIn: 10, spOut: 10, efficiencyLevel: 15, maxTonnage: 15000 },
  { port: 'Bizerta', spIn: 10, spOut: 10, efficiencyLevel: 15, maxTonnage: 3333, footnote: '*' },
  { port: 'Alexandria', spIn: 10, spOut: 5, efficiencyLevel: 10, maxTonnage: 15000 },
  { port: 'Tobruk', spIn: 5, spOut: 1, efficiencyLevel: 3, maxTonnage: 1700, footnote: '†' },
  { port: 'Benghazi', spIn: 3, spOut: 2, efficiencyLevel: 5, maxTonnage: 2500 },
  { port: 'Mersa Matruh', spIn: 1, spOut: 1, efficiencyLevel: 2, maxTonnage: 250 },
  { port: 'Bardia', spIn: 1, spOut: 0, efficiencyLevel: 1, maxTonnage: 400 },
  { port: 'Sollum', spIn: 1, spOut: 0, efficiencyLevel: 1, maxTonnage: 250 },
  { port: 'Derna', spIn: 1, spOut: null, efficiencyLevel: 1, maxTonnage: 300 },
  { port: 'All others', spIn: 1, spOut: null, efficiencyLevel: null, maxTonnage: 100 },
]);

/** [55.3] chart notes: "*" Bizerta may not be used by the Axis before Game-Turn 35 (then roll for activation); "†" Tobruk begins below its listed efficiency due to the San Giorgio; any one 0-SP unit may be shipped in; reinforcements are never affected by capacity/efficiency; SP handled and tonnage handled do not affect each other. */
export const PORT_CAPACITY_CHART_55_3_NOTES = Object.freeze({
  bizertaAxisActivationGameTurn: 35,
  tobrukSanGiorgioBlocking: true,
  anyOneZeroSpUnitMayBeShippedIn: true,
  reinforcementsNeverAffected: true,
});

/** Look up a port row in chart [55.3]; "All others" is the default row. */
export function portCapacityRow(portName: string): PortCapacityRow {
  const row = PORT_CAPACITY_CHART_55_3.find((r) => r.port.toLowerCase() === portName.toLowerCase());
  if (!row) return PORT_CAPACITY_CHART_55_3[PORT_CAPACITY_CHART_55_3.length - 1] as PortCapacityRow; // "All others"
  return row;
}

/**
 * [55.3] header note: a loss of one efficiency level decreases the port's
 * capacity by a fraction equal to one over the listed efficiency level.
 * Returns the remaining capacity fraction (0 for a totally incapacitated
 * port; "na" efficiency rows have no efficiency track and stay at 1).
 */
export function portCapacityFraction(portName: string, efficiencyLevelsLost: number): number {
  const row = portCapacityRow(portName);
  if (row.efficiencyLevel === null) return 1;
  if (!Number.isInteger(efficiencyLevelsLost) || efficiencyLevelsLost < 0) {
    throw new RangeError(`efficiency levels lost must be a non-negative integer, got ${efficiencyLevelsLost}`);
  }
  return Math.max(0, 1 - efficiencyLevelsLost / row.efficiencyLevel);
}

/** [30.54] Port Personnel Capacity = SP the port can take in/send out in one Operations Stage ([55.3] In/Out columns). */
export function portPersonnelCapacity(portName: string, direction: 'in' | 'out'): number {
  const row = portCapacityRow(portName);
  const value = direction === 'in' ? row.spIn : row.spOut;
  if (value === null) {
    throw new RangeError(`port ${portName} has printed "na" for SP out ([55.3])`);
  }
  return value;
}

export interface PersonnelTransferRequest {
  readonly fromPort: string;
  readonly toPort: string;
  /** Stacking Points of personnel to transfer. */
  readonly personnelSp: number;
  /** Current phase id; must be the Truck Convoy Movement Phase ([30.52]). */
  readonly phaseId: string;
  /** Transfers already made at either port this Operations Stage; must be 0 ([30.52] one per port per OpStage, either direction). */
  readonly transfersThisOpStageAtPort: number;
  /** [30.56] "Control" = last Player to occupy the hex; both ports must be Commonwealth-controlled. */
  readonly fromPortControlledByCommonwealth: boolean;
  readonly toPortControlledByCommonwealth: boolean;
  /** [30.51]/[30.56] ports incapacitated by Enemy Air Bombardment (39.3) cannot receive/ship personnel. */
  readonly fromIncapacitatedByAirBombardment: boolean;
  readonly toIncapacitatedByAirBombardment: boolean;
  /** [30.58] remaining capacity fractions of both ports (portCapacityFraction). */
  readonly fromCapacityFraction: number;
  readonly toCapacityFraction: number;
}

export type PersonnelTransferValidation =
  | { ok: true; limitSp: number }
  | { ok: false; reason: string };

/**
 * [30.51]–[30.58] validate a Commonwealth naval personnel transfer.
 * The embark/debark limit is the SMALLER of the two ports' Personnel
 * Capacity ([30.54]: min of SP out of the sending port and SP in of the
 * receiving port per [55.3]).
 */
export function validatePersonnelTransfer(request: PersonnelTransferRequest): PersonnelTransferValidation {
  if (request.phaseId !== TRUCK_CONVOY_MOVEMENT_PHASE_ID) {
    return { ok: false, reason: `personnel transfers occur only in the Truck Convoy Movement Phase ([30.52]), got phase "${request.phaseId}"` };
  }
  if (!Number.isInteger(request.personnelSp) || request.personnelSp <= 0) {
    return { ok: false, reason: `personnel SP must be a positive integer, got ${request.personnelSp}` };
  }
  if (!Number.isInteger(request.transfersThisOpStageAtPort) || request.transfersThisOpStageAtPort < 0) {
    return { ok: false, reason: `transfers this OpStage must be a non-negative integer, got ${request.transfersThisOpStageAtPort}` };
  }
  if (request.transfersThisOpStageAtPort >= 1) {
    return { ok: false, reason: 'only ONE personnel transfer per Operations Stage per port, either direction ([30.52])' };
  }
  if (!request.fromPortControlledByCommonwealth || !request.toPortControlledByCommonwealth) {
    return { ok: false, reason: 'transfers only between Friendly-controlled ports ([30.56])' };
  }
  if (request.fromIncapacitatedByAirBombardment || request.toIncapacitatedByAirBombardment) {
    return { ok: false, reason: 'a port incapacitated by Enemy Air Bombardment (39.3) may not receive or ship personnel ([30.51]/[30.56])' };
  }
  for (const [label, fraction] of [['from', request.fromCapacityFraction], ['to', request.toCapacityFraction]] as const) {
    if (!Number.isFinite(fraction) || fraction < 0 || fraction > 1) {
      return { ok: false, reason: `${label} capacity fraction must be within 0..1, got ${fraction}` };
    }
    if (fraction < PERSONNEL_TRANSFER_MIN_CAPACITY_FRACTION) {
      return { ok: false, reason: `${label} port is below 2/3 (67% rounded up) capacity and may not receive or send personnel ([30.58])` };
    }
  }
  const limitSp = Math.min(portPersonnelCapacity(request.fromPort, 'out'), portPersonnelCapacity(request.toPort, 'in'));
  if (request.personnelSp > limitSp) {
    return { ok: false, reason: `personnel SP ${request.personnelSp} exceeds the smaller port capacity ${limitSp} ([30.54])` };
  }
  return { ok: true, limitSp };
}

/* ------------------------------------------------------------- *
 * 30.6 — Commonwealth Fleet Reinforcement Schedule (S1 PDF 142)*
 * ------------------------------------------------------------- */

export interface FleetReinforcementShip {
  readonly name: string;
  readonly type: ShipType;
  /** [30.6] footnote "*"/"†": may deploy at Valetta (Malta) instead of Alexandria. */
  readonly valettaEligible: boolean;
}

export interface FleetReinforcementEntry {
  /** Printed entry label, e.g. "Deploy", "3/8", "1/33". */
  readonly entry: string;
  readonly turn: number;
  readonly operationStage: OperationsStage;
  readonly ships: readonly FleetReinforcementShip[];
}

/**
 * [30.6] chart (S1 PDF 142 left half), verbatim:
 * "Deploy:" = beginning of the first Operations Stage of the first Game-Turn:
 * (BB) Valiant; (CL*) Arethusa; (CL AA*) Dido, Euryalus; (DD†) Airedale,
 * Bedouin, Jervis, Lance, Ledbury, Mohawk, Nubian.
 * "3/8:" = third Operations Stage of the eighth Game-Turn: (BB) Barham;
 * (CA) York; (CL) Ajax; (DD) Marne, Partridge.
 * "1/33:" = first Operations Stage of the thirty-third Game-Turn:
 * (BB) Queen Elizabeth; (CA) Fiji; (CL AA) Naiad.
 */
export const FLEET_REINFORCEMENT_SCHEDULE_30_6: readonly FleetReinforcementEntry[] = Object.freeze([
  {
    entry: 'Deploy',
    turn: 1,
    operationStage: 1 as OperationsStage,
    ships: Object.freeze([
      { name: 'Valiant', type: 'BB' as const, valettaEligible: false },
      { name: 'Arethusa', type: 'CL' as const, valettaEligible: true },
      { name: 'Dido', type: 'CL-AA' as const, valettaEligible: true },
      { name: 'Euryalus', type: 'CL-AA' as const, valettaEligible: true },
      { name: 'Airedale', type: 'DD' as const, valettaEligible: true },
      { name: 'Bedouin', type: 'DD' as const, valettaEligible: true },
      { name: 'Jervis', type: 'DD' as const, valettaEligible: true },
      { name: 'Lance', type: 'DD' as const, valettaEligible: true },
      { name: 'Ledbury', type: 'DD' as const, valettaEligible: true },
      { name: 'Mohawk', type: 'DD' as const, valettaEligible: true },
      { name: 'Nubian', type: 'DD' as const, valettaEligible: true },
    ]),
  },
  {
    entry: '3/8',
    turn: 8,
    operationStage: 3 as OperationsStage,
    ships: Object.freeze([
      { name: 'Barham', type: 'BB' as const, valettaEligible: false },
      { name: 'York', type: 'CA' as const, valettaEligible: false },
      { name: 'Ajax', type: 'CL' as const, valettaEligible: false },
      { name: 'Marne', type: 'DD' as const, valettaEligible: false },
      { name: 'Partridge', type: 'DD' as const, valettaEligible: false },
    ]),
  },
  {
    entry: '1/33',
    turn: 33,
    operationStage: 1 as OperationsStage,
    ships: Object.freeze([
      { name: 'Queen Elizabeth', type: 'BB' as const, valettaEligible: false },
      { name: 'Fiji', type: 'CA' as const, valettaEligible: false },
      { name: 'Naiad', type: 'CL-AA' as const, valettaEligible: false },
    ]),
  },
]);

/** [30.6] footnotes: any ONE of the three starred light cruisers may deploy at Valetta; any TWO of the seven starred destroyers. */
export const VALETTA_DEPLOYMENT_LIMITS_30_6 = Object.freeze({ starredLightCruisers: 1, starredDestroyers: 2 });

/** [30.6] all fleet ships deploy at the Alexandria port hex except the Valetta-eligible few. */
export const FLEET_DEFAULT_PORT_HEXES = ALEXANDRIA_HEXES;

/** [30.6] the reinforcement entry deploying exactly at the given position, or null. */
export function fleetReinforcementEntryAt(turn: number, operationStage: OperationsStage): FleetReinforcementEntry | null {
  return FLEET_REINFORCEMENT_SCHEDULE_30_6.find((e) => e.turn === turn && e.operationStage === operationStage) ?? null;
}

/** [30.6] all ships scheduled to have deployed by the given position (inclusive). */
export function fleetShipsDeployedBy(position: CampaignPosition): readonly FleetReinforcementShip[] {
  const idx = opStageIndex(position);
  return FLEET_REINFORCEMENT_SCHEDULE_30_6.filter((e) => opStageIndex({ turn: e.turn, operationStage: e.operationStage }) <= idx).flatMap((e) => e.ships);
}

/* ------------------------------------------------------------- *
 * Case 60.45 / SI-004 — initial Commonwealth fleet              *
 * ------------------------------------------------------------- */

/** Case 60.45 (S1 PDF 79): initial Commonwealth fleet = 1 BB + 3 CL + 7 DD. SI-004: conflicting S2/S4 deployment lists ignored. */
export const INITIAL_FLEET_COUNTS_60_45 = Object.freeze({ battleships: 1, lightCruisers: 3, destroyers: 7 });
