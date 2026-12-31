import assert from 'node:assert/strict';
import test from 'node:test';

import type { CampaignPosition } from '../../src/index.js';
import {
  AJAX_DAMAGE_EXAMPLE_30_34,
  ALEXANDRIA_HEXES,
  BENGHAZI_TROOP_TRANSFER_SUPPLY_MULTIPLIER_30_57,
  CHARIOT_RAID_EARLIEST_LABEL,
  CHARIOT_RAID_OFFSET_OPSTAGES,
  CHARIOT_RAID_SEGMENT_30_43,
  CHARIOT_RAIDS_MAX_PER_GAME,
  CHARIOT_TABLE_30_46,
  FLEET_DEFAULT_PORT_HEXES,
  FLEET_REINFORCEMENT_SCHEDULE_30_6,
  INITIAL_FLEET_COUNTS_60_45,
  MAP_B_HEXROW_LIMIT_EASTWEST,
  MAX_CONSECUTIVE_SEA_OPSTAGES,
  MANDATORY_PORT_OPSTAGES_AFTER_EXCEEDING,
  MEDITERRANEAN_FLEET_RULE_IDS,
  MEDITERRANEAN_FLEET_SOURCES,
  PERSONNEL_TRANSFER_MIN_CAPACITY_FRACTION,
  PORT_CAPACITY_CHART_55_3,
  PORT_CAPACITY_CHART_55_3_NOTES,
  PORT_OPSTAGES_PER_SEA_OPSTAGE,
  QUEEN_ELIZABETH_GOLDEN_30_12,
  REPAIR_CONSECUTIVE_ALEXANDRIA_OPSTAGES,
  SAN_GIORGIO_30_17,
  SHIP_DAMAGE_SOURCES_30_31,
  SHIP_MOVEMENT_RANGE_SEA_HEXES,
  SHIPS_HAVE_NO_STACKING_POINTS,
  TRUCK_CONVOY_MOVEMENT_PHASE_ID,
  UNASSIGNED_PLANE_MAY_NOT_ATTACK_SHIP,
  VALETTA_DEPLOYMENT_LIMITS_30_6,
  VALIANT_AJAX_DERNA_EXAMPLE_30_23,
  advanceRepairStreak,
  advanceSeaStreak,
  applyRepair,
  applyShipDamage,
  artilleryBombPointsAgainstShips,
  assertChariotDie,
  bombardmentStrength,
  canBarrageThisOpStage,
  canBombardTarget,
  chariotDiceCount,
  chariotRaidAllowed,
  chariotRaidDueAt,
  distributeChariotDamage,
  fleetReinforcementEntryAt,
  fleetShipsDeployedBy,
  gunLevelRepairedAt,
  gunRatingFraction,
  isWestOfMapBHexRow29,
  makeShip,
  mandatoryPortOpStages,
  mayLeavePort,
  opStageIndex,
  portCapacityFraction,
  portCapacityRow,
  portOpStagesOwedForSeaOpStages,
  portPersonnelCapacity,
  shipMayBePlacedInHex,
  shipMayBombardAdjacentHexes,
  validatePersonnelTransfer,
  withinFleetMovementRange,
} from '../../src/index.js';

const pos = (turn: number, operationStage: number): CampaignPosition => ({
  turn,
  operationStage: operationStage as CampaignPosition['operationStage'],
});

/* ------------------------------------------------------------ *
 * Rule IDs and source attribution                              *
 * ------------------------------------------------------------ */

test('rule IDs are pinned to S1 section 30 / 55.3 / 60.45 cases', () => {
  assert.equal(MEDITERRANEAN_FLEET_RULE_IDS.fleetGeneral, 'cna.30.0');
  assert.equal(MEDITERRANEAN_FLEET_RULE_IDS.movementRangeAndPlacement, 'cna.30.15');
  assert.equal(MEDITERRANEAN_FLEET_RULE_IDS.bombardmentByMovingFromPort, 'cna.30.23');
  assert.equal(MEDITERRANEAN_FLEET_RULE_IDS.chariotTable, 'cna.30.46');
  assert.equal(MEDITERRANEAN_FLEET_RULE_IDS.twoThirdsCapacityPersonnelBan, 'cna.30.58');
  assert.equal(MEDITERRANEAN_FLEET_RULE_IDS.fleetReinforcementSchedule, 'cna.30.6');
  assert.equal(MEDITERRANEAN_FLEET_RULE_IDS.portCapacityChart, 'cna.55.3');
  assert.equal(MEDITERRANEAN_FLEET_RULE_IDS.initialFleetCase60_45, 'cna.60.45');
});

test('sources cite S1 with PDF pages 41, 42, 79, 107, 108, 110, 142, 177', () => {
  const pages = MEDITERRANEAN_FLEET_SOURCES.map((s) => s.pdfPage).sort((a, b) => a - b);
  assert.deepEqual(pages, [41, 42, 79, 107, 108, 110, 142, 177]);
  for (const s of MEDITERRANEAN_FLEET_SOURCES) {
    assert.equal(s.sourceId, 'S1');
    assert.ok(s.reference.length > 0);
  }
});

/* ------------------------------------------------------------ *
 * 30.11–30.14 ship counters                                    *
 * ------------------------------------------------------------ */

test('30.12 golden: Queen Elizabeth is a BB with Gun 6 / AA 12 (S1 PDF 41)', () => {
  const qe = makeShip(QUEEN_ELIZABETH_GOLDEN_30_12.name, QUEEN_ELIZABETH_GOLDEN_30_12.type, QUEEN_ELIZABETH_GOLDEN_30_12.gunRating, QUEEN_ELIZABETH_GOLDEN_30_12.aaRating);
  assert.equal(qe.gunRating, 6);
  assert.equal(qe.aaRating, 12);
  assert.equal(qe.sunk, false);
  assert.equal(qe.hexId, null);
});

test('30.14 ships have no Stacking Points', () => {
  assert.equal(SHIPS_HAVE_NO_STACKING_POINTS, true);
});

test('makeShip rejects invalid ratings with RangeError', () => {
  assert.throws(() => makeShip('X', 'DD', 0, 0), RangeError);
  assert.throws(() => makeShip('X', 'DD', -1, 0), RangeError);
  assert.throws(() => makeShip('X', 'DD', 2.5, 0), RangeError);
  assert.throws(() => makeShip('X', 'DD', 4, -1), RangeError);
});

/* ------------------------------------------------------------ *
 * 30.12/30.34/30.36 damage, 50% rule, sinking                  *
 * ------------------------------------------------------------ */

test('30.31 the only ship damage sources are air, coastal guns, chariot', () => {
  assert.deepEqual([...SHIP_DAMAGE_SOURCES_30_31], ['air-bombardment-39.3', 'coastal-guns-30.35', 'chariot-raid-30.4']);
});

test('30.34 golden: Ajax (Gun 4, AA 4) takes 2 Damage Points -> Gun 2, AA halved proportionally', () => {
  const ajax = makeShip(AJAX_DAMAGE_EXAMPLE_30_34.name, 'CL', AJAX_DAMAGE_EXAMPLE_30_34.gunBefore, AJAX_DAMAGE_EXAMPLE_30_34.aaBefore);
  const damaged = applyShipDamage(ajax, AJAX_DAMAGE_EXAMPLE_30_34.damagePoints);
  assert.equal(damaged.gunRating, AJAX_DAMAGE_EXAMPLE_30_34.gunAfter);
  assert.equal(damaged.aaRating, 2); // proportional: faceAa * gun / faceGun = 4 * 2 / 4
  assert.equal(damaged.sunk, false);
  // input not mutated
  assert.equal(ajax.gunRating, 4);
});

test('30.36 eliminating the entire Gun Rating sinks the ship (unrecoverable)', () => {
  const ajax = makeShip('Ajax', 'CL', 4, 4);
  const sunk = applyShipDamage(applyShipDamage(ajax, 2), 2);
  assert.equal(sunk.gunRating, 0);
  assert.equal(sunk.aaRating, 0);
  assert.equal(sunk.sunk, true);
  assert.equal(mayLeavePort(sunk), false);
  assert.throws(() => applyRepair(sunk), RangeError);
});

test('applyShipDamage rejects invalid damage points', () => {
  const ajax = makeShip('Ajax', 'CL', 4, 4);
  assert.throws(() => applyShipDamage(ajax, -1), RangeError);
  assert.throws(() => applyShipDamage(ajax, 1.5), RangeError);
});

test('30.36 boundary: below 50% Gun Rating may not leave Port; exactly 50% may', () => {
  const ship = makeShip('Test', 'CA', 4, 8);
  assert.equal(gunRatingFraction(ship), 1);
  assert.equal(mayLeavePort(ship), true);
  const at50 = applyShipDamage(ship, 2); // gun 2 of 4 = exactly 50%
  assert.equal(gunRatingFraction(at50), 0.5);
  assert.equal(mayLeavePort(at50), true);
  const below50 = applyShipDamage(ship, 3); // gun 1 of 4 = 25%
  assert.equal(mayLeavePort(below50), false);
});

/* ------------------------------------------------------------ *
 * 30.37 repair in Alexandria                                  *
 * ------------------------------------------------------------ */

test('30.37 six consecutive Alexandria OpStages repair one Gun level; moving restarts', () => {
  assert.equal(REPAIR_CONSECUTIVE_ALEXANDRIA_OPSTAGES, 6);
  let streak = 0;
  for (let i = 0; i < 5; i++) streak = advanceRepairStreak(streak, false);
  assert.equal(streak, 5);
  assert.equal(gunLevelRepairedAt(streak), false);
  streak = advanceRepairStreak(streak, false);
  assert.equal(streak, 6);
  assert.equal(gunLevelRepairedAt(streak), true);
  assert.equal(advanceRepairStreak(streak, true), 0); // moved before 6... moving resets
  assert.throws(() => advanceRepairStreak(-1, false), RangeError);
  assert.throws(() => advanceRepairStreak(1.5, false), RangeError);
});

test('30.37 applyRepair restores one Gun level and AA proportionally, capped at face', () => {
  const ship = makeShip('Test', 'BB', 6, 12);
  const damaged = applyShipDamage(ship, 2); // gun 4, aa 8
  const repaired = applyRepair(damaged);
  assert.equal(repaired.gunRating, 5);
  assert.equal(repaired.aaRating, 10);
  const fullyRepaired = applyRepair(applyRepair(repaired));
  assert.equal(fullyRepaired.gunRating, 6); // capped at face
  assert.equal(fullyRepaired.aaRating, 12);
});

/* ------------------------------------------------------------ *
 * 30.15 movement range and hexrow xx29 placement limit        *
 * ------------------------------------------------------------ */

test('30.15 range: 100 sea hexes from Alexandria allowed, 101 not', () => {
  assert.equal(SHIP_MOVEMENT_RANGE_SEA_HEXES, 100);
  assert.equal(withinFleetMovementRange(0), true);
  assert.equal(withinFleetMovementRange(100), true);
  assert.equal(withinFleetMovementRange(101), false);
  assert.throws(() => withinFleetMovementRange(-1), RangeError);
  assert.throws(() => withinFleetMovementRange(NaN), RangeError);
});

test('30.15 hexrow xx29 on Map B: eastWest digits increase eastward, so west of xx29 = eastWest < 29', () => {
  assert.equal(MAP_B_HEXROW_LIMIT_EASTWEST, 29);
  // Map B hexes with eastWest < 29 are west of hexrow xx29 (forbidden)
  assert.equal(isWestOfMapBHexRow29('B5925'), true); // Derna, eastWest 25
  assert.equal(isWestOfMapBHexRow29('B2801'), true); // eastWest 01
  // the xx29 line itself and points east of it are allowed
  assert.equal(isWestOfMapBHexRow29('B2929'), false);
  assert.equal(isWestOfMapBHexRow29('B6031'), false);
  // other map sections are unaffected
  assert.equal(isWestOfMapBHexRow29('C4807'), false); // Tobruk
  assert.equal(isWestOfMapBHexRow29('E3613'), false); // Alexandria
  // placement check is the negation
  assert.equal(shipMayBePlacedInHex('B6031'), true);
  assert.equal(shipMayBePlacedInHex('B5925'), false);
  assert.equal(shipMayBePlacedInHex('B2929'), true);
  assert.equal(shipMayBePlacedInHex('E3613'), true);
  // invalid hex IDs throw via parseHexId
  assert.throws(() => isWestOfMapBHexRow29('XYZ'), Error);
  assert.throws(() => shipMayBePlacedInHex('B99'), Error);
});

/* ------------------------------------------------------------ *
 * 30.16 port cycle: 2 port OpStages per sea OpStage, 3-sea cap  *
 * ------------------------------------------------------------ */

test('30.16 port OpStages owed at 2:1 and sea-streak rules', () => {
  assert.equal(PORT_OPSTAGES_PER_SEA_OPSTAGE, 2);
  assert.equal(portOpStagesOwedForSeaOpStages(0), 0);
  assert.equal(portOpStagesOwedForSeaOpStages(1), 2);
  assert.equal(portOpStagesOwedForSeaOpStages(3), 6);
  assert.throws(() => portOpStagesOwedForSeaOpStages(-1), RangeError);

  assert.equal(MAX_CONSECUTIVE_SEA_OPSTAGES, 3);
  assert.equal(advanceSeaStreak(0, true), 1);
  assert.equal(advanceSeaStreak(2, true), 3);
  assert.equal(advanceSeaStreak(3, false), 0); // port stage resets the streak
  assert.throws(() => advanceSeaStreak(-1, true), RangeError);

  assert.equal(mandatoryPortOpStages(3), 0); // at the cap: no penalty yet
  assert.equal(mandatoryPortOpStages(4), MANDATORY_PORT_OPSTAGES_AFTER_EXCEEDING);
  assert.equal(MANDATORY_PORT_OPSTAGES_AFTER_EXCEEDING, 6);
});

/* ------------------------------------------------------------ *
 * 30.17 San Giorgio                                            *
 * ------------------------------------------------------------ */

test('30.17 San Giorgio is fixed in Tobruk harbor C4807 and fires as artillery', () => {
  assert.equal(SAN_GIORGIO_30_17.hexId, 'C4807');
  assert.equal(SAN_GIORGIO_30_17.mayMove, false);
  assert.equal(SAN_GIORGIO_30_17.firesAsArtillery, true);
  assert.equal(SAN_GIORGIO_30_17.mayFireIntoAdjacentHexesIncludingSeaHexsides, true);
});

/* ------------------------------------------------------------ *
 * 30.21–30.24 bombardment                                     *
 * ------------------------------------------------------------ */

test('30.21 only BB/CA (4-pointers) may bombard hexes adjacent to their own coastal hex', () => {
  assert.equal(shipMayBombardAdjacentHexes('BB'), true);
  assert.equal(shipMayBombardAdjacentHexes('CA'), true);
  assert.equal(shipMayBombardAdjacentHexes('CL'), false);
  assert.equal(shipMayBombardAdjacentHexes('CL-AA'), false);
  assert.equal(shipMayBombardAdjacentHexes('DD'), false);
});

test('30.23 golden example: Valiant + Ajax bombard the Derna hex in the Fleet Assignment Segment', () => {
  assert.deepEqual([...VALIANT_AJAX_DERNA_EXAMPLE_30_23.ships], ['Valiant', 'Ajax']);
  assert.equal(VALIANT_AJAX_DERNA_EXAMPLE_30_23.targetHexId, 'B5925'); // Derna
  assert.equal(VALIANT_AJAX_DERNA_EXAMPLE_30_23.segment, 'fleet-assignment');
});

test('30.21/30.22 any ship bombards its own coastal hex at full Gun Rating; BB/CA adjacent at half', () => {
  const valiant = makeShip('Valiant', 'BB', 8, 8);
  const ajax = makeShip('Ajax', 'CL', 4, 4);
  const derna = 'B5925';
  const adjacent = true;
  // own hex: full strength for any type
  assert.equal(canBombardTarget(valiant, 'E3613', 'E3613', false), true);
  assert.equal(bombardmentStrength(valiant, 'E3613', 'E3613', false), 8);
  assert.equal(bombardmentStrength(ajax, 'E3613', 'E3613', false), 4);
  // adjacent hex: BB/CA only, halved (no rounding invented)
  assert.equal(canBombardTarget(valiant, 'E3613', derna, adjacent), true);
  assert.equal(bombardmentStrength(valiant, 'E3613', derna, adjacent), 4);
  assert.equal(canBombardTarget(ajax, 'E3613', derna, adjacent), false);
  assert.equal(bombardmentStrength(ajax, 'E3613', derna, adjacent), 0);
  // non-adjacent other hex: nobody
  assert.equal(canBombardTarget(valiant, 'E3613', derna, false), false);
  // sunk ship bombards nothing
  const sunkValiant = applyShipDamage(valiant, 8);
  assert.equal(canBombardTarget(sunkValiant, 'E3613', 'E3613', false), false);
  assert.equal(bombardmentStrength(sunkValiant, 'E3613', 'E3613', false), 0);
});

test('30.24 each ship may barrage only once per Operations Stage', () => {
  const ajax = makeShip('Ajax', 'CL', 4, 4);
  assert.equal(canBarrageThisOpStage(ajax, new Set()), true);
  assert.equal(canBarrageThisOpStage(ajax, new Set(['Ajax'])), false);
  const sunk = applyShipDamage(ajax, 4);
  assert.equal(canBarrageThisOpStage(sunk, new Set()), false);
});

test('30.33 unassigned planes may not attack ships', () => {
  assert.equal(UNASSIGNED_PLANE_MAY_NOT_ATTACK_SHIP, true);
});

test('30.35 artillery vs ships: halved unless emplaced (0 CPA); no rounding', () => {
  assert.equal(artilleryBombPointsAgainstShips(6, false), 3);
  assert.equal(artilleryBombPointsAgainstShips(6, true), 6);
  assert.equal(artilleryBombPointsAgainstShips(5, false), 2.5);
  assert.throws(() => artilleryBombPointsAgainstShips(-1, false), RangeError);
});

/* ------------------------------------------------------------ *
 * 30.4 Chariot raids                                           *
 * ------------------------------------------------------------ */

test('30.41/30.42/30.43 raid timing constants and occurrence segment', () => {
  assert.equal(CHARIOT_RAID_EARLIEST_LABEL, 'July 1941');
  assert.equal(CHARIOT_RAID_OFFSET_OPSTAGES, 7);
  assert.deepEqual(CHARIOT_RAID_SEGMENT_30_43, { phase: 'ship-assignment', subPhase: 'land-support-air', segment: 'air-mission-completion' });
});

test('30.46 Chariot Table is verbatim from S1 PDF 177: 1->3, 2->2, 3->2, 4->1, 5->1, 6->0 dice', () => {
  assert.deepEqual({ ...CHARIOT_TABLE_30_46 }, { 1: 3, 2: 2, 3: 2, 4: 1, 5: 1, 6: 0 });
  for (let die = 1; die <= 6; die++) assert.equal(chariotDiceCount(die), CHARIOT_TABLE_30_46[die as 1 | 2 | 3 | 4 | 5 | 6]);
  assert.throws(() => assertChariotDie(0), RangeError);
  assert.throws(() => assertChariotDie(7), RangeError);
  assert.throws(() => chariotDiceCount(0), RangeError);
  assert.throws(() => chariotDiceCount(6.5), RangeError);
});

test('30.42 raid occurs on the 7th OpStage after planning (linear OpStage index)', () => {
  assert.equal(opStageIndex(pos(1, 1)), 0);
  assert.equal(opStageIndex(pos(1, 3)), 2);
  assert.equal(opStageIndex(pos(2, 1)), 3);
  assert.equal(opStageIndex(pos(8, 3)), 23);
  const planned = pos(1, 1);
  assert.equal(chariotRaidDueAt(planned, pos(3, 2)), true); // index 7 = 0 + 7
  assert.equal(chariotRaidDueAt(planned, pos(3, 1)), false); // index 6
  assert.equal(chariotRaidDueAt(planned, pos(3, 3)), false); // index 8
});

test('30.45 raid allowed once per game and campaign games only', () => {
  assert.equal(CHARIOT_RAIDS_MAX_PER_GAME, 1);
  assert.equal(chariotRaidAllowed(0, true), true);
  assert.equal(chariotRaidAllowed(1, true), false);
  assert.equal(chariotRaidAllowed(0, false), false);
  assert.throws(() => chariotRaidAllowed(-1, true), RangeError);
});

test('30.46 damage is distributed among ships in the hex at the Axis choice, total capped', () => {
  const a = makeShip('A', 'DD', 4, 4);
  const b = makeShip('B', 'DD', 4, 4);
  const result = distributeChariotDamage([a, b], { A: 3 }, 5);
  assert.equal(result[0]?.gunRating, 1);
  assert.equal(result[1]?.gunRating, 4); // untouched
  assert.throws(() => distributeChariotDamage([a, b], { A: 4, B: 2 }, 5), RangeError); // 6 > 5
  assert.throws(() => distributeChariotDamage([a, b], { C: 1 }, 5), RangeError); // no ship C
  assert.throws(() => distributeChariotDamage([a, b], { A: -1 }, 5), RangeError);
  assert.throws(() => distributeChariotDamage([a, b], {}, -1), RangeError);
});

/* ------------------------------------------------------------ *
 * 30.5 + [55.3] port capacity chart and personnel transfers    *
 * ------------------------------------------------------------ */

test('55.3 Port Capacity Chart has the 10 printed rows with footnotes (S1 PDF 110)', () => {
  assert.equal(PORT_CAPACITY_CHART_55_3.length, 10);
  assert.deepEqual(PORT_CAPACITY_CHART_55_3[0], { port: 'Tripoli', spIn: 10, spOut: 10, efficiencyLevel: 15, maxTonnage: 15000 });
  const bizerta = portCapacityRow('Bizerta');
  assert.equal(bizerta.footnote, '*');
  assert.equal(bizerta.maxTonnage, 3333);
  const tobruk = portCapacityRow('Tobruk');
  assert.equal(tobruk.footnote, '†');
  assert.deepEqual([tobruk.spIn, tobruk.spOut, tobruk.efficiencyLevel, tobruk.maxTonnage], [5, 1, 3, 1700]);
  assert.equal(portCapacityRow('Derna').spOut, null); // printed "na"
  // "All others" default row, case-insensitive lookup
  const other = portCapacityRow('some-unlisted-port');
  assert.equal(other.port, 'All others');
  assert.equal(other.maxTonnage, 100);
  assert.equal(portCapacityRow('tripoli').port, 'Tripoli');
  assert.equal(PORT_CAPACITY_CHART_55_3_NOTES.bizertaAxisActivationGameTurn, 35);
  assert.equal(PORT_CAPACITY_CHART_55_3_NOTES.tobrukSanGiorgioBlocking, true);
});

test('55.3 one efficiency level lost = capacity reduced by 1/listed-level', () => {
  assert.equal(portCapacityFraction('Tripoli', 0), 1);
  assert.equal(portCapacityFraction('Tripoli', 3), 0.8); // 1 - 3/15
  assert.equal(portCapacityFraction('Tripoli', 15), 0); // totally incapacitated
  assert.equal(portCapacityFraction('Tripoli', 16), 0); // clamped
  assert.equal(portCapacityFraction('Derna', 0), 1); // Derna has a printed efficiency level of 1
  assert.equal(portCapacityFraction('Derna', 1), 0);
  assert.equal(portCapacityFraction('some-unlisted-port', 5), 1); // "All others"/"na" efficiency rows have no efficiency track
  assert.throws(() => portCapacityFraction('Tripoli', -1), RangeError);
  assert.throws(() => portCapacityFraction('Tripoli', 1.5), RangeError);
});

test('30.54 port personnel capacity reads the In/Out columns; "na" out throws', () => {
  assert.equal(portPersonnelCapacity('Alexandria', 'in'), 10);
  assert.equal(portPersonnelCapacity('Alexandria', 'out'), 5);
  assert.equal(portPersonnelCapacity('Benghazi', 'in'), 3);
  assert.equal(portPersonnelCapacity('Benghazi', 'out'), 2);
  assert.equal(portPersonnelCapacity('Derna', 'in'), 1);
  assert.throws(() => portPersonnelCapacity('Derna', 'out'), RangeError); // printed "na"
});

const baseTransfer = {
  fromPort: 'Alexandria',
  toPort: 'Benghazi',
  personnelSp: 3,
  phaseId: TRUCK_CONVOY_MOVEMENT_PHASE_ID,
  transfersThisOpStageAtPort: 0,
  fromPortControlledByCommonwealth: true,
  toPortControlledByCommonwealth: true,
  fromIncapacitatedByAirBombardment: false,
  toIncapacitatedByAirBombardment: false,
  fromCapacityFraction: 1,
  toCapacityFraction: 1,
};

test('30.52/30.54/30.56/30.58 valid transfer: limit = smaller of the two ports capacities', () => {
  assert.equal(TRUCK_CONVOY_MOVEMENT_PHASE_ID, 'truck-convoy-movement');
  const result = validatePersonnelTransfer(baseTransfer);
  assert.deepEqual(result, { ok: true, limitSp: 3 }); // min(Alexandria out 5, Benghazi in 3)
});

test('30.52 transfers only in the Truck Convoy Movement Phase, once per OpStage per port', () => {
  assert.equal(validatePersonnelTransfer({ ...baseTransfer, phaseId: 'combat' }).ok, false);
  assert.equal(validatePersonnelTransfer({ ...baseTransfer, transfersThisOpStageAtPort: 1 }).ok, false);
  assert.equal(validatePersonnelTransfer({ ...baseTransfer, transfersThisOpStageAtPort: -1 }).ok, false);
  assert.equal(validatePersonnelTransfer({ ...baseTransfer, personnelSp: 0 }).ok, false);
});

test('30.56 transfers only between Commonwealth-controlled, non-incapacitated ports', () => {
  assert.equal(validatePersonnelTransfer({ ...baseTransfer, fromPortControlledByCommonwealth: false }).ok, false);
  assert.equal(validatePersonnelTransfer({ ...baseTransfer, toPortControlledByCommonwealth: false }).ok, false);
  assert.equal(validatePersonnelTransfer({ ...baseTransfer, fromIncapacitatedByAirBombardment: true }).ok, false);
  assert.equal(validatePersonnelTransfer({ ...baseTransfer, toIncapacitatedByAirBombardment: true }).ok, false);
});

test('30.58 boundary: below 2/3 (67% rounded up) capacity blocks; exactly 0.67 allowed', () => {
  assert.equal(PERSONNEL_TRANSFER_MIN_CAPACITY_FRACTION, 0.67);
  const blocked = validatePersonnelTransfer({ ...baseTransfer, fromCapacityFraction: 0.66 });
  assert.equal(blocked.ok, false);
  assert.match((blocked as { reason: string }).reason, /2\/3/);
  assert.equal(validatePersonnelTransfer({ ...baseTransfer, toCapacityFraction: 0.66 }).ok, false);
  const allowed = validatePersonnelTransfer({ ...baseTransfer, fromCapacityFraction: 0.67, toCapacityFraction: 0.67 });
  assert.deepEqual(allowed, { ok: true, limitSp: 3 });
  assert.equal(validatePersonnelTransfer({ ...baseTransfer, fromCapacityFraction: 1.5 }).ok, false);
});

test('30.54 personnel SP may not exceed the smaller port capacity', () => {
  const over = validatePersonnelTransfer({ ...baseTransfer, personnelSp: 4 });
  assert.equal(over.ok, false);
  assert.match((over as { reason: string }).reason, /exceeds/);
  // Derna has printed "na" SP out: using it as the sending port throws
  assert.throws(() => validatePersonnelTransfer({ ...baseTransfer, fromPort: 'Derna' }), RangeError);
});

test('30.57 golden: Benghazi troop transfer cuts supply capacity to 75% that OpStage', () => {
  assert.equal(BENGHAZI_TROOP_TRANSFER_SUPPLY_MULTIPLIER_30_57, 0.75);
});

/* ------------------------------------------------------------ *
 * 30.6 Fleet Reinforcement Schedule + 60.45 initial fleet       *
 * ------------------------------------------------------------ */

test('30.6 reinforcement schedule: Deploy 11 ships, 3/8 five, 1/33 three (S1 PDF 142)', () => {
  assert.equal(FLEET_REINFORCEMENT_SCHEDULE_30_6.length, 3);
  const [deploy, second, third] = FLEET_REINFORCEMENT_SCHEDULE_30_6 as [typeof FLEET_REINFORCEMENT_SCHEDULE_30_6[number], typeof FLEET_REINFORCEMENT_SCHEDULE_30_6[number], typeof FLEET_REINFORCEMENT_SCHEDULE_30_6[number]];
  assert.equal(deploy.entry, 'Deploy');
  assert.deepEqual([deploy.turn, deploy.operationStage], [1, 1]);
  assert.equal(deploy.ships.length, 11); // 1 BB + 3 CL + 7 DD
  assert.equal(deploy.ships.filter((s) => s.type === 'BB').length, 1);
  assert.equal(deploy.ships.filter((s) => s.type === 'CL' || s.type === 'CL-AA').length, 3);
  assert.equal(deploy.ships.filter((s) => s.type === 'DD').length, 7);
  assert.equal(deploy.ships.filter((s) => s.valettaEligible && (s.type === 'CL' || s.type === 'CL-AA')).length, 3);
  assert.equal(deploy.ships.filter((s) => s.valettaEligible && s.type === 'DD').length, 7);
  assert.deepEqual([second.entry, second.turn, second.operationStage], ['3/8', 8, 3]);
  assert.equal(second.ships.length, 5);
  assert.deepEqual([third.entry, third.turn, third.operationStage], ['1/33', 33, 1]);
  assert.equal(third.ships.length, 3);
  assert.deepEqual(VALETTA_DEPLOYMENT_LIMITS_30_6, { starredLightCruisers: 1, starredDestroyers: 2 });
  assert.deepEqual([...FLEET_DEFAULT_PORT_HEXES], [...ALEXANDRIA_HEXES]);
});

test('30.6 entry lookup and cumulative deployments', () => {
  assert.equal(fleetReinforcementEntryAt(1, 1)?.entry, 'Deploy');
  assert.equal(fleetReinforcementEntryAt(8, 3)?.entry, '3/8');
  assert.equal(fleetReinforcementEntryAt(33, 1)?.entry, '1/33');
  assert.equal(fleetReinforcementEntryAt(2, 1), null);
  assert.equal(fleetReinforcementEntryAt(8, 2), null);
  assert.equal(fleetShipsDeployedBy(pos(1, 1)).length, 11);
  assert.equal(fleetShipsDeployedBy(pos(8, 2)).length, 11);
  assert.equal(fleetShipsDeployedBy(pos(8, 3)).length, 16);
  assert.equal(fleetShipsDeployedBy(pos(33, 1)).length, 19);
});

test('60.45 / SI-004 initial Commonwealth fleet is 1 BB + 3 CL + 7 DD (S1 PDF 79)', () => {
  assert.deepEqual(INITIAL_FLEET_COUNTS_60_45, { battleships: 1, lightCruisers: 3, destroyers: 7 });
});
