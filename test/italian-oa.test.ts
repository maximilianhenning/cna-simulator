import assert from 'node:assert/strict';
import test from 'node:test';

import {
  getItalianOaFormation,
  getOaUnitId,
  ITALIAN_OA_FORMATIONS,
  ITALIAN_OA_UNITS,
  validateItalianOaData,
} from '../src/index.js';

function findUnit(formationId: string, name: string) {
  const unit = getItalianOaFormation(formationId).units.find(candidate => candidate.name === name);
  assert.ok(unit, `missing ${formationId} ${name}`);
  return unit;
}

test('S4 4.44b OA addenda contain all 43 visually verified rows without validation issues', () => {
  assert.deepEqual(validateItalianOaData(), []);
  assert.equal(ITALIAN_OA_FORMATIONS.length, 3);
  assert.equal(ITALIAN_OA_UNITS.length, 43);
  assert.deepEqual(ITALIAN_OA_FORMATIONS.map(formation => formation.units.length), [14, 14, 15]);
  assert.equal(new Set(ITALIAN_OA_UNITS.map(unit => getOaUnitId(unit.formationId, unit.name))).size, 43);
  for (const formation of ITALIAN_OA_FORMATIONS) {
    assert.equal(formation.basicMorale, -1);
    assert.equal(formation.type, 'semi-motorized');
    assert.equal(formation.source.sourceId, 'S4');
  }
});

test('S4 page 3 Sirte OA rows use Operation Stage 3 of Game-Turn 10', () => {
  const formation = getItalianOaFormation('61-sirte');
  assert.equal(formation.source.pdfPage, 3);
  assert.equal(formation.units.length, 14);
  for (const unit of formation.units) {
    assert.deepEqual(unit.arrival, { kind: 'scheduled', operationStage: 3, turn: 10 });
    assert.equal(unit.source.pdfPage, 3);
  }
  assert.equal(findUnit('61-sirte', '61st Sirte Div HQ').counterAbbreviation, '61 Srt');
  assert.equal(findUnit('61-sirte', '61st Sirte Div HQ').idCode, 'b');
  assert.deepEqual(findUnit('61-sirte', 'I/69 Infantry Bn').toe, { kind: 'normal', code: 'N' });
});

test('S4 pages 3-4 Marmarica and Cirene rows begin deployed', () => {
  for (const formationId of ['62-marmarica', '63-cirene']) {
    const formation = getItalianOaFormation(formationId);
    for (const unit of formation.units) {
      assert.deepEqual(unit.arrival, { kind: 'deployed', code: 'D' });
    }
  }
  assert.equal(getItalianOaFormation('62-marmarica').source.pdfPage, 3);
  assert.equal(getItalianOaFormation('63-cirene').source.pdfPage, 4);
});

test('S4 artillery and anti-tank TOE values match the addenda tables', () => {
  assert.deepEqual(findUnit('61-sirte', '43rd Artillery Regt').toe, {
    kind: 'weapons',
    systems: [
      { weapon: '75/27 Gun', quantity: 6 },
      { weapon: '100/17 Howitzer', quantity: 3 },
      { weapon: 'Light AA', quantity: 6 },
    ],
  });
  assert.deepEqual(findUnit('62-marmarica', '44th Artillery Regt').toe, {
    kind: 'weapons',
    systems: [
      { weapon: '75/27 Gun', quantity: 6 },
      { weapon: '105/28 Gun', quantity: 3 },
      { weapon: 'Light AA', quantity: 3 },
    ],
  });
  assert.deepEqual(findUnit('63-cirene', '45th Artillery Regt').toe, {
    kind: 'weapons',
    systems: [
      { weapon: '75/18 Gun-Howitzer', quantity: 6 },
      { weapon: '100/17 Howitzer', quantity: 3 },
      { weapon: 'Light AA', quantity: 3 },
    ],
  });
  assert.deepEqual(findUnit('63-cirene', '63rd Anti-tank Coy').toe, {
    kind: 'weapons',
    systems: [{ weapon: '47/32 Gun', quantity: 2 }],
  });
});

test('S4 with S1 page 149 completes both attached Libyan tank battalions', () => {
  for (const [formationId, name] of [
    ['62-marmarica', 'LXII(L) Tank Bn'],
    ['63-cirene', 'LXIII(L) Tank Bn'],
  ] as const) {
    const unit = findUnit(formationId, name);
    assert.equal(unit.idCode, 'k');
    assert.equal(unit.parentFormationId, 'libyan-tank-command');
    assert.deepEqual(unit.toe, { kind: 'weapons', systems: [{ weapon: 'CV33', quantity: 9 }] });
    assert.equal(unit.source.sourceId, 'S4');
    assert.deepEqual(unit.additionalSources, [
      { sourceId: 'S1', pdfPage: 149, reference: 'Libyan Tank Command OA' },
    ]);
  }
});

test('OA IDs are stable, unique, and formation lookups fail clearly', () => {
  assert.equal(getOaUnitId('61-sirte', 'I/69 Infantry Bn'), '61-sirte:i-69-infantry-bn');
  assert.equal(getOaUnitId('62-marmarica', 'LXII(L) Tank Bn'), '62-marmarica:lxii-l-tank-bn');
  assert.throws(() => getItalianOaFormation('unknown'), /unknown Italian OA formation/);
  assert.throws(() => getOaUnitId('', 'Unit'), /requires/);
  assert.throws(() => {
    const formation = getItalianOaFormation('61-sirte') as { basicMorale: number };
    formation.basicMorale = 0;
  }, TypeError);
});
