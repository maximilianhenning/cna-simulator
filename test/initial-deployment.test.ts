import assert from 'node:assert/strict';
import test from 'node:test';

import {
  AXIS_AUTOBLINDA_CHOICE,
  CW_BROKEN_DOWN_VEHICLES,
  findInitialDeploymentDataIssues,
  getDeploymentGroup,
  getDeploymentUnitId,
  INITIAL_DEPLOYMENT_GROUPS,
} from '../src/index.js';

test('S1 60.31/60.41 contains 41 deployment groups with no unresolved data issues', () => {
  assert.equal(INITIAL_DEPLOYMENT_GROUPS.length, 41);
  assert.equal(INITIAL_DEPLOYMENT_GROUPS.filter(group => group.side === 'axis').length, 26);
  assert.equal(INITIAL_DEPLOYMENT_GROUPS.filter(group => group.side === 'commonwealth').length, 15);
  assert.deepEqual(findInitialDeploymentDataIssues(), []);
  for (const group of INITIAL_DEPLOYMENT_GROUPS) {
    assert.equal(group.source.pdfPage, 78);
    assert.ok(Object.values(group.trucks).every(value => Number.isSafeInteger(value) && value >= 0));
  }
});

test('SI-006 uses one 4/1AR under XXVI Cp and one XXI Cp while preserving printed entries', () => {
  const group = getDeploymentGroup('axis:anywhere-libya');
  assert.deepEqual(group.printedEntries, ['1/1AR', '2/1AR', '3/1AR', '4/1AR', 'XXI Cp', 'XXVI Cp 4/1AR', 'XXI Cp (Ar)']);
  assert.deepEqual(group.units.map(unit => unit.label), ['1/1AR', '2/1AR', '3/1AR', '4/1AR', 'XXI Cp', 'XXVI Cp']);
  assert.equal(group.units.filter(unit => unit.label === '4/1AR').length, 1);
  assert.equal(group.units.filter(unit => unit.label === 'XXI Cp').length, 1);
  assert.equal(group.units.find(unit => unit.label === '4/1AR')?.parentUnitLabel, 'XXVI Cp');
  assert.match(group.resolution ?? '', /user-directed/);
  assert.match(group.resolution ?? '', /not official errata/);
});

test('zoomed source reading and OA cross-references preserve Axis deployment identities', () => {
  assert.deepEqual(getDeploymentGroup('axis:c4020').location.hexes, ['C4020']);
  assert.equal(getDeploymentGroup('axis:c4120').units[0]?.canonicalRef, '63-cirene:division');
  const marmarica = getDeploymentGroup('axis:c3918').units[0];
  assert.equal(marmarica?.label, '62 Marmarcia Div');
  assert.equal(marmarica?.canonicalRef, '62-marmarica:division');
  const mapAB = getDeploymentGroup('axis:maps-a-b');
  assert.deepEqual(mapAB.location.mapSections, ['A', 'B']);
  assert.equal(mapAB.units[0]?.label, 'XVIII Lib');
  assert.equal(mapAB.units[1]?.label, 'XXXII Lib');
  assert.equal(mapAB.units[1]?.additionalSources[0]?.pdfPage, 158);
});

test('Benghazi deployment preserves printed B4827 but uses the A4827 project ruling', () => {
  const group = getDeploymentGroup('axis:benghazi');
  assert.equal(group.printedLocation, 'Benghazi (B4827)');
  assert.deepEqual(group.location.hexes, ['A4827']);
  assert.match(group.location.resolution ?? '', /SI-001/);
  assert.match(group.location.resolution ?? '', /not official errata/);
});

test('first-line truck values and location radius match the deployment rows', () => {
  assert.deepEqual(getDeploymentGroup('axis:c4218').trucks, { light: 10, medium: 25, heavy: 10 });
  assert.deepEqual(getDeploymentGroup('axis:c4120').trucks, { light: 0, medium: 45, heavy: 5 });
  assert.deepEqual(getDeploymentGroup('cw:c3721').trucks, { light: 5, medium: 5, heavy: 0 });
  assert.deepEqual(getDeploymentGroup('cw:d3714').trucks, { light: 5, medium: 15, heavy: 5 });
  assert.deepEqual(getDeploymentGroup('cw:alexandria').trucks, { light: 10, medium: 15, heavy: 5 });
  assert.equal(getDeploymentGroup('axis:within-3-c0716').locationRadius, 3);
  assert.equal(getDeploymentGroup('axis:c4218').locationRadius, null);
});

test('S4 4.44b adds Buffs and Hampshires to Matruh Garrison with sources', () => {
  const units = getDeploymentGroup('cw:d3714').units;
  const buffs = units.find(unit => unit.label === '1st Buffs');
  const hampshires = units.find(unit => unit.label === '1st Hampshires');
  assert.ok(buffs);
  assert.ok(hampshires);
  assert.equal(buffs.canonicalRef, 'commonwealth:1st-buffs');
  assert.equal(hampshires.canonicalRef, 'commonwealth:1st-hampshires');
  assert.deepEqual(buffs.additionalSources, [{ sourceId: 'S4', pdfPage: 1, reference: '4.44b' }]);
  assert.deepEqual(hampshires.additionalSources, [{ sourceId: 'S4', pdfPage: 1, reference: '4.44b' }]);
});

test('S1 60.31 Autoblinda choice and 60.41 broken-down vehicles are structured', () => {
  assert.equal(AXIS_AUTOBLINDA_CHOICE.points, 2);
  assert.equal(AXIS_AUTOBLINDA_CHOICE.weapon, 'Autoblinda 40');
  assert.equal(AXIS_AUTOBLINDA_CHOICE.idCode, 'ww');
  assert.equal(AXIS_AUTOBLINDA_CHOICE.choices.length, 2);
  assert.equal(AXIS_AUTOBLINDA_CHOICE.attachmentIgnoresCompositionRestrictions, true);
  assert.equal(AXIS_AUTOBLINDA_CHOICE.replacementsTrainedAndFueled, true);
  assert.equal(CW_BROKEN_DOWN_VEHICLES.location, 'Alexandria');
  assert.deepEqual(CW_BROKEN_DOWN_VEHICLES.vehicles, [
    { type: 'A9 Cruiser', toePoints: 2 },
    { type: 'A10 Cruiser', toePoints: 1 },
  ]);
});

test('deployment IDs are stable and unknown groups fail clearly', () => {
  assert.equal(getDeploymentUnitId('axis:c4020', '1 Libyan Div'), 'axis:c4020:1-libyan-div');
  assert.equal(getDeploymentUnitId('cw:c4131', '2nd Scots Guards'), 'cw:c4131:2nd-scots-guards');
  assert.throws(() => getDeploymentGroup('unknown'), /unknown deployment group/);
  assert.throws(() => getDeploymentUnitId('', 'Unit'), /requires/);
  assert.throws(() => {
    const group = getDeploymentGroup('axis:c4020') as { printedLocation: string };
    group.printedLocation = 'Changed';
  }, TypeError);
});
