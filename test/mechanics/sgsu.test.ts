import assert from 'node:assert/strict';
import test from 'node:test';

import {
  CAPTURED_PLANES_MAY_BE_DESTROYED_AT_OPPONENTS_OPTION,
  CAPTURED_PLANES_USABLE_BY_OPPONENT_GAME_TURNS_LATER,
  CW_AND_ITALIAN_SGSU_TYPE_INDISTINGUISHABLE,
  CW_SGSU_ERA_EARLY_LABEL,
  CW_SGSU_ERA_LATE_LABEL,
  FIGHTER_AND_FB_PILOTS_ASSIGNED_TO_SQUADRONS_NOT_PLANES,
  GERMAN_SGSU_TYPE_DISTINGUISHABLE,
  GERMAN_SGSU_TYPE_LETTERS_35_29,
  ONLY_SGSUS_MAY_REFUEL_OR_REFIT_AIRCRAFT,
  PILOTS_GIVEN_SPECIFIC_PLANES_WHEN_FLYING_MISSIONS,
  PLANE_TRANSFER_WHEN_FLYING_NEEDED_PHASE,
  PLANE_TRANSFER_WHEN_NO_FLYING_NEEDED_PHASE,
  REFIT_AT_NON_ASSIGNED_SGSU_DIROLL_MODIFIER,
  REFUEL_REFIT_LIMITED_BY_AIR_FACILITY_CAPACITY,
  RESERVE_PLANES_INCAPABLE_OF_PERFORMING_A_MISSION,
  RESERVE_PLANES_MAY_NOT_SCRAMBLE,
  RESERVE_PLANES_MAY_USE_EMERGENCY_FLIGHT_CASE_37_3,
  SGSU_CAPACITY_EXAMPLE_35_23,
  SGSU_CAPACITY_TABLE_35_23,
  SGSU_COMBAT_STRENGTH,
  SGSU_COUNTER_DOES_NOT_INCLUDE_THE_AIRPLANES,
  SGSU_FUEL_POINTS_PER_OPERATIONS_STAGE,
  SGSU_MAY_STACK_FREELY_WITH_OTHER_UNITS,
  SGSU_MOVEMENT_PHASE,
  SGSU_NO_STACKING_POINT_VALUE,
  SGSU_PLANE_HANDLING_LIMITED_BY_AIR_FACILITY_CAPACITY_LEVEL,
  SGSU_REENTRY_GAME_TURNS_LATER,
  SGSU_RULE_IDS,
  SGSU_SOURCES,
  SGSU_STORES_POINTS_PER_GAME_TURN,
  SGSU_VEHICLE_CLASS,
  SGSU_WATER_POINTS_PER_OPERATIONS_STAGE,
  SQUADRON_READY_CAPACITY_TRANSFER_THRESHOLD,
  SQUADRON_REASSIGNMENT_FORBIDDEN_BY_DEFAULT,
  TRUCK_UNITS_MAY_ATTACH_TO_SGSU_AS_FIRST_LINE_TRANSPORT,
  USAF_SGSU_BARRED_PRIOR_TO_AUG_1_1942,
  USAF_SGSU_NOT_USABLE_PRIOR_TO_LABEL,
  capturedPlanesUsableByOpponentAfter,
  planeClassAllowedInSquadron,
  planeMayChangeSquadronAssignment,
  planeTransferPhase,
  planesCapturedWhenSgsuEliminated,
  refitDirollModifier,
  refuelAllowedAtSgsu,
  reservePlaneMayFlyWhileReadyCapacityFlying,
  sgsuCapacityRow,
  sgsuEliminatedWhenAdjacentEnemyArrives,
  sgsuMayRepairPlanes,
  sgsuMayReturnToPlay,
  sgsuMaxTotalPlanes,
  sgsuMissingSupplies,
  sgsuNationalityCompositionAllowed,
  sgsuReserveAllowance,
  squadronAboveHalfReadyCapacity,
  squadronFallsBelowHalfReadyCapacity,
  transferMissionRequiredForReassignment,
  withinSgsuPlaneLimit,
} from '../../src/index.js';

test('sgsu rule ids and sources are pinned (S1 PDF 52-53)', () => {
  assert.equal(SGSU_RULE_IDS.general, 'cna.35.0');
  assert.equal(SGSU_RULE_IDS.characteristics, 'cna.35.1');
  assert.equal(SGSU_RULE_IDS.baseForSquadronPlanes, 'cna.35.11');
  assert.equal(SGSU_RULE_IDS.vehicleMovementAndElimination, 'cna.35.12');
  assert.equal(SGSU_RULE_IDS.arrivalAndReentry, 'cna.35.13');
  assert.equal(SGSU_RULE_IDS.supplyRequirements, 'cna.35.14');
  assert.equal(SGSU_RULE_IDS.firstLineTransportAttachment, 'cna.35.15');
  assert.equal(SGSU_RULE_IDS.construction, 'cna.35.16');
  assert.equal(SGSU_RULE_IDS.refuelRefit, 'cna.35.17');
  assert.equal(SGSU_RULE_IDS.usafEarliestUse, 'cna.35.18');
  assert.equal(SGSU_RULE_IDS.squadronComposition, 'cna.35.2');
  assert.equal(SGSU_RULE_IDS.oneClassPerSquadron, 'cna.35.21');
  assert.equal(SGSU_RULE_IDS.squadronReassignment, 'cna.35.22');
  assert.equal(SGSU_RULE_IDS.capacityTable, 'cna.35.23');
  assert.equal(SGSU_RULE_IDS.pilotAssignmentToSquadrons, 'cna.35.24');
  assert.equal(SGSU_RULE_IDS.transferPhases, 'cna.35.25');
  assert.equal(SGSU_RULE_IDS.reserves, 'cna.35.26');
  assert.equal(SGSU_RULE_IDS.capturedPlanes, 'cna.35.27');
  assert.equal(SGSU_RULE_IDS.italianGermanSeparation, 'cna.35.28');
  assert.equal(SGSU_RULE_IDS.typeLetters, 'cna.35.29');

  assert.deepEqual(SGSU_SOURCES, [
    { sourceId: 'S1', pdfPage: 52, reference: '35.0 general rule; 35.1 heading; 35.11 start' },
    { sourceId: 'S1', pdfPage: 53, reference: '35.11 cont.; 35.12–35.29 incl. 35.23 capacity table and printed example' },
  ]);
});

test('35.0/35.11 SGSU counter characteristics (S1 PDF 52)', () => {
  assert.equal(SGSU_VEHICLE_CLASS, 'medium truck');
  assert.equal(SGSU_COMBAT_STRENGTH, 0);
  assert.equal(SGSU_COUNTER_DOES_NOT_INCLUDE_THE_AIRPLANES, true);
});

test('35.12 movement and stacking constants (S1 PDF 53)', () => {
  assert.equal(SGSU_MOVEMENT_PHASE, 'Truck Convoy Phase');
  assert.equal(SGSU_NO_STACKING_POINT_VALUE, true);
  assert.equal(SGSU_MAY_STACK_FREELY_WITH_OTHER_UNITS, true);
  assert.equal(SGSU_PLANE_HANDLING_LIMITED_BY_AIR_FACILITY_CAPACITY_LEVEL, true);
});

test('35.12 elimination matrix (S1 PDF 53)', () => {
  // No enemy combat unit moves adjacent: never eliminated.
  assert.equal(sgsuEliminatedWhenAdjacentEnemyArrives({ enemyCombatUnitMovesAdjacent: false, friendlyCombatUnitStacked: false, canReact: false }), false);
  // Friendly combat unit stacked: protected even if it could not react.
  assert.equal(sgsuEliminatedWhenAdjacentEnemyArrives({ enemyCombatUnitMovesAdjacent: true, friendlyCombatUnitStacked: true, canReact: false }), false);
  // Adjacent enemy, no friendly stack, can react: survives.
  assert.equal(sgsuEliminatedWhenAdjacentEnemyArrives({ enemyCombatUnitMovesAdjacent: true, friendlyCombatUnitStacked: false, canReact: true }), false);
  // Adjacent enemy, no friendly stack, cannot react: eliminated.
  assert.equal(sgsuEliminatedWhenAdjacentEnemyArrives({ enemyCombatUnitMovesAdjacent: true, friendlyCombatUnitStacked: false, canReact: false }), true);
});

test('35.13 re-entry one Game-Turn later (S1 PDF 53)', () => {
  assert.equal(SGSU_REENTRY_GAME_TURNS_LATER, 1);
  assert.equal(sgsuMayReturnToPlay(0), false);
  assert.equal(sgsuMayReturnToPlay(1), true);
  assert.equal(sgsuMayReturnToPlay(5), true);
  assert.throws(() => sgsuMayReturnToPlay(-1), RangeError);
  assert.throws(() => sgsuMayReturnToPlay(1.5), RangeError);
});

test('35.14 supply requirements and repair ban (S1 PDF 53)', () => {
  assert.equal(SGSU_STORES_POINTS_PER_GAME_TURN, 1);
  assert.equal(SGSU_FUEL_POINTS_PER_OPERATIONS_STAGE, 1);
  assert.equal(SGSU_WATER_POINTS_PER_OPERATIONS_STAGE, 1);

  // Full requirements met.
  assert.deepEqual(sgsuMissingSupplies({ storesPoints: 1, fuelPoints: 1, waterPoints: 1 }), []);
  assert.equal(sgsuMayRepairPlanes({ storesPoints: 1, fuelPoints: 1, waterPoints: 1 }), true);
  // Surplus is fine.
  assert.equal(sgsuMayRepairPlanes({ storesPoints: 3, fuelPoints: 2, waterPoints: 5 }), true);
  // Boundary: zero stores.
  assert.deepEqual(sgsuMissingSupplies({ storesPoints: 0, fuelPoints: 1, waterPoints: 1 }), ['stores']);
  assert.equal(sgsuMayRepairPlanes({ storesPoints: 0, fuelPoints: 1, waterPoints: 1 }), false);
  // Boundary: zero fuel.
  assert.deepEqual(sgsuMissingSupplies({ storesPoints: 1, fuelPoints: 0, waterPoints: 1 }), ['fuel']);
  assert.equal(sgsuMayRepairPlanes({ storesPoints: 1, fuelPoints: 0, waterPoints: 1 }), false);
  // Boundary: zero water.
  assert.deepEqual(sgsuMissingSupplies({ storesPoints: 1, fuelPoints: 1, waterPoints: 0 }), ['water']);
  assert.equal(sgsuMayRepairPlanes({ storesPoints: 1, fuelPoints: 1, waterPoints: 0 }), false);
  // All missing.
  assert.deepEqual(sgsuMissingSupplies({ storesPoints: 0, fuelPoints: 0, waterPoints: 0 }), ['stores', 'fuel', 'water']);
  assert.equal(sgsuMayRepairPlanes({ storesPoints: 0, fuelPoints: 0, waterPoints: 0 }), false);
  assert.throws(() => sgsuMissingSupplies({ storesPoints: -1, fuelPoints: 1, waterPoints: 1 }), RangeError);
  assert.throws(() => sgsuMayRepairPlanes({ storesPoints: 1, fuelPoints: 0.5, waterPoints: 1 }), RangeError);
});

test('35.15/35.16 transport attachment and construction (S1 PDF 53)', () => {
  assert.equal(TRUCK_UNITS_MAY_ATTACH_TO_SGSU_AS_FIRST_LINE_TRANSPORT, true);
});

test('35.17 refuel at any SGSU; refit modifier only at non-assigned SGSU (S1 PDF 53)', () => {
  assert.equal(ONLY_SGSUS_MAY_REFUEL_OR_REFIT_AIRCRAFT, true);
  assert.equal(REFUEL_REFIT_LIMITED_BY_AIR_FACILITY_CAPACITY, true);
  assert.equal(REFIT_AT_NON_ASSIGNED_SGSU_DIROLL_MODIFIER, 1);

  assert.equal(refuelAllowedAtSgsu('sgsu-A', 'sgsu-A'), true);
  assert.equal(refuelAllowedAtSgsu('sgsu-A', 'sgsu-B'), true); // ANY SGSU
  assert.throws(() => refuelAllowedAtSgsu('sgsu-A', ''), RangeError);

  assert.equal(refitDirollModifier('sgsu-A', 'sgsu-A'), 0);
  assert.equal(refitDirollModifier('sgsu-A', 'sgsu-B'), 1);
  assert.throws(() => refitDirollModifier('', 'sgsu-B'), RangeError);
  assert.throws(() => refitDirollModifier('sgsu-A', ''), RangeError);
});

test('35.18 USAF SGSU barred prior to Aug. 1, 1942 (S1 PDF 53)', () => {
  assert.equal(USAF_SGSU_BARRED_PRIOR_TO_AUG_1_1942, true);
  assert.equal(USAF_SGSU_NOT_USABLE_PRIOR_TO_LABEL, 'Aug. 1, 1942');
});

test('35.21 one class per squadron; recon anywhere; FB into fighter or bomber (S1 PDF 53)', () => {
  // Same class allowed.
  assert.equal(planeClassAllowedInSquadron('fighter', 'fighter'), true);
  assert.equal(planeClassAllowedInSquadron('bomber', 'bomber'), true);
  assert.equal(planeClassAllowedInSquadron('transport', 'transport'), true);
  // Reconnaissance anywhere.
  assert.equal(planeClassAllowedInSquadron('reconnaissance', 'fighter'), true);
  assert.equal(planeClassAllowedInSquadron('reconnaissance', 'bomber'), true);
  assert.equal(planeClassAllowedInSquadron('reconnaissance', 'transport'), true);
  // Fighter-bomber into fighter or bomber squadron, not transport.
  assert.equal(planeClassAllowedInSquadron('fighter-bomber', 'fighter'), true);
  assert.equal(planeClassAllowedInSquadron('fighter-bomber', 'bomber'), true);
  assert.equal(planeClassAllowedInSquadron('fighter-bomber', 'transport'), false);
  // Other mismatches rejected.
  assert.equal(planeClassAllowedInSquadron('fighter', 'bomber'), false);
  assert.equal(planeClassAllowedInSquadron('bomber', 'fighter'), false);
  assert.equal(planeClassAllowedInSquadron('transport', 'fighter'), false);
  assert.equal(planeClassAllowedInSquadron('fighter', 'transport'), false);
  // Invalid inputs.
  assert.throws(() => planeClassAllowedInSquadron('flying-boat' as never, 'fighter'), RangeError);
  assert.throws(() => planeClassAllowedInSquadron('fighter', 'naval' as never), RangeError);
});

test('35.22 reassignment exceptions and 50% threshold boundaries (S1 PDF 53)', () => {
  assert.equal(SQUADRON_REASSIGNMENT_FORBIDDEN_BY_DEFAULT, true);
  assert.equal(SQUADRON_READY_CAPACITY_TRANSFER_THRESHOLD, 0.5);

  assert.equal(planeMayChangeSquadronAssignment({ sgsuEliminated: false, squadronBelowHalfReadyCapacity: false }), false);
  assert.equal(planeMayChangeSquadronAssignment({ sgsuEliminated: true, squadronBelowHalfReadyCapacity: false }), true);
  assert.equal(planeMayChangeSquadronAssignment({ sgsuEliminated: false, squadronBelowHalfReadyCapacity: true }), true);

  // Capacity 12: 6 ready = exactly 50% (not below); 5 = below; 7 = above.
  assert.equal(squadronFallsBelowHalfReadyCapacity(6, 12), false);
  assert.equal(squadronFallsBelowHalfReadyCapacity(5, 12), true);
  assert.equal(squadronFallsBelowHalfReadyCapacity(0, 12), true);
  assert.equal(squadronAboveHalfReadyCapacity(6, 12), false);
  assert.equal(squadronAboveHalfReadyCapacity(7, 12), true);
  // Capacity 9 (Italian): 4 ready = 44.4% below; 5 = 55.6% above; exactly-half impossible (odd capacity).
  assert.equal(squadronFallsBelowHalfReadyCapacity(4, 9), true);
  assert.equal(squadronFallsBelowHalfReadyCapacity(5, 9), false);
  assert.throws(() => squadronFallsBelowHalfReadyCapacity(-1, 12), RangeError);
  assert.throws(() => squadronFallsBelowHalfReadyCapacity(5, 0), RangeError);
  assert.throws(() => squadronAboveHalfReadyCapacity(5.5, 12), RangeError);

  // Transfer mission required unless new SGSU in same hex.
  assert.equal(transferMissionRequiredForReassignment('hexA', 'hexB'), true);
  assert.equal(transferMissionRequiredForReassignment('hexA', 'hexA'), false);
  assert.throws(() => transferMissionRequiredForReassignment('', 'hexB'), RangeError);
});

test('35.23 capacity table rows (S1 PDF 53, printed verbatim)', () => {
  assert.equal(SGSU_CAPACITY_TABLE_35_23.length, 4);

  const italian = sgsuCapacityRow('italian');
  assert.deepEqual([italian.readyCapacity, italian.reserveCapacity, italian.totalCapacity], [9, 3, 12]);
  assert.equal(italian.label, 'Italian Squadriglia');

  const german = sgsuCapacityRow('german');
  assert.deepEqual([german.readyCapacity, german.reserveCapacity, german.totalCapacity], [12, 4, 16]);
  assert.equal(german.label, 'German Staffel');

  const cwEarly = sgsuCapacityRow('commonwealth', CW_SGSU_ERA_EARLY_LABEL);
  assert.deepEqual([cwEarly.readyCapacity, cwEarly.reserveCapacity, cwEarly.totalCapacity], [15, 5, 20]);
  assert.equal(cwEarly.eraLabel, "1940-June '41");

  const cwLate = sgsuCapacityRow('commonwealth', CW_SGSU_ERA_LATE_LABEL);
  assert.deepEqual([cwLate.readyCapacity, cwLate.reserveCapacity, cwLate.totalCapacity], [18, 6, 24]);
  assert.equal(cwLate.eraLabel, 'July 41-43');

  assert.throws(() => sgsuCapacityRow('commonwealth'), RangeError);
  assert.throws(() => sgsuCapacityRow('commonwealth', '1944' as never), RangeError);
  assert.throws(() => sgsuCapacityRow('italian', CW_SGSU_ERA_EARLY_LABEL), RangeError);
  assert.throws(() => sgsuCapacityRow('usa' as never), RangeError);
});

test('35.23 printed golden example: capacity 12 holds 16 planes (12 ready + 4 reserve) (S1 PDF 53)', () => {
  assert.deepEqual(SGSU_CAPACITY_EXAMPLE_35_23, { readyCapacity: 12, readyPlanes: 12, reservePlanes: 4, maxTotalPlanes: 16 });

  assert.equal(sgsuReserveAllowance(12), 4);
  assert.equal(sgsuMaxTotalPlanes(12), 16);
  // All printed table rows: reserve = ready/3, total = ready + reserve.
  for (const row of SGSU_CAPACITY_TABLE_35_23) {
    assert.equal(sgsuReserveAllowance(row.readyCapacity), row.reserveCapacity);
    assert.equal(sgsuMaxTotalPlanes(row.readyCapacity), row.totalCapacity);
  }
  // Boundary at capacity 12: 16 planes OK, 17 rejected.
  assert.equal(withinSgsuPlaneLimit(16, 12), true);
  assert.equal(withinSgsuPlaneLimit(17, 12), false);
  assert.equal(withinSgsuPlaneLimit(0, 12), true);
  assert.throws(() => withinSgsuPlaneLimit(-1, 12), RangeError);
  assert.throws(() => sgsuMaxTotalPlanes(0), RangeError);
});

test('35.24/35.25 pilots and transfer phases (S1 PDF 53)', () => {
  assert.equal(FIGHTER_AND_FB_PILOTS_ASSIGNED_TO_SQUADRONS_NOT_PLANES, true);
  assert.equal(PILOTS_GIVEN_SPECIFIC_PLANES_WHEN_FLYING_MISSIONS, true);
  assert.equal(planeTransferPhase(false), PLANE_TRANSFER_WHEN_NO_FLYING_NEEDED_PHASE);
  assert.equal(planeTransferPhase(true), PLANE_TRANSFER_WHEN_FLYING_NEEDED_PHASE);
  assert.equal(PLANE_TRANSFER_WHEN_NO_FLYING_NEEDED_PHASE, 'Organization Phase');
  assert.equal(PLANE_TRANSFER_WHEN_FLYING_NEEDED_PHASE, 'Mission Deployment Segment (as a transfer mission)');
});

test('35.26 reserve planes (S1 PDF 53)', () => {
  assert.equal(reservePlaneMayFlyWhileReadyCapacityFlying(true), false);
  assert.equal(reservePlaneMayFlyWhileReadyCapacityFlying(false), true);
  assert.equal(RESERVE_PLANES_MAY_NOT_SCRAMBLE, true);
  assert.equal(RESERVE_PLANES_MAY_USE_EMERGENCY_FLIGHT_CASE_37_3, true);
  assert.equal(RESERVE_PLANES_INCAPABLE_OF_PERFORMING_A_MISSION, true);
});

test('35.27 captured planes (S1 PDF 53)', () => {
  assert.equal(planesCapturedWhenSgsuEliminated(true, 5), 5);
  assert.equal(planesCapturedWhenSgsuEliminated(true, 0), 0);
  assert.equal(planesCapturedWhenSgsuEliminated(false, 5), 0);
  assert.throws(() => planesCapturedWhenSgsuEliminated(true, -1), RangeError);

  assert.equal(CAPTURED_PLANES_USABLE_BY_OPPONENT_GAME_TURNS_LATER, 1);
  assert.equal(capturedPlanesUsableByOpponentAfter(0), false);
  assert.equal(capturedPlanesUsableByOpponentAfter(1), true);
  assert.equal(capturedPlanesUsableByOpponentAfter(3), true);
  assert.throws(() => capturedPlanesUsableByOpponentAfter(-1), RangeError);
  assert.equal(CAPTURED_PLANES_MAY_BE_DESTROYED_AT_OPPONENTS_OPTION, true);
});

test('35.28 Italian/German squadron composition (S1 PDF 53)', () => {
  // Same nationality always fine.
  assert.equal(sgsuNationalityCompositionAllowed('italian', 'italian'), true);
  assert.equal(sgsuNationalityCompositionAllowed('german', 'german'), true);
  // Italian squadron may be entirely German (not vice versa).
  assert.equal(sgsuNationalityCompositionAllowed('italian', 'german'), true);
  assert.equal(sgsuNationalityCompositionAllowed('german', 'italian'), false);
  assert.throws(() => sgsuNationalityCompositionAllowed('italian', 'commonwealth' as never), RangeError);
  assert.throws(() => sgsuNationalityCompositionAllowed('usa' as never, 'german'), RangeError);
});

test('35.29 type letters (S1 PDF 53)', () => {
  assert.deepEqual(GERMAN_SGSU_TYPE_LETTERS_35_29, {
    JG: 'Fighters',
    'St.G': 'Dive Bombers',
    KG: 'Bombers',
    ZG: 'Fighter-Bombers',
    H: 'Recon',
    F: 'Recon',
  });
  assert.equal(GERMAN_SGSU_TYPE_DISTINGUISHABLE, true);
  assert.equal(CW_AND_ITALIAN_SGSU_TYPE_INDISTINGUISHABLE, true);
});
