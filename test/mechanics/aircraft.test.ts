import assert from 'node:assert/strict';
import test from 'node:test';

import {
  AIRCRAFT_RULE_IDS,
  AIRCRAFT_SOURCES,
  AIRPLANE_REINFORCEMENT_ARRIVAL_PHASE,
  AIRPLANE_REINFORCEMENT_GAME_TURN_WEEKS,
  AXIS_SGSU_PLANES_DIVISOR,
  BOMBERS_MAY_NEVER_INITIATE_AIR_TO_AIR,
  CW_SGSU_PLANES_DIVISOR,
  CW_SGSU_PLUS,
  CW_SQUADRON_WITHDRAWAL_FACILITIES,
  CW_SQUADRON_WITHDRAWAL_TIMING,
  DIVE_BOMBER_MAY_BOMB_AND_STRAFE_SAME_TARGET,
  DIVE_BOMBER_TWO_MISSIONS_AT_ONCE,
  ELIMINATION_ADJUSTS_SHEET_TOTAL_COUNTER_STAYS,
  FB_ON_BOMBING_MAY_DEFEND,
  JANUARY_1941_CW_REINFORCEMENT_EXAMPLE_34_84,
  JU52_TRANSPORT_CAPACITY_EXAMPLE_34_52,
  LOST_SGSU_REPLACEMENT_BAN_GAME_TURNS,
  MARSEILLE_ARRIVES_AUTOMATICALLY,
  PARENTHESIZED_TACAIR_MAY_NOT_INITIATE_AIR_TO_AIR,
  PILOT_ARRIVAL_DICE_PER_ROLL,
  PILOT_RATING_MAX,
  PILOT_RATING_MIN,
  RANGE_EXAMPLE_34_11,
  SGSU_ARRIVAL_PHASE,
  TRANSFER_MISSION_RANGE_MULTIPLIER,
  TRANSPORTS_MAY_CARRY_MOTORCYCLE_UNITS,
  TRANSPORTS_NEVER_CARRY_MOTORIZED_UNITS,
  TRANSPORTS_NEVER_CARRY_VEHICLES,
  TRANSPORTS_NEVER_INITIATE_AIR_TO_AIR,
  USAF_SGSU_CPA,
  USAF_SGSU_EARLIEST_TURN_LABEL,
  ZERO_RATED_PILOTS_UNLIMITED,
  aircraftCountersForTargetHex,
  airplaneReinforcementsToOffMapFacilityAllowed,
  axisMayCreateExtraSgsuCounters,
  axisMaxSgsuInPlay,
  bomberMayInitiateAirToAir,
  canFlyMissionToHex,
  commonwealthMaxSgsuInPlay,
  commonwealthReinforcementFacilityAllowed,
  fighterBomberMayDefend,
  fighterBomberMayInitiateAirToAir,
  fighterBomberRoleThisMission,
  fuelPointsConsumedPerMission,
  flyingBoatMayUseFacility,
  maxMaltaShareOfMonthAirplaneReinforcements,
  missionLegWithinRange,
  pilotArrivalDicePerMonth,
  pilotArrivalsForDiceSum,
  reconFighterMayBomb,
  reconFighterMayInitiateAirToAir,
  reinforcementSplitMatchesTotals,
  requireAircraftCharacteristics,
  returnLegWithinRange,
  selectRangeLoad,
  sgsuExceedsLimitAfterWithdrawal,
  splitAirplaneReinforcementsEvenly,
  tacAirMayInitiateAirToAir,
  transferMissionWithinRange,
  transportLoadWithinCapacity,
  transportMayInitiateAirToAir,
} from '../../src/index.js';
import { MissingCanonicalDataError } from '../../src/index.js';

test('rule IDs and sources are pinned to S1 PDF pages 51–52', () => {
  assert.equal(AIRCRAFT_RULE_IDS.general, 'cna.34.0');
  assert.equal(AIRCRAFT_RULE_IDS.range, 'cna.34.11');
  assert.equal(AIRCRAFT_RULE_IDS.transportCapacityRule, 'cna.34.52');
  assert.equal(AIRCRAFT_RULE_IDS.sgsuArrivalsAndLimits, 'cna.34.82');
  assert.equal(AIRCRAFT_RULE_IDS.airplaneReinforcements, 'cna.34.84');
  assert.deepEqual(
    AIRCRAFT_SOURCES.map((s) => `${s.sourceId}/${s.pdfPage}`),
    ['S1/51', 'S1/52'],
  );
});

test('34.11 golden example: Me109E C3101 → C3133 (32 hexes, range 41) out and back', () => {
  const ex = RANGE_EXAMPLE_34_11;
  assert.equal(ex.plane, 'Me109E');
  assert.equal(ex.baseHex, 'C3101');
  assert.equal(ex.missionHex, 'C3133');
  assert.equal(ex.distanceOutHexes, 32);
  assert.equal(ex.rangeHexes, 41);
  assert.ok(canFlyMissionToHex(ex.distanceOutHexes, ex.distanceBackHexes, ex.rangeHexes));
  assert.ok(missionLegWithinRange(32, 41));
  assert.ok(returnLegWithinRange(32, 41));
  // the alternative airfield A0915 is rejected (too far AND must return to base of origin)
  assert.equal(ex.alternativeAirfieldRejected, true);
});

test('34.11 no hex saving: flying only 10 hexes out leaves return range 41, not 72', () => {
  const noSave = RANGE_EXAMPLE_34_11.noHexSaving;
  assert.equal(noSave.flownOutHexes, 10);
  assert.equal(noSave.returnRangeHexes, 41);
  assert.equal(noSave.prohibitedReturnRangeHexes, 72); // 41 + (41 − 10)
  assert.ok(returnLegWithinRange(41, 41));
  assert.ok(!returnLegWithinRange(72, 41));
});

test('34.11 boundary: exactly range is legal on each leg; one over is not', () => {
  assert.ok(canFlyMissionToHex(41, 41, 41));
  assert.ok(!canFlyMissionToHex(42, 41, 41)); // outbound over
  assert.ok(!canFlyMissionToHex(41, 42, 41)); // return over — legs are independent
  assert.ok(canFlyMissionToHex(0, 0, 41)); // same hex
});

test('34.11 transfer mission exception: twice the listed range', () => {
  assert.equal(TRANSFER_MISSION_RANGE_MULTIPLIER, 2);
  assert.ok(transferMissionWithinRange(82, 41)); // 2 × 41
  assert.ok(!transferMissionWithinRange(83, 41));
  assert.ok(transferMissionWithinRange(0, 41));
});

test('34.11 range helpers reject invalid input with RangeError', () => {
  assert.throws(() => canFlyMissionToHex(-1, 0, 41), RangeError);
  assert.throws(() => canFlyMissionToHex(0, 1.5, 41), RangeError);
  assert.throws(() => missionLegWithinRange(5, -1), RangeError);
  assert.throws(() => transferMissionWithinRange(5, 0.5), RangeError);
});

test('34.12 player chooses one of the listed range loads', () => {
  assert.equal(selectRangeLoad([41, 30], 0), 41);
  assert.equal(selectRangeLoad([41, 30], 1), 30);
  assert.throws(() => selectRangeLoad([], 0), RangeError);
  assert.throws(() => selectRangeLoad([41, 30], 2), RangeError);
  assert.throws(() => selectRangeLoad([41, -3], 1), RangeError);
});

test('34.13 parenthesized TacAir may not initiate air-to-air', () => {
  assert.equal(PARENTHESIZED_TACAIR_MAY_NOT_INITIATE_AIR_TO_AIR, true);
  assert.ok(!tacAirMayInitiateAirToAir(true)); // "(3)" cannot initiate
  assert.ok(tacAirMayInitiateAirToAir(false));
});

test('34.21 fighter-bomber flies as fighter OR bomber, not both; bombing FB may not initiate but may defend', () => {
  assert.equal(fighterBomberRoleThisMission('fighter'), 'fighter');
  assert.equal(fighterBomberRoleThisMission('bomber'), 'bomber');
  assert.throws(() => fighterBomberRoleThisMission('transport' as never), RangeError);
  assert.ok(fighterBomberMayInitiateAirToAir('fighter'));
  assert.ok(!fighterBomberMayInitiateAirToAir('bomber')); // may not break off to initiate
  assert.equal(FB_ON_BOMBING_MAY_DEFEND, true);
  assert.ok(fighterBomberMayDefend()); // but may defend normally
});

test('34.24 reconnaissance fighters may neither initiate air-to-air nor bomb', () => {
  assert.ok(!reconFighterMayInitiateAirToAir());
  assert.ok(!reconFighterMayBomb());
});

test('34.34 dive bombers may bomb AND strafe the same target, two missions at once', () => {
  assert.equal(DIVE_BOMBER_MAY_BOMB_AND_STRAFE_SAME_TARGET, true);
  assert.equal(DIVE_BOMBER_TWO_MISSIONS_AT_ONCE, true);
});

test('34.35 bombers never initiate air-to-air', () => {
  assert.equal(BOMBERS_MAY_NEVER_INITIATE_AIR_TO_AIR, true);
  assert.ok(!bomberMayInitiateAirToAir());
});

test('34.4 flying boats may not use airfields or air landing strips', () => {
  assert.ok(!flyingBoatMayUseFacility('airfield'));
  assert.ok(!flyingBoatMayUseFacility('air-landing-strip'));
  assert.ok(flyingBoatMayUseFacility('flying-boat-base'));
  assert.ok(flyingBoatMayUseFacility('flying-boat-alighting-area'));
  assert.throws(() => flyingBoatMayUseFacility('port' as never), RangeError);
});

test('34.52 golden example: Ju52 carries 2½ tons OR 20 fuel points OR 1 TOE SP; never vehicles', () => {
  const ex = JU52_TRANSPORT_CAPACITY_EXAMPLE_34_52;
  assert.equal(ex.plane, 'Ju52');
  assert.equal(ex.supplyTons, 2.5);
  assert.equal(ex.fuelPoints, 20);
  assert.equal(ex.infantryToeSp, 1);
  const capacity = { supplyTons: ex.supplyTons, fuelPoints: ex.fuelPoints, infantryToeSp: ex.infantryToeSp };
  assert.ok(transportLoadWithinCapacity({ supplyTons: 2.5 }, capacity));
  assert.ok(!transportLoadWithinCapacity({ supplyTons: 2.6 }, capacity));
  assert.ok(transportLoadWithinCapacity({ fuelPoints: 20 }, capacity));
  assert.ok(!transportLoadWithinCapacity({ fuelPoints: 21 }, capacity));
  assert.ok(transportLoadWithinCapacity({ infantryToeSp: 1 }, capacity));
  assert.ok(!transportLoadWithinCapacity({ infantryToeSp: 2 }, capacity));
  // alternatives are exclusive ("OR"), not additive
  assert.ok(!transportLoadWithinCapacity({ supplyTons: 1, fuelPoints: 5 }, capacity));
  assert.ok(!transportLoadWithinCapacity({}, capacity));
  assert.throws(() => transportLoadWithinCapacity({ supplyTons: -1 }, capacity), RangeError);
  assert.equal(TRANSPORTS_NEVER_CARRY_VEHICLES, true);
  assert.equal(TRANSPORTS_NEVER_CARRY_MOTORIZED_UNITS, true);
  assert.equal(TRANSPORTS_MAY_CARRY_MOTORCYCLE_UNITS, true);
});

test('34.53 transports never initiate air-to-air, no formation benefit, need heavy CAP', () => {
  assert.equal(TRANSPORTS_NEVER_INITIATE_AIR_TO_AIR, true);
  assert.ok(!transportMayInitiateAirToAir());
});

test('34.73 one lettered counter per plane class in the target hex (deduplicated)', () => {
  assert.deepEqual(aircraftCountersForTargetHex(['fighter', 'bomber', 'fighter', 'transport']), [
    'fighter',
    'bomber',
    'transport',
  ]);
  assert.deepEqual(aircraftCountersForTargetHex([]), []);
  assert.throws(() => aircraftCountersForTargetHex(['flying-boat']), RangeError);
  assert.equal(AIRCRAFT_RULE_IDS.oneCounterPerClassInTargetHex, 'cna.34.73');
});

test('34.71/34.74 counter representation rules', () => {
  assert.equal(AIRCRAFT_RULE_IDS.countersNotIndividualPlanes, 'cna.34.71');
  assert.equal(ELIMINATION_ADJUSTS_SHEET_TOTAL_COUNTER_STAYS, true);
});

test('34.81 Commonwealth reinforcement facilities exclude Ethiopia; Malta capped at 10% of the month', () => {
  assert.ok(commonwealthReinforcementFacilityAllowed('Malta'));
  assert.ok(commonwealthReinforcementFacilityAllowed('Cairo'));
  assert.ok(commonwealthReinforcementFacilityAllowed('Alexandria'));
  assert.ok(commonwealthReinforcementFacilityAllowed('off-map'));
  assert.ok(!commonwealthReinforcementFacilityAllowed('Ethiopia'));
  assert.ok(!commonwealthReinforcementFacilityAllowed('Tripoli box'));
  // 34.81(A) "no more than 10%" → floor(total × 10 / 100)
  assert.equal(maxMaltaShareOfMonthAirplaneReinforcements(59), 5);
  assert.equal(maxMaltaShareOfMonthAirplaneReinforcements(10), 1);
  assert.equal(maxMaltaShareOfMonthAirplaneReinforcements(9), 0);
  assert.equal(maxMaltaShareOfMonthAirplaneReinforcements(100), 10);
  assert.equal(maxMaltaShareOfMonthAirplaneReinforcements(0), 0);
  assert.throws(() => maxMaltaShareOfMonthAirplaneReinforcements(-1), RangeError);
  assert.throws(() => maxMaltaShareOfMonthAirplaneReinforcements(5.5), RangeError);
  // 34.81(B) off-map facility current squadron capacity cap
  assert.ok(airplaneReinforcementsToOffMapFacilityAllowed(3, 3));
  assert.ok(!airplaneReinforcementsToOffMapFacilityAllowed(4, 3));
  assert.throws(() => airplaneReinforcementsToOffMapFacilityAllowed(-1, 3), RangeError);
});

test('34.82 golden examples: CW 438 on-map planes → 39 SGSUs; Axis 286 → 29; boundaries', () => {
  assert.equal(CW_SGSU_PLANES_DIVISOR, 12);
  assert.equal(CW_SGSU_PLUS, 2);
  assert.equal(AXIS_SGSU_PLANES_DIVISOR, 10);
  assert.equal(commonwealthMaxSgsuInPlay(438), 39); // 438 ÷ 12 = 36½ → 37, + 2
  assert.equal(commonwealthMaxSgsuInPlay(432), 38); // exactly 36, + 2
  assert.equal(commonwealthMaxSgsuInPlay(437), 39); // ceil(36.41..) = 37, + 2
  assert.equal(commonwealthMaxSgsuInPlay(0), 2);
  assert.throws(() => commonwealthMaxSgsuInPlay(-1), RangeError);
  assert.equal(axisMaxSgsuInPlay(286), 29);
  assert.equal(axisMaxSgsuInPlay(280), 28);
  assert.equal(axisMaxSgsuInPlay(281), 29);
  assert.equal(axisMaxSgsuInPlay(0), 0);
  assert.throws(() => axisMaxSgsuInPlay(1.5), RangeError);
  assert.equal(LOST_SGSU_REPLACEMENT_BAN_GAME_TURNS, 1); // one complete Game-Turn
  assert.equal(SGSU_ARRIVAL_PHASE, 'Naval Convoy Arrival Phase of the Operations Stage');
});

test('34.82(A) USAF SGSU restriction kept as opaque printed turn label', () => {
  assert.equal(USAF_SGSU_CPA, 30);
  assert.equal(USAF_SGSU_EARLIEST_TURN_LABEL, 'August, 1942 (9/91 Game-Turn)');
});

test('34.82(D) Axis extra SGSU counters only at ≥30% of the nation’s airforce off-map (integer math, exact boundary)', () => {
  assert.ok(axisMayCreateExtraSgsuCounters(30, 100)); // exactly 30% qualifies
  assert.ok(!axisMayCreateExtraSgsuCounters(29, 100));
  assert.ok(axisMayCreateExtraSgsuCounters(3, 10));
  assert.ok(!axisMayCreateExtraSgsuCounters(0, 100));
  assert.ok(!axisMayCreateExtraSgsuCounters(5, 0)); // no planes at all
  assert.throws(() => axisMayCreateExtraSgsuCounters(101, 100), RangeError);
  assert.throws(() => axisMayCreateExtraSgsuCounters(-1, 100), RangeError);
});

test('34.83 pilot reinforcements: one 2-dice roll per Axis nation per month, unlimited zero-rated pilots, Marseille automatic', () => {
  assert.equal(PILOT_ARRIVAL_DICE_PER_ROLL, 2);
  assert.equal(pilotArrivalDicePerMonth('german'), 2);
  assert.equal(pilotArrivalDicePerMonth('italian'), 2); // separate rolls
  assert.throws(() => pilotArrivalDicePerMonth('commonwealth' as never), RangeError);
  assert.equal(ZERO_RATED_PILOTS_UNLIMITED, true);
  assert.equal(PILOT_RATING_MIN, 1);
  assert.equal(PILOT_RATING_MAX, 6);
  assert.equal(MARSEILLE_ARRIVES_AUTOMATICALLY, 'Hauptmann Hans-Joachim Marseille');
  // tables 34.88/34.89 are untranscribed charts → loud MissingCanonicalDataError, never invented
  assert.throws(() => pilotArrivalsForDiceSum(7, '34.89'), MissingCanonicalDataError);
  assert.throws(() => pilotArrivalsForDiceSum(7, '34.88'), MissingCanonicalDataError);
  assert.throws(() => pilotArrivalsForDiceSum(1, '34.88'), RangeError);
  assert.throws(() => pilotArrivalsForDiceSum(13, '34.89'), RangeError);
});

test('34.84 golden example: January 1941 CW 59 planes split over four game-turns sums to the totals', () => {
  const ex = JANUARY_1941_CW_REINFORCEMENT_EXAMPLE_34_84;
  assert.equal(ex.totalPlanes, 59);
  assert.deepEqual(ex.totals, { Hurricane: 44, Blenheim: 12, Wellington: 2, Maryland: 1 });
  assert.ok(reinforcementSplitMatchesTotals(ex.totals, ex.gameTurns));
  // per-turn totals are the even split of 59 over 4 weeks: [15, 15, 15, 14]
  assert.deepEqual(
    ex.gameTurns.map((gt) => Object.values(gt).reduce((a, b) => a + b, 0)),
    [15, 15, 15, 14],
  );
  assert.deepEqual(splitAirplaneReinforcementsEvenly(59, AIRPLANE_REINFORCEMENT_GAME_TURN_WEEKS), [15, 15, 15, 14]);
  assert.equal(AIRPLANE_REINFORCEMENT_GAME_TURN_WEEKS, 4); // "divide by four, not twelve"
  assert.equal(AIRPLANE_REINFORCEMENT_ARRIVAL_PHASE, 'Naval Convoy Arrival Phase');
  // tampered splits fail
  const tampered = { ...ex.totals, Hurricane: 45 };
  assert.ok(!reinforcementSplitMatchesTotals(tampered, ex.gameTurns));
  const extraType = [{ ...ex.gameTurns[0], Boston: 1 }, ...ex.gameTurns.slice(1)];
  assert.ok(!reinforcementSplitMatchesTotals(ex.totals, extraType));
  assert.throws(() => reinforcementSplitMatchesTotals(ex.totals, [{ Hurricane: -1 }]), RangeError);
});

test('34.84 even-split helper boundaries and RangeError negatives', () => {
  assert.deepEqual(splitAirplaneReinforcementsEvenly(10, 4), [3, 3, 2, 2]);
  assert.deepEqual(splitAirplaneReinforcementsEvenly(0, 4), [0, 0, 0, 0]);
  assert.deepEqual(splitAirplaneReinforcementsEvenly(5, 1), [5]);
  assert.deepEqual(splitAirplaneReinforcementsEvenly(7, 3), [3, 2, 2]); // remainder to earliest weeks
  assert.throws(() => splitAirplaneReinforcementsEvenly(-1, 4), RangeError);
  assert.throws(() => splitAirplaneReinforcementsEvenly(5, 0), RangeError);
  assert.throws(() => splitAirplaneReinforcementsEvenly(5.5, 4), RangeError);
});

test('34.85 withdrawal removes planes+pilots at month start from Malta or section "E"; SGSU kept unless over the 34.82 limit', () => {
  assert.equal(CW_SQUADRON_WITHDRAWAL_TIMING, 'beginning of the indicated month');
  assert.deepEqual(CW_SQUADRON_WITHDRAWAL_FACILITIES, ['any air facility on Malta', 'game map section "E"']);
  // 438 on-map planes → limit 39: 39 SGSUs still fine, 40 must go
  assert.ok(!sgsuExceedsLimitAfterWithdrawal('commonwealth', 39, 438));
  assert.ok(sgsuExceedsLimitAfterWithdrawal('commonwealth', 40, 438));
  // Axis 286 → limit 29
  assert.ok(!sgsuExceedsLimitAfterWithdrawal('axis', 29, 286));
  assert.ok(sgsuExceedsLimitAfterWithdrawal('axis', 30, 286));
  assert.throws(() => sgsuExceedsLimitAfterWithdrawal('both' as never, 1, 10), RangeError);
  assert.throws(() => sgsuExceedsLimitAfterWithdrawal('axis', -1, 10), RangeError);
});

test('34.17 fuel consumption: all Fuel Points consumed per mission regardless of type or distance', () => {
  assert.equal(fuelPointsConsumedPerMission(3), 3);
  assert.equal(fuelPointsConsumedPerMission(3, 0), 3);
  assert.equal(fuelPointsConsumedPerMission(3, 32), 3); // distance does not reduce it
  assert.equal(fuelPointsConsumedPerMission(0, 10), 0);
  assert.throws(() => fuelPointsConsumedPerMission(-1), RangeError);
  assert.throws(() => fuelPointsConsumedPerMission(2.5), RangeError);
});

test('34.19/34.6 chart data is track/data-owned: requireAircraftCharacteristics fails loudly, never invents', () => {
  assert.throws(() => requireAircraftCharacteristics('Me109E'), MissingCanonicalDataError);
  try {
    requireAircraftCharacteristics('Ju52');
    assert.fail('must throw');
  } catch (err) {
    assert.ok(err instanceof MissingCanonicalDataError);
    assert.match((err as Error).message, /chart 34\.6/);
    assert.match((err as Error).message, /cna\.34\.19/);
  }
});
