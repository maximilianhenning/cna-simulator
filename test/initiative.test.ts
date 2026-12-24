import assert from 'node:assert/strict';
import test from 'node:test';

import {
  axisInitiativeRating,
  checkRommelInitiative,
  commonwealthInitiativeRating,
  declareOperationStageOrder,
  determineInitiative,
  INITIATIVE_DETERMINISTIC_DRAW_ORDER,
  INITIATIVE_RULE_IDS,
  INITIATIVE_SOURCES,
  initiativeRatings,
  SeededRandom,
} from '../src/index.js';
import type { DieRoller } from '../src/index.js';

class ScriptedRandom implements DieRoller {
  private index = 0;

  constructor(private readonly values: readonly number[]) {}

  die(sides = 6): number {
    assert.equal(sides, 6);
    if (this.index >= this.values.length) {
      throw new Error('No scripted die remains');
    }
    const value = this.values[this.index];
    this.index += 1;
    return value as number;
  }

  get drawCount(): number {
    return this.index;
  }
}

const noRommel = {
  rommelOnGameMaps: false,
  germanLandCombatUnitsOnGameMaps: false,
  rommelInGermanyThisTurn: false,
};

test('S1 7.2 Commonwealth initiative ratings include every chart boundary', () => {
  assert.equal(commonwealthInitiativeRating(1), 3);
  assert.equal(commonwealthInitiativeRating(42), 3);
  assert.equal(commonwealthInitiativeRating(43), 4);
  assert.equal(commonwealthInitiativeRating(90), 4);
  assert.equal(commonwealthInitiativeRating(91), 5);
  assert.equal(commonwealthInitiativeRating(111), 5);
  assert.throws(() => commonwealthInitiativeRating(0), /1 to 111/);
  assert.throws(() => commonwealthInitiativeRating(112), /1 to 111/);
  assert.throws(() => commonwealthInitiativeRating(1.5), /1 to 111/);
  assert.equal(INITIATIVE_SOURCES.ratings.pdfPage, 97);
  assert.deepEqual(INITIATIVE_RULE_IDS, {
    ratings: 'cna.7.2',
    determine: 'cna.7.14',
    declaration: 'cna.7.11',
    rommelCheck: 'cna.31.0.initiative',
  });
});

test('S1 7.2 and 31.0 Axis initiative situations and Rommel override are distinct', () => {
  assert.equal(axisInitiativeRating({ ...noRommel, rommelOnGameMaps: true }), 6);
  assert.equal(axisInitiativeRating({ ...noRommel, germanLandCombatUnitsOnGameMaps: true }), 3);
  assert.equal(axisInitiativeRating(noRommel), 1);
  assert.equal(axisInitiativeRating({ ...noRommel, rommelInGermanyThisTurn: true }), 3);
  assert.deepEqual(initiativeRatings(43, { ...noRommel, rommelOnGameMaps: true }), {
    axis: 6,
    commonwealth: 4,
  });
  assert.throws(
    () => axisInitiativeRating({ rommelOnGameMaps: true, germanLandCombatUnitsOnGameMaps: false, rommelInGermanyThisTurn: true }),
    /cannot be on the Game-Maps and in Germany/,
  );
});

test('S1 60.6 fixes first-turn initiative without consuming random draws', () => {
  const random = new ScriptedRandom([]);
  assert.deepEqual(determineInitiative(1, { axis: 1, commonwealth: 3 }, random), {
    turn: 1,
    winner: 'axis',
    ratings: { axis: 1, commonwealth: 3 },
    rounds: [],
    predetermined: true,
  });
  assert.equal(random.drawCount, 0);
});

test('S1 7.14 official October 1940 example is a golden initiative test', () => {
  const random = new ScriptedRandom([4, 1]);
  const result = determineInitiative(3, { axis: 1, commonwealth: 3 }, random);
  assert.equal(result.winner, 'axis');
  assert.equal(result.predetermined, false);
  assert.deepEqual(result.rounds, [{
    axisDie: 4,
    commonwealthDie: 1,
    axisTotal: 5,
    commonwealthTotal: 4,
  }]);
  assert.equal(random.drawCount, 2);
});

test('S1 7.14 tied initiative totals reroll both dice until resolved', () => {
  const random = new ScriptedRandom([1, 1, 6, 2]);
  const result = determineInitiative(2, { axis: 3, commonwealth: 3 }, random);
  assert.equal(result.winner, 'axis');
  assert.equal(result.rounds.length, 2);
  assert.deepEqual(result.rounds[0], {
    axisDie: 1,
    commonwealthDie: 1,
    axisTotal: 4,
    commonwealthTotal: 4,
  });
  assert.deepEqual(result.rounds[1], {
    axisDie: 6,
    commonwealthDie: 2,
    axisTotal: 9,
    commonwealthTotal: 5,
  });
  assert.equal(random.drawCount, 4);
  assert.deepEqual(INITIATIVE_DETERMINISTIC_DRAW_ORDER, ['axis', 'commonwealth']);

  const commonwealthWin = determineInitiative(2, { axis: 1, commonwealth: 3 }, new ScriptedRandom([1, 6]));
  assert.equal(commonwealthWin.winner, 'commonwealth');
});

test('S1 7.11 and 7.16 initiative declaration determines Player A and Player B independently per stage', () => {
  assert.deepEqual(declareOperationStageOrder('axis', 'first'), { playerA: 'axis', playerB: 'commonwealth' });
  assert.deepEqual(declareOperationStageOrder('axis', 'last'), { playerA: 'commonwealth', playerB: 'axis' });
  assert.deepEqual(declareOperationStageOrder('commonwealth', 'first'), { playerA: 'commonwealth', playerB: 'axis' });
  assert.deepEqual(declareOperationStageOrder('commonwealth', 'last'), { playerA: 'axis', playerB: 'commonwealth' });
  assert.throws(() => declareOperationStageOrder('axis', 'middle' as 'first'), /first.*last/);
});

test('S1 31.0 Rommel check rolls two dice only when present and overrides initiative on 12', () => {
  const absent = new ScriptedRandom([]);
  assert.deepEqual(checkRommelInitiative(false, absent), {
    presentAtStart: false,
    dice: [],
    inGermany: false,
    axisRatingOverride: null,
  });
  assert.equal(absent.drawCount, 0);

  const germany = new ScriptedRandom([6, 6]);
  assert.deepEqual(checkRommelInitiative(true, germany), {
    presentAtStart: true,
    dice: [6, 6],
    inGermany: true,
    axisRatingOverride: 3,
  });
  assert.equal(germany.drawCount, 2);

  const present = checkRommelInitiative(true, new ScriptedRandom([5, 6]));
  assert.equal(present.inGermany, false);
  assert.equal(present.axisRatingOverride, null);
  assert.throws(() => checkRommelInitiative(true, new ScriptedRandom([7, 1])), /1 to 6/);
});

test('initiative determination is deterministic across seeded RNG restore', () => {
  const firstRandom = new SeededRandom('initiative-replay');
  const first = determineInitiative(43, { axis: 6, commonwealth: 4 }, firstRandom);
  const checkpoint = firstRandom.getState();
  const expectedContinuation = determineInitiative(44, { axis: 6, commonwealth: 4 }, firstRandom);

  const restoredRandom = new SeededRandom(checkpoint);
  const restoredContinuation = determineInitiative(44, { axis: 6, commonwealth: 4 }, restoredRandom);
  assert.deepEqual(restoredContinuation, expectedContinuation);
  assert.deepEqual(
    determineInitiative(43, { axis: 6, commonwealth: 4 }, new SeededRandom('initiative-replay')),
    first,
  );
  assert.equal(checkpoint.drawCount, first.rounds.length * 2);
});

test('initiative helpers reject invalid ratings and dice', () => {
  assert.throws(() => determineInitiative(2, { axis: 0, commonwealth: 3 }, new ScriptedRandom([])), /positive safe integer/);
  assert.throws(() => determineInitiative(2, { axis: 1, commonwealth: 3 }, new ScriptedRandom([0, 1])), /1 to 6/);
  assert.throws(() => determineInitiative(112, { axis: 1, commonwealth: 3 }, new ScriptedRandom([])), /1 to 111/);
});
