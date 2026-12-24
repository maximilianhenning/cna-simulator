import assert from 'node:assert/strict';
import test from 'node:test';

import {
  determineWeather,
  findWeatherDataIssues,
  FOUL_WEATHER_LOCATION_TABLE,
  MAP_SECTIONS,
  seasonForGameTurn,
  SeededRandom,
  WEATHER_EXEMPT_AREAS,
  WEATHER_PROJECT_RULINGS,
  WEATHER_RULE_IDS,
  WEATHER_TABLE,
  weatherDieValue,
  weatherForDice,
  weatherForHex,
} from '../src/index.js';
import type { DieRoller, MapSection, Season, Weather } from '../src/index.js';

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

const normalMap = (): Record<MapSection, Weather> => ({
  A: 'normal',
  B: 'normal',
  C: 'normal',
  D: 'normal',
  E: 'normal',
});

test('S1 29.1 and S4 29.61 use actual season rows across every campaign boundary', () => {
  const expected: Readonly<Record<number, Season>> = {
    1: 'fall',
    12: 'fall',
    13: 'winter',
    24: 'winter',
    25: 'spring',
    36: 'spring',
    37: 'summer',
    48: 'summer',
    49: 'fall',
    60: 'fall',
    61: 'winter',
    72: 'winter',
    73: 'spring',
    84: 'spring',
    85: 'summer',
    96: 'summer',
    97: 'fall',
    108: 'fall',
    109: 'winter',
    110: 'winter',
    111: 'winter',
  };
  for (const [turn, season] of Object.entries(expected)) {
    assert.equal(seasonForGameTurn(Number(turn)), season, `turn ${turn}`);
  }
  assert.equal(WEATHER_TABLE.length, 4);
  assert.deepEqual(WEATHER_TABLE.find(row => row.season === 'summer')?.printedGameTurnRanges, [[13, 24], [61, 72], [109, 110]]);
  assert.equal(WEATHER_PROJECT_RULINGS['SI-007'].turn, 111);
  assert.equal(WEATHER_PROJECT_RULINGS['SI-007'].season, 'winter');
  assert.match(WEATHER_PROJECT_RULINGS['SI-007'].resolution, /not official errata/);
  assert.throws(() => seasonForGameTurn(0), /1 to 111/);
  assert.throws(() => seasonForGameTurn(112), /1 to 111/);
});

test('S1 29.61 Spring weather ranges include all exact boundaries', () => {
  const cases: ReadonlyArray<readonly [readonly number[], Weather]> = [
    [[1, 1], 'normal'],
    [[4, 2], 'normal'],
    [[4, 3], 'hot'],
    [[5, 5], 'hot'],
    [[5, 6], 'sandstorm'],
    [[6, 4], 'sandstorm'],
    [[6, 5], 'rainstorm'],
    [[6, 6], 'rainstorm'],
  ];
  for (const [dice, expected] of cases) {
    assert.equal(weatherForDice('spring', dice), expected, `dice ${dice}`);
  }
});

test('S1 29.61 Summer weather ranges have hot and sandstorm but no rainstorm', () => {
  assert.equal(weatherForDice('summer', [2, 3]), 'normal');
  assert.equal(weatherForDice('summer', [2, 4]), 'hot');
  assert.equal(weatherForDice('summer', [5, 5]), 'hot');
  assert.equal(weatherForDice('summer', [5, 6]), 'sandstorm');
  assert.equal(weatherForDice('summer', [6, 6]), 'sandstorm');
  for (let first = 1; first <= 6; first += 1) {
    for (let second = 1; second <= 6; second += 1) {
      assert.notEqual(weatherForDice('summer', [first, second]), 'rainstorm');
    }
  }
});

test('S1 29.61 Fall weather ranges include all exact boundaries', () => {
  assert.equal(weatherForDice('fall', [3, 5]), 'normal');
  assert.equal(weatherForDice('fall', [3, 6]), 'hot');
  assert.equal(weatherForDice('fall', [5, 4]), 'hot');
  assert.equal(weatherForDice('fall', [5, 5]), 'sandstorm');
  assert.equal(weatherForDice('fall', [6, 1]), 'sandstorm');
  assert.equal(weatherForDice('fall', [6, 2]), 'rainstorm');
  assert.equal(weatherForDice('fall', [6, 6]), 'rainstorm');
});

test('S1 29.61 Winter weather ranges have normal and rainstorm only', () => {
  assert.equal(weatherForDice('winter', [5, 2]), 'normal');
  assert.equal(weatherForDice('winter', [5, 3]), 'rainstorm');
  assert.equal(weatherForDice('winter', [6, 6]), 'rainstorm');
  for (let first = 1; first <= 6; first += 1) {
    for (let second = 1; second <= 6; second += 1) {
      const weather = weatherForDice('winter', [first, second]);
      assert.ok(weather === 'normal' || weather === 'rainstorm');
    }
  }
});

test('S1 29.1 reads the two weather dice sequentially and rejects invalid rolls', () => {
  assert.equal(weatherDieValue([5, 3]), 53);
  assert.equal(weatherDieValue([1, 6]), 16);
  assert.equal(weatherDieValue([6, 1]), 61);
  assert.throws(() => weatherDieValue([1]), /exactly two/);
  assert.throws(() => weatherDieValue([1, 2, 3]), /exactly two/);
  assert.throws(() => weatherDieValue([0, 1]), /1 to 6/);
  assert.throws(() => weatherDieValue([1, 7]), /1 to 6/);
  assert.throws(() => weatherDieValue([1.5, 2]), /1 to 6/);
});

test('S1 29.2 normal weather affects no map section and consumes two dice', () => {
  const random = new ScriptedRandom([3, 5]);
  const result = determineWeather(1, 1, random);
  assert.equal(result.season, 'fall');
  assert.equal(result.weatherDie, 35);
  assert.equal(result.weather, 'normal');
  assert.equal(result.locationDie, null);
  assert.deepEqual(result.foulWeatherMapSections, []);
  assert.deepEqual(result.mapWeather, normalMap());
  assert.deepEqual(result.projectRulingIds, []);
  assert.equal(random.drawCount, 2);
});

test('S1 29.31 hot weather affects every map section without a location die', () => {
  const random = new ScriptedRandom([3, 6]);
  const result = determineWeather(1, 2, random);
  assert.equal(result.weather, 'hot');
  assert.equal(result.locationDie, null);
  assert.deepEqual(result.mapWeather, { A: 'hot', B: 'hot', C: 'hot', D: 'hot', E: 'hot' });
  assert.equal(random.drawCount, 2);
});

test('S1 29.7 all six sandstorm location results affect only their printed map sections', () => {
  for (const location of FOUL_WEATHER_LOCATION_TABLE) {
    const random = new ScriptedRandom([5, 6, location.die]);
    const result = determineWeather(25, 3, random);
    const expected = normalMap();
    for (const section of location.mapSections) {
      expected[section] = 'sandstorm';
    }
    assert.equal(result.weather, 'sandstorm');
    assert.equal(result.locationDie, location.die);
    assert.deepEqual(result.foulWeatherMapSections, location.mapSections);
    assert.deepEqual(result.mapWeather, expected);
    assert.equal(random.drawCount, 3);
  }
});

test('S1 29.5 rainstorm uses the same location table and leaves other sections normal', () => {
  const random = new ScriptedRandom([5, 3, 2]);
  const result = determineWeather(13, 1, random);
  assert.equal(result.season, 'winter');
  assert.equal(result.weather, 'rainstorm');
  assert.equal(result.locationDie, 2);
  assert.deepEqual(result.foulWeatherMapSections, ['C', 'D']);
  assert.deepEqual(result.mapWeather, { A: 'normal', B: 'normal', C: 'rainstorm', D: 'rainstorm', E: 'normal' });
  assert.equal(random.drawCount, 3);
});

test('S1 29.41, 29.46 and 29.52 apply delta and Mediterranean exceptions by weather type', () => {
  assert.equal(weatherForHex('sandstorm', { mapSection: 'E', nileDelta: true, mediterranean: false }), 'normal');
  assert.equal(weatherForHex('sandstorm', { mapSection: 'C', nileDelta: false, mediterranean: true }), 'normal');
  assert.equal(weatherForHex('sandstorm', { mapSection: 'C', nileDelta: false, mediterranean: false }), 'sandstorm');
  assert.equal(weatherForHex('rainstorm', { mapSection: 'C', nileDelta: false, mediterranean: true }), 'rainstorm');
  assert.equal(weatherForHex('hot', { mapSection: 'E', nileDelta: true, mediterranean: false }), 'hot');
  assert.throws(
    () => weatherForHex('sandstorm', { mapSection: 'D', nileDelta: true, mediterranean: false }),
    /must be on Game-Map E/,
  );
});

test('S1 29.1 exempts the named off-map areas while map weather remains A-E', () => {
  assert.deepEqual(WEATHER_EXEMPT_AREAS, ['malta', 'italy', 'sicily', 'crete', 'tunisia-tripoli']);
  assert.deepEqual(MAP_SECTIONS, ['A', 'B', 'C', 'D', 'E']);
});

test('SI-007 final Game-Turn 111 uses Winter and carries its project ruling ID', () => {
  const result = determineWeather(111, 3, new ScriptedRandom([1, 1]));
  assert.equal(result.season, 'winter');
  assert.equal(result.weather, 'normal');
  assert.deepEqual(result.projectRulingIds, ['SI-007']);
});

test('weather determination is deterministic across seeded RNG restore', () => {
  const firstRandom = new SeededRandom('weather-replay');
  const first = determineWeather(25, 1, firstRandom);
  const checkpoint = firstRandom.getState();
  const expectedContinuation = determineWeather(25, 2, firstRandom);

  const restoredRandom = new SeededRandom(checkpoint);
  const restoredContinuation = determineWeather(25, 2, restoredRandom);
  assert.deepEqual(restoredContinuation, expectedContinuation);
  assert.deepEqual(determineWeather(25, 1, new SeededRandom('weather-replay')), first);
  assert.equal(checkpoint.drawCount, first.locationDie === null ? 2 : 3);
});

test('weather table validation covers every valid two-die result and all location dice', () => {
  assert.deepEqual(findWeatherDataIssues(), []);
  assert.deepEqual(WEATHER_RULE_IDS, {
    determination: 'cna.29.1',
    table: 'cna.29.61',
    location: 'cna.29.7',
    hotAllMaps: 'cna.29.31',
    sandstormDelta: 'cna.29.41',
    sandstormMediterranean: 'cna.29.46',
    rainstormMediterranean: 'cna.29.52',
  });
  assert.throws(() => determineWeather(1, 4 as 1, new ScriptedRandom([1, 1])), /Operations Stage/);
  assert.throws(() => determineWeather(112, 1, new ScriptedRandom([1, 1])), /1 to 111/);
  assert.throws(() => determineWeather(1, 1, new ScriptedRandom([1, 0])), /1 to 6/);
});
