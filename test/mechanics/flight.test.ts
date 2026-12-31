import assert from 'node:assert/strict';
import test from 'node:test';

import {
  AMMUNITION_NOT_REQUIRED_TO_FLY_37_17,
  CRASH_LAND_READY_AGAIN_OPSTAGES_LATER,
  CRASH_LAND_RECOVERY_OPSTAGES_LATER,
  CRASH_PILOT_RETURN_GAME_TURNS_LATER,
  EMERGENCY_FLIGHT_ESCAPE_ROLLS_37_33,
  EMERGENCY_FLIGHT_FOLLOWS_NORMAL_FLIGHT_RULES_OUT_OF_SEQUENCE_37_34,
  EMERGENCY_FLIGHT_IS_A_TRANSFER_MISSION_37_31,
  EMERGENCY_FLIGHT_MAX_RANGE_MULTIPLIER_37_34,
  FLIGHT_PATH_NOTED_FOR_CAP_INTERCEPTION,
  FLIGHT_RULE_IDS,
  FLIGHT_SEGMENT_NODE_IDS_37_13,
  FLIGHT_SOURCES,
  ITALIAN_SGSU_EMERGENCY_REFUEL_EXAMPLE_37_31,
  ITALIAN_SGSU_MISSION_LIMIT_EXAMPLE_37_24,
  MISSIONS_RECORDED_PER_SQUADRON_37_13,
  ONE_AIRCRAFT_COUNTER_PER_PLANE_CLASS_IN_TARGET_HEX_37_13,
  PLANES_MUST_BE_REFUELED_TO_FLY,
  PLANES_STUCK_ON_GROUND_WHEN_OPTION_MISSED_37_35,
  SCRAMBLE_IS_A_FORM_OF_FLIGHT_37_14,
  SGSU_CAPACITY_REDUCED_EXAMPLE_37_24,
  crashLandOutcome,
  effectiveFlightRangeHexes,
  emergencyFlightEscapeRoll,
  emergencyFlightOptionAvailable,
  flightAllowedInWeather,
  flightPathWithinRange,
  fueledAfterFlight,
  maxPlanesOnMissionFromSgsu,
  mayAttemptToLandElsewhere,
  onlyFueledPlanesMayMakeEmergencyFlight,
  planeMayFly,
  requireAirDistanceTable,
  sgsuEmergencyFlightRefuelTotal,
  sgsusThatMayRefitAndReadyPlanes,
  MissingCanonicalDataError,
} from '../../src/index.js';

test('flight rule IDs pin cna.37.x cases', () => {
  assert.equal(FLIGHT_RULE_IDS.general, 'cna.37.0');
  assert.equal(FLIGHT_RULE_IDS.range, 'cna.37.11');
  assert.equal(FLIGHT_RULE_IDS.movingAPlane, 'cna.37.12');
  assert.equal(FLIGHT_RULE_IDS.countersInTargetHex, 'cna.37.13');
  assert.equal(FLIGHT_RULE_IDS.scramble, 'cna.37.14');
  assert.equal(FLIGHT_RULE_IDS.fueledAndRefittedToFly, 'cna.37.15');
  assert.equal(FLIGHT_RULE_IDS.fuelExhaustedByAnyFlight, 'cna.37.16');
  assert.equal(FLIGHT_RULE_IDS.ammunitionOptional, 'cna.37.17');
  assert.equal(FLIGHT_RULE_IDS.neverExceedRange, 'cna.37.21');
  assert.equal(FLIGHT_RULE_IDS.stormHexes, 'cna.37.22');
  assert.equal(FLIGHT_RULE_IDS.returnToBaseOfOrigin, 'cna.37.23');
  assert.equal(FLIGHT_RULE_IDS.capabilityLimits, 'cna.37.24');
  assert.equal(FLIGHT_RULE_IDS.emergencyTrigger, 'cna.37.31');
  assert.equal(FLIGHT_RULE_IDS.emergencyFueledOnly, 'cna.37.32');
  assert.equal(FLIGHT_RULE_IDS.emergencyEscapeRoll, 'cna.37.33');
  assert.equal(FLIGHT_RULE_IDS.emergencyOutOfSequenceDoubleRange, 'cna.37.34');
  assert.equal(FLIGHT_RULE_IDS.emergencyImmediate, 'cna.37.35');
  assert.equal(FLIGHT_RULE_IDS.distanceCharts, 'cna.37.4');
});

test('flight sources cite S1 PDF pages 54 and 55', () => {
  assert.deepEqual(
    FLIGHT_SOURCES.map((s) => ({ sourceId: s.sourceId, pdfPage: s.pdfPage })),
    [
      { sourceId: 'S1', pdfPage: 54 },
      { sourceId: 'S1', pdfPage: 55 },
    ],
  );
});

test('37.13 flight segments match sequence.ts node ids', () => {
  assert.deepEqual(FLIGHT_SEGMENT_NODE_IDS_37_13, ['mission-deployment', 'malta-raid', 'convoy-bombing']);
  assert.equal(ONE_AIRCRAFT_COUNTER_PER_PLANE_CLASS_IN_TARGET_HEX_37_13, true);
  assert.equal(MISSIONS_RECORDED_PER_SQUADRON_37_13, true);
  assert.equal(SCRAMBLE_IS_A_FORM_OF_FLIGHT_37_14, true);
  assert.equal(FLIGHT_PATH_NOTED_FOR_CAP_INTERCEPTION, true);
  assert.equal(PLANES_MUST_BE_REFUELED_TO_FLY, true);
  assert.equal(AMMUNITION_NOT_REQUIRED_TO_FLY_37_17, true);
});

test('37.11/37.21/37.34 effective range: mission = range, transfer and emergency double it', () => {
  assert.equal(effectiveFlightRangeHexes(41, 'mission'), 41);
  assert.equal(effectiveFlightRangeHexes(41, 'transfer'), 82);
  assert.equal(effectiveFlightRangeHexes(41, 'emergency'), 82);
  assert.equal(effectiveFlightRangeHexes(0, 'mission'), 0);
  assert.equal(effectiveFlightRangeHexes(0, 'transfer'), 0);
  assert.throws(() => effectiveFlightRangeHexes(-1, 'mission'), RangeError);
  assert.throws(() => effectiveFlightRangeHexes(1.5, 'mission'), RangeError);
  assert.throws(() => effectiveFlightRangeHexes(41, 'bogus' as never), RangeError);
  assert.equal(EMERGENCY_FLIGHT_MAX_RANGE_MULTIPLIER_37_34, 2);
  assert.equal(EMERGENCY_FLIGHT_IS_A_TRANSFER_MISSION_37_31, true);
  assert.equal(EMERGENCY_FLIGHT_FOLLOWS_NORMAL_FLIGHT_RULES_OUT_OF_SEQUENCE_37_34, true);
});

test('37.0/37.12/37.21 path within range — boundary values', () => {
  // mission: path may not exceed range
  assert.equal(flightPathWithinRange(41, 41, 'mission'), true); // exact boundary
  assert.equal(flightPathWithinRange(42, 41, 'mission'), false); // one over
  assert.equal(flightPathWithinRange(0, 41, 'mission'), true);
  // transfer/emergency: double range for the one-way trip
  assert.equal(flightPathWithinRange(82, 41, 'transfer'), true); // exact doubled boundary
  assert.equal(flightPathWithinRange(83, 41, 'transfer'), false);
  assert.equal(flightPathWithinRange(82, 41, 'emergency'), true);
  assert.equal(flightPathWithinRange(83, 41, 'emergency'), false);
  assert.throws(() => flightPathWithinRange(-1, 41, 'mission'), RangeError);
  assert.throws(() => flightPathWithinRange(0, -1, 'mission'), RangeError);
});

test('37.15 planeMayFly: fueled required always; refit required except transfer/emergency', () => {
  assert.equal(planeMayFly(true, true, 'mission'), true);
  assert.equal(planeMayFly(true, false, 'mission'), false); // must be refitted after any other mission
  assert.equal(planeMayFly(false, true, 'mission'), false); // no plane may fly unless fueled
  assert.equal(planeMayFly(false, false, 'mission'), false);
  assert.equal(planeMayFly(true, false, 'transfer'), true); // transfer missions excepted from refit
  assert.equal(planeMayFly(false, false, 'transfer'), false); // ... but still need fuel
  assert.equal(planeMayFly(true, false, 'emergency'), true); // emergency flight is a transfer mission (37.31)
  assert.equal(planeMayFly(false, true, 'emergency'), false);
  assert.throws(() => planeMayFly(true, true, 'bogus' as never), RangeError);
});

test('37.16 fueledAfterFlight: flying ANY distance uses ALL fuel; zero hexes keeps it', () => {
  assert.equal(fueledAfterFlight(true, 0), true); // did not fly
  assert.equal(fueledAfterFlight(true, 1), false); // any distance > 0 exhausts all fuel
  assert.equal(fueledAfterFlight(true, 82), false);
  assert.equal(fueledAfterFlight(false, 5), false);
  assert.equal(fueledAfterFlight(false, 0), false);
  assert.throws(() => fueledAfterFlight(true, -1), RangeError);
  assert.throws(() => fueledAfterFlight(true, 2.5), RangeError);
});

test('37.22 no plane may fly into or out of a sandstorm or rainstorm hex', () => {
  assert.equal(flightAllowedInWeather('normal'), true);
  assert.equal(flightAllowedInWeather('hot'), true);
  assert.equal(flightAllowedInWeather('sandstorm'), false);
  assert.equal(flightAllowedInWeather('rainstorm'), false);
});

test('37.23 landing elsewhere only when the base of origin cannot hold returning planes', () => {
  assert.equal(mayAttemptToLandElsewhere(true), false);
  assert.equal(mayAttemptToLandElsewhere(false), true);
});

test('37.23 crash landing: 1-3 plane and pilot survive; 4-6 second roll 1-2 pilot survives; 3-6 neither', () => {
  assert.equal(CRASH_LAND_RECOVERY_OPSTAGES_LATER, 1);
  assert.equal(CRASH_LAND_READY_AGAIN_OPSTAGES_LATER, 2);
  assert.equal(CRASH_PILOT_RETURN_GAME_TURNS_LATER, 1);
  for (const roll of [1, 2, 3]) {
    assert.equal(crashLandOutcome(roll), 'plane-and-pilot-survive');
  }
  for (const first of [4, 5, 6]) {
    for (const second of [1, 2]) {
      assert.equal(crashLandOutcome(first, second), 'pilot-survives-plane-lost');
    }
    for (const second of [3, 4, 5, 6]) {
      assert.equal(crashLandOutcome(first, second), 'neither-survives');
    }
    assert.throws(() => crashLandOutcome(first), RangeError); // second roll required
  }
  assert.throws(() => crashLandOutcome(0), RangeError);
  assert.throws(() => crashLandOutcome(7), RangeError);
  assert.throws(() => crashLandOutcome(4, 0), RangeError);
  assert.throws(() => crashLandOutcome(4, 7), RangeError);
});

test('37.24 capability limit: min of facility capability level and SGSUs on the airfield (printed example)', () => {
  assert.equal(sgsusThatMayRefitAndReadyPlanes(2, 5), 2);
  assert.equal(sgsusThatMayRefitAndReadyPlanes(5, 2), 2);
  assert.equal(sgsusThatMayRefitAndReadyPlanes(4, 4), 4);
  assert.equal(sgsusThatMayRefitAndReadyPlanes(0, 5), 0);
  assert.deepEqual(SGSU_CAPACITY_REDUCED_EXAMPLE_37_24, {
    sgsusOnAirfield: 5,
    airFacilityCapabilityLevel: 2,
    sgsusThatMayRefitAndReadyPlanes: 2,
    forcedInactive: 3,
  });
  assert.throws(() => sgsusThatMayRefitAndReadyPlanes(-1, 5), RangeError);
  assert.throws(() => sgsusThatMayRefitAndReadyPlanes(2, -1), RangeError);
});

test('37.24 ready-capacity limit: Italian squadron sends at most NINE on a mission regardless of reserves (printed example)', () => {
  assert.equal(maxPlanesOnMissionFromSgsu(9, 12), 9);
  assert.equal(maxPlanesOnMissionFromSgsu(12, 9), 9);
  assert.equal(maxPlanesOnMissionFromSgsu(0, 12), 0);
  assert.throws(() => maxPlanesOnMissionFromSgsu(-1, 12), RangeError);
  assert.deepEqual(ITALIAN_SGSU_MISSION_LIMIT_EXAMPLE_37_24, {
    sgsuReadyCapacity: 9,
    sgsuReserveCapacity: 3,
    planesReadyIncludingReserves: 12,
    maxPlanesOnOneMission: 9,
  });
});

test('37.31 emergency flight uses readied plus reserve: Italian SGSU refuels 12 per stage (S1 PDF 55)', () => {
  assert.equal(sgsuEmergencyFlightRefuelTotal(9, 3), 12);
  assert.equal(sgsuEmergencyFlightRefuelTotal(0, 0), 0);
  assert.throws(() => sgsuEmergencyFlightRefuelTotal(-1, 3), RangeError);
  assert.throws(() => sgsuEmergencyFlightRefuelTotal(9, -1), RangeError);
  assert.deepEqual(ITALIAN_SGSU_EMERGENCY_REFUEL_EXAMPLE_37_31, {
    sgsuReadyCapacity: 9,
    sgsuReserveCapacity: 3,
    planesRefuelablePerOperationsStage: 12,
    planesRefuelablePerStrategicMaintenancePhase: 12,
  });
});

test('37.32 only fueled planes — including reserves — may make an emergency flight', () => {
  assert.equal(onlyFueledPlanesMayMakeEmergencyFlight(true), true);
  assert.equal(onlyFueledPlanesMayMakeEmergencyFlight(false), false);
});

test('37.33 emergency escape roll: fighter/fighter-bomber 1-3 escapes; bomber/recon/transport 1-2; else stuck', () => {
  assert.deepEqual(EMERGENCY_FLIGHT_ESCAPE_ROLLS_37_33, {
    fighterOrFighterBomberEscapesOn: [1, 2, 3],
    bomberReconOrTransportEscapesOn: [1, 2],
  });
  for (const roll of [1, 2, 3]) {
    assert.equal(emergencyFlightEscapeRoll('fighter', roll), true);
    assert.equal(emergencyFlightEscapeRoll('fighter-bomber', roll), true);
  }
  for (const roll of [4, 5, 6]) {
    assert.equal(emergencyFlightEscapeRoll('fighter', roll), false);
    assert.equal(emergencyFlightEscapeRoll('fighter-bomber', roll), false);
  }
  // bomber sub-families count as bombers per 34.0 grouping (recorded interpretation note)
  for (const type of ['bomber', 'night-bomber', 'dive-bomber', 'torpedo-bomber', 'reconnaissance', 'transport'] as const) {
    assert.equal(emergencyFlightEscapeRoll(type, 1), true);
    assert.equal(emergencyFlightEscapeRoll(type, 2), true);
    assert.equal(emergencyFlightEscapeRoll(type, 3), false);
    assert.equal(emergencyFlightEscapeRoll(type, 6), false);
  }
  // flying-boat is not named by 37.33 → rejected, never guessed
  assert.throws(() => emergencyFlightEscapeRoll('flying-boat', 1), RangeError);
  assert.throws(() => emergencyFlightEscapeRoll('fighter', 0), RangeError);
  assert.throws(() => emergencyFlightEscapeRoll('fighter', 7), RangeError);
  assert.throws(() => emergencyFlightEscapeRoll('bogus' as never, 1), RangeError);
});

test('37.35 option must be exercised immediately, before another enemy unit moves', () => {
  assert.equal(emergencyFlightOptionAvailable(true, true), true);
  assert.equal(emergencyFlightOptionAvailable(true, false), false); // missed → stuck
  assert.equal(emergencyFlightOptionAvailable(false, true), false); // no trigger
  assert.equal(emergencyFlightOptionAvailable(false, false), false);
  assert.equal(PLANES_STUCK_ON_GROUND_WHEN_OPTION_MISSED_37_35, true);
});

test('37.4 Air Distance Table is untranscribed charts → loud MissingCanonicalDataError, never invented', () => {
  assert.throws(() => requireAirDistanceTable(), (err: unknown) => {
    assert.ok(err instanceof MissingCanonicalDataError);
    assert.equal(err.dataId, 'air-distance-table');
    assert.equal(err.requiredBy, 'cna.37.4');
    return true;
  });
});
