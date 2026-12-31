import assert from 'node:assert/strict';
import test from 'node:test';

import {
  GLOSSARY_TERMS,
  UNIT_CATEGORIES,
  UNIT_CATEGORY_RULE_TEXT,
  ATTACK_CLASSES,
  ATTACK_CLASS_INTRO,
  ATTACK_CLASS_NOTE,
  COMBAT_UNIT_DEFINITION,
  HQ_UNITS_INTRO,
  HQ_RULES,
  COMBAT_UNIT_TYPES_INTRO,
  COMBAT_UNIT_SUBCATEGORIES,
  UNIT_CHARACTERISTICS_INTRO,
  UNIT_CHARACTERISTICS,
  findGlossaryTerm,
  findUnitCategory,
  findAttackClass,
  findHqRule,
  findCombatUnitSubcategory,
  findUnitCharacteristic,
  findGlossaryDataIssues,
} from '../../src/index.js';

// Golden vector: the 43 glossary terms in printed (alphabetical, three-column) order — S1 PDF 5, Case 3.1.
const PRINTED_TERM_ORDER = [
  'Actual Combat Value',
  'Air Facility',
  'Armored Vehicle',
  'Assault',
  'Assigned',
  'Attached',
  'Battle Group',
  'Breakdown',
  'Breaking Off',
  'Capability Point',
  'Cohesion Level',
  'Combat Air Patrol (abbr. CAP)',
  'Combat Unit',
  'Combined Arms Attack',
  'Desert Raider',
  'Efficiency Level',
  'Engineering Capability',
  'Gun',
  'Headquarters (abbr. HQ)',
  'Holding-Off Barrage',
  'Initiative',
  'Involuntary Movement',
  'Log Sheet',
  'Maneuver Element',
  'Morale',
  'Motorized Unit',
  'Organization-Size',
  'Organization at Arrival Chart (Abbr. OA Chart)',
  'Parent Unit',
  'Pinned',
  'Reaction',
  'Readiness Aircraft',
  'Reinforcement',
  'Replacement',
  'Sequential Dice Roll',
  'Shell Unit',
  'Squadron Ground Support Unit (abbr. SGSU)',
  'Stacking Point',
  'Supplies',
  'TOE Strength Point',
  'Unit',
  'Upgrading',
  'Zone of Control (abbr. ZOC)',
];

test('glossary 3.1: 43 terms in printed order (S1 PDF 5)', () => {
  assert.equal(GLOSSARY_TERMS.length, 43);
  assert.deepEqual(GLOSSARY_TERMS.map(entry => entry.term), PRINTED_TERM_ORDER);
});

test('glossary 3.1: every term carries S1 PDF 5 source and rule id cna.3.1', () => {
  for (const entry of GLOSSARY_TERMS) {
    assert.equal(entry.source.sourceId, 'S1');
    assert.equal(entry.source.pdfPage, 5);
    assert.match(entry.source.reference, /3\.1/);
    assert.equal(entry.ruleId, 'cna.3.1');
    assert.ok(entry.definition.length > 0);
  }
});

test('glossary 3.1: printed abbreviations CAP, HQ, OA Chart, SGSU, ZOC', () => {
  assert.equal(findGlossaryTerm('combat-air-patrol')?.abbreviation, 'CAP');
  assert.equal(findGlossaryTerm('headquarters')?.abbreviation, 'HQ');
  assert.equal(findGlossaryTerm('organization-at-arrival-chart')?.abbreviation, 'OA Chart');
  assert.equal(findGlossaryTerm('squadron-ground-support-unit')?.abbreviation, 'SGSU');
  assert.equal(findGlossaryTerm('zone-of-control')?.abbreviation, 'ZOC');
});

test('glossary 3.1: verbatim spot checks against S1 PDF 5', () => {
  assert.equal(
    findGlossaryTerm('combat-unit')?.definition,
    'Any unit capable of engaging other units and/or aircraft in combat. Headquarters, Engineers and Dummy Tank Formations are considered combat units in certain situations.',
  );
  assert.ok(findGlossaryTerm('zone-of-control')?.definition.includes('(CNA uses a Rigid, Active ZOC system.)'));
  assert.ok(findGlossaryTerm('assault')?.definition.includes('Anti-Armor Combat (14.0)'));
  assert.ok(findGlossaryTerm('sequential-dice-roll')?.definition.includes('11 through 66'));
  assert.equal(findGlossaryTerm('supplies')?.definition, 'Four types of consumables: Ammo, Fuel, Stores, and Water');
  assert.ok(findGlossaryTerm('toe-strength-point')?.definition.includes('approximately 100 men, 5 to 8 armored vehicles, 4 to 8 guns'));
});

test('glossary 3.21: 12 unit categories, dummy tank formations have no counter (S1 PDF 5)', () => {
  assert.equal(UNIT_CATEGORIES.length, 12);
  assert.deepEqual(
    UNIT_CATEGORIES.map(entry => entry.id),
    [
      'infantry-type',
      'tank-type',
      'recce-type',
      'artillery-type',
      'anti-tank-type',
      'anti-aircraft-type',
      'headquarters',
      'engineers',
      'tank-recovery-squadrons',
      'squadron-ground-support-units',
      'dummy-tank-formations',
      'trucks',
    ],
  );
  for (const entry of UNIT_CATEGORIES) {
    assert.equal(entry.source.sourceId, 'S1');
    assert.equal(entry.source.pdfPage, 5);
    assert.equal(entry.ruleId, 'cna.3.21');
  }
  assert.match(UNIT_CATEGORY_RULE_TEXT, /Counter Manifest \(4\.22\)/);
  assert.match(findUnitCategory('dummy-tank-formations')?.note ?? '', /do not possess a counter/i);
});

test('glossary 3.22: four attack classes plus target-splitting note (S1 PDF 6)', () => {
  assert.equal(ATTACK_CLASSES.length, 4);
  assert.deepEqual(ATTACK_CLASSES.map(entry => entry.id), ['infantry-class', 'armor-class', 'gun-class', 'truck-class']);
  for (const entry of ATTACK_CLASSES) {
    assert.equal(entry.source.sourceId, 'S1');
    assert.equal(entry.source.pdfPage, 6);
    assert.equal(entry.ruleId, 'cna.3.22');
  }
  assert.equal(findAttackClass('truck-class')?.definition, 'All Trucks.');
  assert.ok(findAttackClass('armor-class')?.definition.includes('SPA and Tank Destroyers'));
  assert.match(ATTACK_CLASS_INTRO, /Strafing and Bombardment/);
  assert.match(ATTACK_CLASS_NOTE, /considered two units for target purposes/);
});

test('glossary 3.23: combat unit definition (S1 PDF 6)', () => {
  assert.ok(COMBAT_UNIT_DEFINITION.startsWith('Combat units consist of all Infantry-Type, Tank-Type, Recce-Type, Artillery-Type, Anti-tank-Type, and Anti-aircraft-Type units.'));
  assert.ok(COMBAT_UNIT_DEFINITION.includes('certain non-combat units may be considered combat units'));
});

test('glossary 3.3: HQ intro and six cases 3.31–3.36 (S1 PDF 6)', () => {
  assert.equal(HQ_RULES.length, 6);
  assert.deepEqual(HQ_RULES.map(entry => entry.caseId), ['3.31', '3.32', '3.33', '3.34', '3.35', '3.36']);
  assert.deepEqual(HQ_RULES.map(entry => entry.ruleId), ['cna.3.31', 'cna.3.32', 'cna.3.33', 'cna.3.34', 'cna.3.35', 'cna.3.36']);
  for (const entry of HQ_RULES) {
    assert.equal(entry.source.sourceId, 'S1');
    assert.equal(entry.source.pdfPage, 6);
  }
  assert.match(HQ_UNITS_INTRO, /command coordination/);
  assert.ok(findHqRule('3.36')?.text.includes('treated as one Prisoner Point'));
  assert.ok(findHqRule('3.32')?.text.includes('‘slowest’ unit attached to the HQ'));
  assert.equal(findHqRule('3.31'), HQ_RULES[0]); // finder also accepts the case id
});

test('glossary 3.4: intro and 13 combat-unit sub-categories (S1 PDF 6)', () => {
  assert.equal(COMBAT_UNIT_SUBCATEGORIES.length, 13);
  assert.deepEqual(
    COMBAT_UNIT_SUBCATEGORIES.map(entry => entry.id),
    [
      'motorized-infantry',
      'mechanized-infantry',
      'motorcycle-infantry-reconnaissance',
      'heavy-weapons-units',
      'garrison-infantry',
      'airborne-infantry',
      'armored-recce-armored-car-units',
      'artillery',
      'self-propelled-artillery',
      'coastal-defense-guns',
      'anti-tank-units',
      'anti-aircraft-flak-units',
      'parenthesized-strengths',
    ],
  );
  for (const entry of COMBAT_UNIT_SUBCATEGORIES) {
    assert.equal(entry.source.sourceId, 'S1');
    assert.equal(entry.source.pdfPage, 6);
    assert.equal(entry.ruleId, 'cna.3.4');
  }
  assert.match(COMBAT_UNIT_TYPES_INTRO, /more than 25 different types/);
  assert.ok(findCombatUnitSubcategory('artillery')?.text.includes('not subject to Breakdown'));
  assert.ok(findCombatUnitSubcategory('coastal-defense-guns')?.text.includes('emplaced and may never be moved'));
  // Printed grammar of the parenthesized-strengths entry is transcribed as printed.
  assert.ok(findCombatUnitSubcategory('parenthesized-strengths')?.text.includes('appropriate non-parenthesized ratings is attacked by Enemy units'));
});

test('glossary 3.5: intro and 12 unit characteristics (S1 PDF 7)', () => {
  assert.equal(UNIT_CHARACTERISTICS.length, 12);
  assert.deepEqual(
    UNIT_CHARACTERISTICS.map(entry => entry.id),
    [
      'cpa',
      'barrage-rating',
      'vulnerability',
      'anti-armor-strength',
      'armor-protection-rating',
      'offensive-close-assault-rating',
      'defensive-assault-rating',
      'anti-aircraft-rating',
      'maximum-toe-strength',
      'basic-morale-rating',
      'fuel-rate',
      'breakdown-adjustment-rating',
    ],
  );
  for (const entry of UNIT_CHARACTERISTICS) {
    assert.equal(entry.source.sourceId, 'S1');
    assert.equal(entry.source.pdfPage, 7);
    assert.equal(entry.ruleId, 'cna.3.5');
  }
  assert.equal(findUnitCharacteristic('cpa')?.abbreviation, 'CPA');
  assert.ok(UNIT_CHARACTERISTICS_INTRO.includes('only a Capability Point Allowance'));
  assert.ok(findUnitCharacteristic('basic-morale-rating')?.definition.includes('armed rabble with minimal interest in anything harmful'));
  assert.ok(findUnitCharacteristic('basic-morale-rating')?.definition.includes('+3 (excellent)'));
  assert.ok(findUnitCharacteristic('maximum-toe-strength')?.definition.includes('Case 4.46'));
});

test('glossary finders: unknown ids return undefined', () => {
  assert.equal(findGlossaryTerm('no-such-term'), undefined);
  assert.equal(findUnitCategory('no-such-category'), undefined);
  assert.equal(findAttackClass('no-such-class'), undefined);
  assert.equal(findHqRule('3.99'), undefined);
  assert.equal(findCombatUnitSubcategory('no-such-subcategory'), undefined);
  assert.equal(findUnitCharacteristic('no-such-characteristic'), undefined);
});

test('glossary data is frozen', () => {
  assert.ok(Object.isFrozen(GLOSSARY_TERMS));
  assert.ok(Object.isFrozen(GLOSSARY_TERMS[0]));
  assert.ok(Object.isFrozen(UNIT_CATEGORIES));
  assert.ok(Object.isFrozen(ATTACK_CLASSES));
  assert.ok(Object.isFrozen(HQ_RULES));
  assert.ok(Object.isFrozen(COMBAT_UNIT_SUBCATEGORIES));
  assert.ok(Object.isFrozen(UNIT_CHARACTERISTICS));
});

test('findGlossaryDataIssues returns no issues for the transcribed data', () => {
  assert.deepEqual(findGlossaryDataIssues(), []);
});
