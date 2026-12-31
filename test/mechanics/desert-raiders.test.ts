import assert from 'node:assert/strict';
import test from 'node:test';

import type { CampaignPosition } from '../../src/index.js';
import {
  AIRFIELD_RAID_IMMUNE_FACILITY,
  COMBINED_AIRFIELD_PLANE_RAID_CP_COST,
  CONVOY_INTERCEPT_CP_COST,
  CONVOY_INTERCEPT_WITHIN_MOVEMENT_CPS,
  DESERT_RAIDERS_RULE_IDS,
  DESERT_RAIDERS_SOURCES,
  DSA_MAX_IN_PLAY,
  DUMP_RAID_DESTROY_PERCENT,
  LAYFORCE_EMBARKED_SHIP_RETURNS_TO,
  LAYFORCE_FREE_SUPPLY_OPSTAGES,
  LAYFORCE_GAME_TURNS_IN_ALEXANDRIA,
  LAYFORCE_LANDING_CP_PER_HEXES,
  LAYFORCE_LANDING_HEXES_PER_UNIT,
  LAYFORCE_UNIT,
  LRDG_MAX_IN_PLAY,
  MIN_OPSTAGES_BETWEEN_MONTHLY_RAIDS,
  ORGANIZATION_PHASE_ID,
  PLANE_RAID_DESTROY_PERCENT,
  RAID_CP_COST,
  RAID_TABLE_27_91,
  RAIDERS_EXERT_NO_ZOC,
  RAIDERS_HAVE_REACTION_CAPABILITY,
  RAIDERS_NEED_NOT_STOP_IN_ENEMY_ZOC,
  RAIDER_CPA,
  RAIDER_FORMATION_CP_COST,
  RAIDER_REFORM_EXAMPLE_27_16,
  RAIDER_SOURCE_CATEGORY_IDS,
  REFORM_GAME_TURNS_LATER,
  RESUPPLY_WINDOW_OPSTAGES,
  ROMMEL_RAID_CP_COST,
  ROMMEL_RAID_FLAVOR_MODIFIER,
  ROMMEL_RAIDS_MAX_CAMPAIGN,
  ROMMEL_RAIDS_MAX_SHORT_SCENARIO,
  RP_REPLACEMENT_COST,
  SAS_AIRDROP_CP_COST,
  SAS_CPA,
  SAS_CPA_STACKED_WITH_LRDG,
  SAS_RAID_CP_COST,
  SAS_RAID_TABLE_27_93,
  SAS_SEA_DEBARK_CP_PER_MOVEMENT_POINTS,
  SAS_SEA_DEBARK_MOVEMENT_POINTS_PER_UNIT,
  SAS_TRANSPORT_SUPPLY_OPSTAGES,
  WEEKLY_SUPPLY_DRAW,
  airfieldRaidableThisGameTurn,
  canAttemptSpot,
  canFormDesertRaider,
  canInterceptConvoy,
  canRaidTargetAgainThisOpStage,
  isRaidableTargetHex,
  layforceLandingCp,
  layforceMayBePlacedInCoastalHex,
  layforceMayRetreatIntoShip,
  layforceNeedsSupply,
  monthlyRaidSpacingSatisfied,
  opStageIndex,
  planesDestroyedByRaid,
  raidSpotRoll,
  raiderEliminatedByCpa,
  raiderEliminatedForNoWater,
  raiderReformableAt,
  canRaiderTravelThisTurn,
  revealRaider,
  rommelRaidAllowed,
  rommelRaidEliminatedIfNoCpRemaining,
  rollRommelRaidDice,
  canAttemptRommelRaid,
  resolveAirfieldRaid,
  resolveCombinedAirfieldPlaneRaid,
  resolveGuardedDumpRaid,
  resolvePlaneRaid,
  resolveTruckConvoyRaid,
  resolveUnguardedDumpRaid,
  resolveWaterPipelineRaid,
  sasCpa,
  sasDebarkCp,
  sasMayAttemptPlaneDestruction,
  sasMayCompleteAirfieldRaid,
  sasRaidDestroyedPercent,
  sasRaidPlanesDestroyed,
  sasTransportedNeedsOwnSupply,
  spottingEvents,
  suppliesDestroyedByRaid,
  withinResupplyWindow,
} from '../../src/index.js';
import { MAX_BASIC_MORALE } from '../../src/scenario/mechanics/morale.js';
import { ALEXANDRIA_HEXES } from '../../src/scenario/campaign.js';

const pos = (turn: number, operationStage: number): CampaignPosition => ({
  turn,
  operationStage: operationStage as CampaignPosition['operationStage'],
});

const goodCandidate = {
  side: 'commonwealth' as const,
  nationality: 'commonwealth',
  categoryId: 'armored-recce-armored-car-units',
  toeStrengthPoints: 1,
  moraleLevel: MAX_BASIC_MORALE,
  trainedToMaxMorale: true,
};

test('rule IDs and sources are pinned to S1 PDF 38–40, 98, 103', () => {
  assert.equal(DESERT_RAIDERS_RULE_IDS.lrdgMaxInPlay, 'cna.27.11');
  assert.equal(DESERT_RAIDERS_RULE_IDS.raidOnRommel, 'cna.27.61');
  assert.equal(DESERT_RAIDERS_RULE_IDS.sasRaidTable, 'cna.27.93');
  assert.equal(DESERT_RAIDERS_RULE_IDS.rommelTable, 'cna.27.92');
  assert.deepEqual(
    DESERT_RAIDERS_SOURCES.map((s) => `${s.sourceId}/${s.pdfPage}`),
    ['S1/38', 'S1/39', 'S1/40', 'S1/98', 'S1/103'],
  );
});

test('27.11/27.2: in-play caps — 2 LRDG, 1 DSA', () => {
  assert.equal(LRDG_MAX_IN_PLAY, 2);
  assert.equal(DSA_MAX_IN_PLAY, 1);
  assert.deepEqual(
    canFormDesertRaider({ kind: 'lrdg', candidate: goodCandidate, inPlayCount: 2, phase: ORGANIZATION_PHASE_ID }),
    { ok: false, reason: 'max-in-play' },
  );
  assert.deepEqual(
    canFormDesertRaider({ kind: 'lrdg', candidate: goodCandidate, inPlayCount: 1, phase: ORGANIZATION_PHASE_ID }),
    { ok: true },
  );
  assert.deepEqual(
    canFormDesertRaider({ kind: 'dsa', candidate: { ...goodCandidate, nationality: 'german' }, inPlayCount: 1, phase: ORGANIZATION_PHASE_ID }),
    { ok: false, reason: 'max-in-play' },
  );
});

test('27.12/27.13/27.2: formation eligibility — phase, category, TOE SP, max morale via training, DSA German-only', () => {
  // Wrong phase (27.13: Organization Phase only)
  assert.deepEqual(
    canFormDesertRaider({ kind: 'lrdg', candidate: goodCandidate, inPlayCount: 0, phase: 'movement' }),
    { ok: false, reason: 'wrong-phase' },
  );
  // DSA from an Italian unit is rejected (27.2)
  assert.deepEqual(
    canFormDesertRaider({ kind: 'dsa', candidate: { ...goodCandidate, nationality: 'italian' }, inPlayCount: 0, phase: ORGANIZATION_PHASE_ID }),
    { ok: false, reason: 'dsa-requires-german' },
  );
  // Not a Recce / Armored Car unit (27.13)
  assert.deepEqual(
    canFormDesertRaider({ kind: 'lrdg', candidate: { ...goodCandidate, categoryId: 'infantry' }, inPlayCount: 0, phase: ORGANIZATION_PHASE_ID }),
    { ok: false, reason: 'not-recce-or-armored-car' },
  );
  assert.deepEqual(RAIDER_SOURCE_CATEGORY_IDS, ['armored-recce-armored-car-units']);
  // No TOE Strength Point to convert (27.13)
  assert.deepEqual(
    canFormDesertRaider({ kind: 'lrdg', candidate: { ...goodCandidate, toeStrengthPoints: 0 }, inPlayCount: 0, phase: ORGANIZATION_PHASE_ID }),
    { ok: false, reason: 'no-toe-strength-point' },
  );
  // Below max Morale Level (27.12)
  assert.deepEqual(
    canFormDesertRaider({ kind: 'lrdg', candidate: { ...goodCandidate, moraleLevel: MAX_BASIC_MORALE - 1 }, inPlayCount: 0, phase: ORGANIZATION_PHASE_ID }),
    { ok: false, reason: 'not-max-morale' },
  );
  // Max morale not reached via training (27.12)
  assert.deepEqual(
    canFormDesertRaider({ kind: 'lrdg', candidate: { ...goodCandidate, trainedToMaxMorale: false }, inPlayCount: 0, phase: ORGANIZATION_PHASE_ID }),
    { ok: false, reason: 'not-trained' },
  );
  // 27.15: forming costs no CP
  assert.equal(RAIDER_FORMATION_CP_COST, 0);
});

test('27.16 golden example: eliminated OpStage 2 of "July II" GT → formable at 3rd OpStage of "August II" GT (four Game-Turns later)', () => {
  assert.deepEqual(RAIDER_REFORM_EXAMPLE_27_16.eliminatedAt, { gameTurnLabel: 'July II', opStage: 2 });
  assert.deepEqual(RAIDER_REFORM_EXAMPLE_27_16.reformableAt, { gameTurnLabel: 'August II', opStage: 3 });
  // "four Game-Turns later" is counted in GAME-TURN space (S1 PDF 38): with
  // "July II" = turn 5, "August II" = turn 9 (July III, July IV, Aug I, Aug II).
  const eliminated = pos(5, 2); // "July II"
  assert.equal(REFORM_GAME_TURNS_LATER, 4);
  assert.equal(raiderReformableAt(eliminated, pos(9, 3)), true); // "August II", OpStage 3: boundary, exactly 4 Game-Turns
  assert.equal(raiderReformableAt(eliminated, pos(8, 3)), false); // 3 Game-Turns later
  assert.equal(raiderReformableAt(eliminated, pos(10, 1)), true); // later Game-Turn
  assert.equal(raiderReformableAt(eliminated, pos(5, 3)), false); // same Game-Turn, later OpStage is still not 4 Game-Turns
});

test('27.14/27.37: CPA 50 cap — exceeding 50 eliminates; 27.38: no fuel/breakdown; 27.36: reaction capability', () => {
  assert.equal(RAIDER_CPA, 50);
  assert.equal(raiderEliminatedByCpa(50), false); // boundary: exactly 50 is legal
  assert.equal(raiderEliminatedByCpa(51), true);
  assert.equal(RAIDERS_HAVE_REACTION_CAPABILITY, true);
  assert.equal(RAIDERS_EXERT_NO_ZOC, true);
  assert.equal(RAIDERS_NEED_NOT_STOP_IN_ENEMY_ZOC, true);
});

test('27.32–27.34: hidden movement — off-map placement, reveal on event, no ZOC', () => {
  const hidden: { id: string; hidden: boolean; hexId: string | null } = { id: 'lrdg-1', hidden: true, hexId: null };
  const revealed = revealRaider(hidden, 'D0505');
  assert.equal(revealed.hidden, false);
  assert.equal(revealed.hexId, 'D0505');
  assert.equal(hidden.hidden, true); // original untouched (pure function)
});

test('27.35: weekly supply draw 1 ammo + 2 fuel; travel needs 2 fuel; no water by end of Game-Turn eliminates; 5-OpStage window', () => {
  assert.deepEqual(WEEKLY_SUPPLY_DRAW, { ammoPoints: 1, fuelPoints: 2 });
  assert.equal(canRaiderTravelThisTurn(2), true); // boundary
  assert.equal(canRaiderTravelThisTurn(1), false);
  assert.equal(raiderEliminatedForNoWater(true), false);
  assert.equal(raiderEliminatedForNoWater(false), true);
  assert.equal(withinResupplyWindow(pos(3, 1), pos(3, 1) as CampaignPosition), true);
  assert.equal(withinResupplyWindow(pos(1, 1), pos(2, 3)), true); // exactly 5 OpStages (printed: Stage 1 of a GT → Stage 3 of the next GT)
  assert.equal(withinResupplyWindow(pos(1, 1), pos(3, 1)), false); // 6 OpStages
  assert.equal(RESUPPLY_WINDOW_OPSTAGES, 5);
  // OpStage-index helper used by the OpStage-space rules above: (turn-1)*3+(opStage-1)
  assert.equal(opStageIndex(pos(1, 1)), 0);
  assert.equal(opStageIndex(pos(1, 3)), 2);
  assert.equal(opStageIndex(pos(2, 1)), 3);
  assert.equal(opStageIndex(pos(2, 3)) - opStageIndex(pos(1, 1)), 5);
});

test('27.41/27.43/27.44: spotting events, raid spot roll, guard spot attempt', () => {
  assert.equal(spottingEvents({ raiderEntersEnemyControlledHex: true, enemyCombatUnitEntersRaiderHex: false }), true);
  assert.equal(spottingEvents({ raiderEntersEnemyControlledHex: false, enemyCombatUnitEntersRaiderHex: true }), true);
  assert.equal(spottingEvents({ raiderEntersEnemyControlledHex: false, enemyCombatUnitEntersRaiderHex: false }), false);
  // 27.43: die 6 → spotted and eliminated; 1–5 no effect
  assert.deepEqual(raidSpotRoll(6), { spotted: true, raiderEliminated: true });
  assert.deepEqual(raidSpotRoll(1), { spotted: false, raiderEliminated: false });
  assert.deepEqual(raidSpotRoll(5), { spotted: false, raiderEliminated: false });
  assert.throws(() => raidSpotRoll(7), RangeError);
  // 27.44: 1 CP per attempt; phasing unit once per Operations Stage
  assert.equal(canAttemptSpot({ cpAvailable: 1, isPhasingUnit: true, attemptsThisOperationsStage: 0 }), true);
  assert.equal(canAttemptSpot({ cpAvailable: 1, isPhasingUnit: true, attemptsThisOperationsStage: 1 }), false);
  assert.equal(canAttemptSpot({ cpAvailable: 0, isPhasingUnit: false, attemptsThisOperationsStage: 0 }), false);
  assert.equal(canAttemptSpot({ cpAvailable: 5, isPhasingUnit: false, attemptsThisOperationsStage: 9 }), true);
});

test('27.5 general: 5 CP per raid; no raid on targets in major city hexes; once per OpStage per target; monthly spacing ≥6 OpStages; airfield once per Game-Turn', () => {
  assert.equal(RAID_CP_COST, 5);
  assert.equal(isRaidableTargetHex(true), false);
  assert.equal(isRaidableTargetHex(false), true);
  const at = pos(4, 2);
  assert.equal(canRaidTargetAgainThisOpStage(null, 'hex-D0505-pipeline', null, at), true);
  assert.equal(canRaidTargetAgainThisOpStage(pos(4, 2), 'hex-D0505-pipeline', 'hex-D0505-pipeline', at), false);
  assert.equal(canRaidTargetAgainThisOpStage(pos(4, 2), 'hex-D0505-pipeline', 'hex-E0606-pipeline', at), true); // different target
  assert.equal(canRaidTargetAgainThisOpStage(pos(4, 2), 'hex-D0505-pipeline', 'hex-D0505-pipeline', pos(4, 3)), true); // next OpStage
  assert.equal(monthlyRaidSpacingSatisfied(null, at), true);
  assert.equal(monthlyRaidSpacingSatisfied(pos(1, 1), pos(3, 1)), true); // exactly 6 OpStages (27.87: "at least six OpStages between raids")
  assert.equal(monthlyRaidSpacingSatisfied(pos(1, 1), pos(2, 3)), false); // 5 OpStages
  assert.equal(MIN_OPSTAGES_BETWEEN_MONTHLY_RAIDS, 6);
  assert.equal(airfieldRaidableThisGameTurn(null, at), true);
  assert.equal(airfieldRaidableThisGameTurn(pos(4, 1), pos(4, 3)), false); // same Game-Turn
  assert.equal(airfieldRaidableThisGameTurn(pos(4, 1), pos(5, 1)), true); // next Game-Turn
});

test('27.52 + chart 27.91: water pipeline raid — die 1–4 destroyed, 5–6 safe', () => {
  for (const die of [1, 2, 3, 4]) {
    assert.deepEqual(resolveWaterPipelineRaid(die), { pipelineDestroyed: true, raiderEliminated: false });
  }
  for (const die of [5, 6]) {
    assert.deepEqual(resolveWaterPipelineRaid(die), { pipelineDestroyed: false, raiderEliminated: false });
  }
  assert.deepEqual(RAID_TABLE_27_91.waterPipeline.destroyedOn, [1, 2, 3, 4]);
});

test('27.53 + chart 27.91: airfield raid — die 1–2 capacity down one level, 3–6 nothing; landing strips immune', () => {
  assert.deepEqual(resolveAirfieldRaid(1), { capacityReducedOneLevel: true, raiderEliminated: false });
  assert.deepEqual(resolveAirfieldRaid(2), { capacityReducedOneLevel: true, raiderEliminated: false });
  for (const die of [3, 4, 5, 6]) {
    assert.deepEqual(resolveAirfieldRaid(die), { capacityReducedOneLevel: false, raiderEliminated: false });
  }
  assert.equal(AIRFIELD_RAID_IMMUNE_FACILITY, 'air-landing-strip');
});

test('27.54 + chart 27.91: plane raid — die 1–2 destroy 10% (at least one), 3–5 nothing, 6 eliminates raider', () => {
  assert.equal(PLANE_RAID_DESTROY_PERCENT, 10);
  assert.deepEqual(resolvePlaneRaid(1), { planesDestroyedPercent: 10, raiderEliminated: false });
  assert.deepEqual(resolvePlaneRaid(2), { planesDestroyedPercent: 10, raiderEliminated: false });
  assert.deepEqual(resolvePlaneRaid(3), { planesDestroyedPercent: 0, raiderEliminated: false });
  assert.deepEqual(resolvePlaneRaid(6), { planesDestroyedPercent: 0, raiderEliminated: true });
  assert.equal(planesDestroyedByRaid(10), 1);
  assert.equal(planesDestroyedByRaid(25), 2);
  assert.equal(planesDestroyedByRaid(5), 1); // "at least one" when planes present
  assert.equal(planesDestroyedByRaid(0), 0);
});

test('27.53+27.54: combined airfield + plane raid costs 10 CP, airfield resolved first', () => {
  assert.equal(COMBINED_AIRFIELD_PLANE_RAID_CP_COST, 10);
  const r = resolveCombinedAirfieldPlaneRaid(2, 6);
  assert.equal(r.airfield.capacityReducedOneLevel, true);
  assert.equal(r.planes.raiderEliminated, true);
  assert.equal(r.raiderEliminated, true);
  const ok = resolveCombinedAirfieldPlaneRaid(4, 3);
  assert.equal(ok.raiderEliminated, false);
  assert.equal(ok.airfield.capacityReducedOneLevel, false);
});

test('27.55(a) + chart 27.91: unguarded supply dump — die 1–2 destroy 10% of supplies, 3–6 fail', () => {
  assert.equal(DUMP_RAID_DESTROY_PERCENT, 10);
  assert.deepEqual(resolveUnguardedDumpRaid(1), { suppliesDestroyedPercent: 10, raiderEliminated: false });
  assert.deepEqual(resolveUnguardedDumpRaid(2), { suppliesDestroyedPercent: 10, raiderEliminated: false });
  assert.deepEqual(resolveUnguardedDumpRaid(6), { suppliesDestroyedPercent: 0, raiderEliminated: false });
  assert.equal(suppliesDestroyedByRaid(100), 10);
  assert.equal(suppliesDestroyedByRaid(35), 3); // floor
  assert.equal(suppliesDestroyedByRaid(0), 0);
});

test('27.55(b) + chart 27.91: guarded dump — sum >= raw defense survives (chart semantics), sum < or any 6 eliminates', () => {
  // Boundary: sum EQUAL to raw defense survives (chart "equal to or greater"; text 27.55(b) said "higher" — chart implemented, SI-020 note in docs)
  assert.deepEqual(resolveGuardedDumpRaid(3, 3, 6), { raiderSurvives: true, raiderEliminated: false, sum: 6 });
  assert.deepEqual(resolveGuardedDumpRaid(2, 3, 6), { raiderSurvives: false, raiderEliminated: true, sum: 5 });
  assert.deepEqual(resolveGuardedDumpRaid(6, 1, 12), { raiderSurvives: false, raiderEliminated: true, sum: 7 }); // a 6 eliminates even with high sum
  assert.deepEqual(resolveGuardedDumpRaid(1, 6, 12), { raiderSurvives: false, raiderEliminated: true, sum: 7 });
  assert.deepEqual(resolveGuardedDumpRaid(5, 5, 0), { raiderSurvives: true, raiderEliminated: false, sum: 10 });
  assert.throws(() => resolveGuardedDumpRaid(1, 2, -1), RangeError);
});

test('27.58 + chart 27.91: truck convoy raid — 1–2 destroy a truck point; RP +1 modifier; all-RP auto-elimination', () => {
  const noRps = [{ carriesRps: false }, { carriesRps: false }];
  assert.deepEqual(resolveTruckConvoyRaid(1, noRps), { effectiveDie: 1, truckPointDestroyed: true, raiderEliminated: false });
  assert.deepEqual(resolveTruckConvoyRaid(2, noRps), { effectiveDie: 2, truckPointDestroyed: true, raiderEliminated: false });
  assert.deepEqual(resolveTruckConvoyRaid(6, noRps), { effectiveDie: 6, truckPointDestroyed: false, raiderEliminated: false }); // plain fail without RPs
  const someRps = [{ carriesRps: true }, { carriesRps: false }];
  // +1 modifier: die 1 → effective 2 → truck destroyed, survives
  assert.deepEqual(resolveTruckConvoyRaid(1, someRps), { effectiveDie: 2, truckPointDestroyed: true, raiderEliminated: false });
  // die 5 → effective 6 → raider eliminated, no truck loss
  assert.deepEqual(resolveTruckConvoyRaid(5, someRps), { effectiveDie: 6, truckPointDestroyed: false, raiderEliminated: true });
  // die 6 → effective 7 → eliminated
  assert.deepEqual(resolveTruckConvoyRaid(6, someRps), { effectiveDie: 7, truckPointDestroyed: false, raiderEliminated: true });
  // ALL trucks carry RPs → automatic elimination, no truck losses
  assert.deepEqual(resolveTruckConvoyRaid(1, [{ carriesRps: true }]), { effectiveDie: 1, truckPointDestroyed: false, raiderEliminated: true });
  assert.throws(() => resolveTruckConvoyRaid(3, []), RangeError);
});

test('27.59: convoy interception within 4 Movement CPs; 5 CP each side; raider may spend up to 5 additional CP to leave', () => {
  assert.equal(canInterceptConvoy(4), true); // boundary
  assert.equal(canInterceptConvoy(5), false);
  assert.equal(canInterceptConvoy(0), true);
  assert.equal(CONVOY_INTERCEPT_WITHIN_MOVEMENT_CPS, 4);
  assert.equal(CONVOY_INTERCEPT_CP_COST, 5);
});

test('27.61–27.65: Raid on Rommel — CW LRDG only, 10 CP + elimination if no CPs left, two-dice roll (table 27.92 untranscribed), caps 4 campaign / 1 short scenario', () => {
  assert.equal(canAttemptRommelRaid({ kind: 'lrdg', side: 'commonwealth' }), true);
  assert.equal(canAttemptRommelRaid({ kind: 'dsa', side: 'axis' }), false);
  assert.equal(canAttemptRommelRaid({ kind: 'lrdg', side: 'axis' }), false);
  assert.equal(ROMMEL_RAID_CP_COST, 10);
  assert.equal(rommelRaidEliminatedIfNoCpRemaining(0), true);
  assert.equal(rommelRaidEliminatedIfNoCpRemaining(1), false);
  const roll = rollRommelRaidDice(3, 5);
  assert.deepEqual(roll, { die1: 3, die2: 5, table: 'cna.27.92-untranscribed' }); // chart 27.92 absent from S1 — not invented
  assert.throws(() => rollRommelRaidDice(0, 6), RangeError);
  assert.equal(rommelRaidAllowed(3, true), true);
  assert.equal(rommelRaidAllowed(4, true), false); // boundary: 4 per Campaign Game
  assert.equal(rommelRaidAllowed(0, false), true);
  assert.equal(rommelRaidAllowed(1, false), false); // only 1 in a shorter Scenario
  assert.equal(ROMMEL_RAIDS_MAX_CAMPAIGN, 4);
  assert.equal(ROMMEL_RAIDS_MAX_SHORT_SCENARIO, 1);
  assert.equal(ROMMEL_RAID_FLAVOR_MODIFIER, 1);
});

test('27.71–27.77: Layforce — identity, Alexandria turn, coastal placement, landing CP, free supply, RP replacement, ship retreat', () => {
  assert.deepEqual(LAYFORCE_UNIT, { name: '"A" Bn Special Service Brigade (CW)', commander: 'Lt. Col. R.E. Laycock' });
  assert.equal(LAYFORCE_GAME_TURNS_IN_ALEXANDRIA, 1);
  assert.equal(layforceMayBePlacedInCoastalHex(true, true), true);
  assert.equal(layforceMayBePlacedInCoastalHex(true, false), false);
  assert.equal(layforceMayBePlacedInCoastalHex(false, true), false);
  // 27.73: 5 CP per 50 hexes (or fraction) moved by the ship + terrain cost of the hex
  assert.equal(LAYFORCE_LANDING_CP_PER_HEXES, 5);
  assert.equal(LAYFORCE_LANDING_HEXES_PER_UNIT, 50);
  assert.equal(layforceLandingCp(0, 3), 3);
  assert.equal(layforceLandingCp(50, 2), 7); // exactly 50 → one unit of 5
  assert.equal(layforceLandingCp(51, 0), 10); // fraction counts as another 50 ("or fraction")
  assert.equal(layforceLandingCp(120, 1), 16); // ceil(120/50) = 3 units → 3*5 + 1 terrain
  assert.throws(() => layforceLandingCp(-1, 0), RangeError);
  // 27.74: free supply for first 3 OpStages incl. landing OpStage
  assert.equal(LAYFORCE_FREE_SUPPLY_OPSTAGES, 3);
  const landing = pos(10, 1);
  assert.equal(layforceNeedsSupply(landing, pos(10, 1)), false);
  assert.equal(layforceNeedsSupply(landing, pos(10, 3)), false); // 2 OpStages later
  assert.equal(layforceNeedsSupply(landing, pos(11, 1)), true); // boundary: 3 OpStages later
  // 27.76: 3 Infantry RPs trained 12 OpStages per lost point
  assert.deepEqual(RP_REPLACEMENT_COST, { infantryRps: 3, trainingOpStages: 12 });
  // 27.77: retreat into ship if it remains in the landing hex; embarked ship returns to Alexandria
  assert.equal(layforceMayRetreatIntoShip(true), true);
  assert.equal(layforceMayRetreatIntoShip(false), false);
  assert.deepEqual(LAYFORCE_EMBARKED_SHIP_RETURNS_TO, ALEXANDRIA_HEXES);
});

test('27.81–27.89 + chart 27.93: SAS — CPA 15 (30 stacked with LRDG), debark 5 CP/50 MP, airdrop 5 CP, supply window, raid table, 3 CP cost', () => {
  assert.equal(SAS_CPA, 15);
  assert.equal(sasCpa(false), 15);
  assert.equal(sasCpa(true), SAS_CPA_STACKED_WITH_LRDG);
  assert.equal(SAS_CPA_STACKED_WITH_LRDG, 30);
  assert.equal(sasDebarkCp(50), SAS_SEA_DEBARK_CP_PER_MOVEMENT_POINTS);
  assert.equal(sasDebarkCp(51), 2 * SAS_SEA_DEBARK_CP_PER_MOVEMENT_POINTS); // fraction
  assert.equal(sasDebarkCp(0), 0);
  assert.equal(SAS_AIRDROP_CP_COST, 5);
  assert.equal(SAS_TRANSPORT_SUPPLY_OPSTAGES, 3);
  const transport = pos(6, 2);
  assert.equal(sasTransportedNeedsOwnSupply(transport, pos(7, 1)), false); // 2 OpStages
  assert.equal(sasTransportedNeedsOwnSupply(transport, pos(7, 2)), true); // boundary: 3 OpStages
  // 27.82/27.85: plane destruction only with no Axis combat units present
  assert.equal(sasMayCompleteAirfieldRaid(true), false);
  assert.equal(sasMayCompleteAirfieldRaid(false), true);
  assert.equal(sasMayAttemptPlaneDestruction(true), false);
  assert.equal(sasMayAttemptPlaneDestruction(false), true);
  // Chart 27.93: die 1..6 → 0, 10, 25, 25, 33, 50 percent
  assert.deepEqual([...SAS_RAID_TABLE_27_93], [0, 10, 25, 25, 33, 50]);
  for (let die = 1; die <= 6; die++) {
    assert.equal(sasRaidDestroyedPercent(die), SAS_RAID_TABLE_27_93[die - 1]);
  }
  assert.throws(() => sasRaidDestroyedPercent(0), RangeError);
  assert.equal(sasRaidPlanesDestroyed(1, 100), 0);
  assert.equal(sasRaidPlanesDestroyed(3, 100), 25);
  assert.equal(sasRaidPlanesDestroyed(6, 100), 50);
  assert.equal(sasRaidPlanesDestroyed(6, 7), 3); // floor(7*50/100)
  assert.equal(SAS_RAID_CP_COST, 3);
});
