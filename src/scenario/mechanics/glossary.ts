import { deepFreeze } from '../../engine/json.js';
import type { SourceReference } from '../campaign.js';

/**
 * Rule area 3.0 — Glossary and unit definitions (S1 PDF 5–7).
 *
 * All definition texts below are verbatim transcriptions of the printed rulebook:
 *   - Case 3.1  glossary terms (alphabetical, three columns) ......... S1 PDF 5
 *   - Case 3.21 unit categories ........................................ S1 PDF 5 (bottom of glossary col 3)
 *   - Case 3.22 barrage / air-attack target classes .................... S1 PDF 6 col 1 (intro sentence on PDF 5)
 *   - Case 3.23 combat units .......................................... S1 PDF 6
 *   - Case 3.3  headquarters units, Cases 3.31–3.36 ................. S1 PDF 6
 *   - Case 3.4  combat unit sub-categories ............................. S1 PDF 6
 *   - Case 3.5  unit characteristics .................................. S1 PDF 7 col 1
 *
 * These are canonical terminology data only; no engine mechanics are derived
 * from them yet. Printed grammar (including the parenthesized-strengths
 * sentence in 3.4 and "Reserve 1" in the Pinned entry) is transcribed as printed.
 */

export interface GlossaryTerm {
  id: string;
  term: string;
  abbreviation?: string;
  definition: string;
  ruleId: string;
  source: SourceReference;
}

export interface UnitCategory {
  id: string;
  name: string;
  note?: string;
  ruleId: string;
  source: SourceReference;
}

export interface AttackClass {
  id: string;
  name: string;
  definition: string;
  ruleId: string;
  source: SourceReference;
}

export interface HqRule {
  id: string;
  caseId: string;
  ruleId: string;
  text: string;
  source: SourceReference;
}

export interface CombatUnitSubcategory {
  id: string;
  name: string;
  text: string;
  ruleId: string;
  source: SourceReference;
}

export interface UnitCharacteristic {
  id: string;
  name: string;
  abbreviation?: string;
  definition: string;
  ruleId: string;
  source: SourceReference;
}

const SRC_3_1: SourceReference = { sourceId: 'S1', pdfPage: 5, reference: 'Case 3.1 glossary, Definitions of Terms (alphabetical, three columns)' };
const SRC_3_21: SourceReference = { sourceId: 'S1', pdfPage: 5, reference: 'Case 3.21 unit categories (bottom of glossary column 3)' };
const SRC_3_22_INTRO: SourceReference = { sourceId: 'S1', pdfPage: 5, reference: 'Case 3.22 intro sentence (bottom of PDF 5 column 3)' };
const SRC_3_22: SourceReference = { sourceId: 'S1', pdfPage: 6, reference: 'Case 3.22 barrage/air-attack classes and target-splitting note (column 1)' };
const SRC_3_23: SourceReference = { sourceId: 'S1', pdfPage: 6, reference: 'Case 3.23 combat units definition' };
const SRC_3_3: SourceReference = { sourceId: 'S1', pdfPage: 6, reference: 'Case 3.3 Headquarters Units intro and Cases 3.31–3.36' };
const SRC_3_4: SourceReference = { sourceId: 'S1', pdfPage: 6, reference: 'Case 3.4 Combat Units intro and 13 sub-category descriptions (columns 1–3)' };
const SRC_3_5: SourceReference = { sourceId: 'S1', pdfPage: 7, reference: 'Case 3.5 Unit Characteristics intro and 12 characteristics (column 1)' };

interface TermRow {
  id: string;
  term: string;
  abbreviation?: string;
  definition: string;
}

function term(row: TermRow): GlossaryTerm {
  const entry: GlossaryTerm = { id: row.id, term: row.term, definition: row.definition, ruleId: 'cna.3.1', source: SRC_3_1 };
  if (row.abbreviation !== undefined) entry.abbreviation = row.abbreviation;
  return entry;
}

/** Case 3.1 — glossary terms in printed (alphabetical) order. */
export const GLOSSARY_TERMS: readonly GlossaryTerm[] = deepFreeze([
  term({ id: 'actual-combat-value', term: 'Actual Combat Value', definition: 'All resolution of combat involves the use of Actual Points. Certain calculations of combat strengths involve first determining Raw Points and then converting these to Actual Points.' }),
  term({ id: 'air-facility', term: 'Air Facility', definition: 'An airplane base. There are four types. Airfields (large) and Air Landing Strips (small) are used by planes other than Flying Boats. Flying Boat Basins (large) and Flying Boat Alighting Areas (small) are used only by Flying Boats.' }),
  term({ id: 'armored-vehicle', term: 'Armored Vehicle', definition: 'Any fighting vehicle including tanks, tank destroyers, armored cars, and self-propelled artillery, but not half-tracks or motorcycles.' }),
  term({ id: 'assault', term: 'Assault', definition: 'Ground combat in which the combatants are visible to each other (as opposed to Barrage). A Probe is an Assault in which the attacker uses minimal forces. An Assault consists of two parts: Anti-Armor Combat (14.0), and then Close Assault Combat (15.0).' }),
  term({ id: 'assigned', term: 'Assigned', definition: 'A smaller unit is considered assigned to a larger (parent) unit if the smaller unit is in an organizational sense part of the parent unit. The number of smaller units which may be assigned to any one parent unit is limited; assignments of units (and their realignment) in CNA is more or less inflexible, depending upon the nationality in question. If a smaller unit is assigned to a parent unit, it is considered a constituent part of the parent unit, even if the parent unit is in one hex and the assigned unit is in another hex.' }),
  term({ id: 'attached', term: 'Attached', definition: 'A smaller unit is considered attached to a larger (parent) unit if both are in the same hex and the smaller unit is represented on the game map by the parent unit’s counter. Note: It is possible for a smaller unit to be either assigned or attached (not necessarily both) to a parent unit; it is possible for a smaller unit to be assigned to one parent unit and simultaneously attached to another.' }),
  term({ id: 'battle-group', term: 'Battle Group', definition: 'A Brigade-equivalent headquarters capable of attaching a wide variety of compositions of unit types.' }),
  term({ id: 'breakdown', term: 'Breakdown', definition: 'All types of vehicles, with minor exceptions, are subject to the possibility of being rendered unusable due to Breakdown (throwing a track, flat tire, busted axle, etc.). The probability of a vehicle breaking down is a function of its type and of the terrain and distance it is moved through.' }),
  term({ id: 'breaking-off', term: 'Breaking Off', definition: 'Units that are involved in combat become “locked together.” If the combat is relatively light, the units are considered In Contact; if the combat is heavy, they are considered Engaged. The act of disengaging from the enemy is termed Breaking Off.' }),
  term({ id: 'capability-point', term: 'Capability Point', definition: 'A measure of the relative time needed to perform an action. Each unit possesses a Capability Point Allowance indicating how much a unit can do in one Operations Stage.' }),
  term({ id: 'cohesion-level', term: 'Cohesion Level', definition: 'How combat effective the unit is at that point in time. The Cohesion Level is affected by acquiring Reorganization Points and Disorganization Points.' }),
  term({ id: 'combat-air-patrol', term: 'Combat Air Patrol (abbr. CAP)', abbreviation: 'CAP', definition: 'Offensive CAP involves searching for intruder aircraft. Defensive CAP involves escorting other Friendly aircraft.' }),
  term({ id: 'combat-unit', term: 'Combat Unit', definition: 'Any unit capable of engaging other units and/or aircraft in combat. Headquarters, Engineers and Dummy Tank Formations are considered combat units in certain situations.' }),
  term({ id: 'combined-arms-attack', term: 'Combined Arms Attack', definition: 'Tanks engaging in Close Assault must be supported by at least an equal number of infantry or the tank combat values are reduced. The tanks are considered performing a Combined Arms Attack.' }),
  term({ id: 'desert-raider', term: 'Desert Raider', definition: 'A company-size group of men in jeeps. It is a special “unit” capable of limited types of attacks and is normally permitted to be moved on the game-map unobserved by the opposing Player.' }),
  term({ id: 'efficiency-level', term: 'Efficiency Level', definition: 'A port’s ability to embark/disembark troops, equipment, and supplies and to withstand damage.' }),
  term({ id: 'engineering-capability', term: 'Engineering Capability', definition: 'A measure of the capability of a Headquarters to be used to construct/demolish various game items.' }),
  term({ id: 'gun', term: 'Gun', definition: 'Includes all types of Artillery, Anti-Tank and Anti-Aircraft units.' }),
  term({ id: 'headquarters', term: 'Headquarters (abbr. HQ)', abbreviation: 'HQ', definition: 'A unit which may be composed of independent subsidiary units (excluding Trucks) either represented by its counter or represented independently by separate counters.' }),
  term({ id: 'holding-off-barrage', term: 'Holding-Off Barrage', definition: 'A Barrage directed against an Enemy unit which negates the requirement that adjacent Friendly units execute a Close Assault against it.' }),
  term({ id: 'initiative', term: 'Initiative', definition: 'The Player (Axis or Allies) with Initiative decides which Player is the first Player in each of the three Operations Stages of that Game-Turn.' }),
  term({ id: 'involuntary-movement', term: 'Involuntary Movement', definition: 'What a unit that incurs a “Retreat” result from a Close Assault has to do (i.e., retreat).' }),
  term({ id: 'log-sheet', term: 'Log Sheet', definition: 'Piece of paper designed to ease recording of a specific type of information and/or status. Players may alter the Log Sheets to suit their purpose. The TOE Log Sheets are sheets of paper used to record the information pertinent to the Players’ various combat units.' }),
  term({ id: 'maneuver-element', term: 'Maneuver Element', definition: 'Those forces within a division (or brigade) normally involved in carrying out offensive operations against the enemy; i.e., the main ground combat units (tank and infantry).' }),
  term({ id: 'morale', term: 'Morale', definition: 'The ability and willingness of the men to fight. All combat units possess a Basic Morale Rating. Certain Commonwealth units begin with a lower Morale rating and may be Trained up to their Basic rating. Basic Morale may be exceeded by the unit being successful in battle.' }),
  term({ id: 'motorized-unit', term: 'Motorized Unit', definition: 'A unit whose movement is produced by wheeled and/or tracked vehicles. Certain units are always considered motorized and certain units may be motorized if “on foot,” or vice versa.' }),
  term({ id: 'organization-size', term: 'Organization-Size', definition: 'A measure of the unit’s organizational complexity and physical number of men and equipment present. Units are considered Division-, Brigade-, Battalion-, or Company-Equivalents (abbr. -Eq).' }),
  term({ id: 'organization-at-arrival-chart', term: 'Organization at Arrival Chart (Abbr. OA Chart)', abbreviation: 'OA Chart', definition: 'A chart which lists the date of arrival, original composition and strength of each unit involved in the game at its time of arrival.' }),
  term({ id: 'parent-unit', term: 'Parent Unit', definition: 'A counter representing a unit comprised of subsidiary units that may be represented by independent counters that could be moved about separately. A Parent Unit may itself belong to a Parent Unit.' }),
  term({ id: 'pinned', term: 'Pinned', definition: 'A possible result of Air Bombardment or Barrage. A Pinned unit may not voluntarily move for the remainder of that sub-Phase of the Movement and Combat Phase and may not engage in combat (as opposed to having its combat ratings reduced to zero). In addition, a unit of Player A pinned by Air Bombardment is placed in Reserve 1. Note that a unit pinned by Air Bombardment is affected for the entire first sub-Phase of the first Movement and Combat Phase of the Operations Stage (see Case 41.9).' }),
  term({ id: 'reaction', term: 'Reaction', definition: 'The ability of a unit to evade combat. Directly related to the motorization/mechanization effectiveness of that unit.' }),
  term({ id: 'readiness-aircraft', term: 'Readiness Aircraft', definition: 'The acts of Arming, Fueling and Refitting aircraft in order that they may fly and perform Missions.' }),
  term({ id: 'reinforcement', term: 'Reinforcement', definition: 'A unit that does not start on the game-map but arrives and is placed in play at some later point in time.' }),
  term({ id: 'replacement', term: 'Replacement', definition: 'An unspecified number of unassigned combat personnel used to recreate destroyed units or increase the effectiveness of existing units.' }),
  term({ id: 'sequential-dice-roll', term: 'Sequential Dice Roll', definition: 'A result in which the dice are read in such a manner as to produce results ranging from 11 through 66. The larger die yields the 10’s figure and the smaller die yields the 1’s figure.' }),
  term({ id: 'shell-unit', term: 'Shell Unit', definition: 'A combat unit that possesses a below minimum number of TOE Strength Points (see definition) and/or subsidiary units.' }),
  term({ id: 'squadron-ground-support-unit', term: 'Squadron Ground Support Unit (abbr. SGSU)', abbreviation: 'SGSU', definition: 'The headquarters and support unit for airplanes.' }),
  term({ id: 'stacking-point', term: 'Stacking Point', definition: 'The amount of tactical volume of ground space a unit requires or the amount of Road or Track space filled by a unit being moved along a Road or Track.' }),
  term({ id: 'supplies', term: 'Supplies', definition: 'Four types of consumables: Ammo, Fuel, Stores, and Water' }),
  term({ id: 'toe-strength-point', term: 'TOE Strength Point', definition: 'The number of men and/or vehicles and/or guns needed to produce a minimum of fighting effectiveness in CNA. Equivalent to approximately 100 men, 5 to 8 armored vehicles, 4 to 8 guns.' }),
  term({ id: 'unit', term: 'Unit', definition: 'A counter capable of expending Capability Points.' }),
  term({ id: 'upgrading', term: 'Upgrading', definition: 'Increasing a combat unit’s combat effectiveness.' }),
  term({ id: 'zone-of-control', term: 'Zone of Control (abbr. ZOC)', abbreviation: 'ZOC', definition: 'The area of effect surrounding certain units, extending at most the six immediately adjacent hexes. A ZOC requires opposing units to stop upon entering and attack Friendly adjacent units. (CNA uses a Rigid, Active ZOC system.)' }),
]);

/** Case 3.21 intro sentence (printed immediately before the category list). */
export const UNIT_CATEGORY_RULE_TEXT: string = 'Units are differentiated into the following categories: Infantry-Type, Tank-Type, Recce-Type, Artillery-Type, Anti-Tank-Type, Anti-aircraft-Type, Headquarters, Engineers, Tank Recovery Squadrons, Squadron Ground Support Units, Dummy Tank Formations, and Trucks. The counters comprising each type are indicated in the Counter Manifest (4.22) with the exception of Dummy Tank Formations, which do not possess a counter.';

interface CategoryRow {
  id: string;
  name: string;
  note?: string;
}

function category(row: CategoryRow): UnitCategory {
  const entry: UnitCategory = { id: row.id, name: row.name, ruleId: 'cna.3.21', source: SRC_3_21 };
  if (row.note !== undefined) entry.note = row.note;
  return entry;
}

/** Case 3.21 — the 12 unit categories, in printed order. */
export const UNIT_CATEGORIES: readonly UnitCategory[] = deepFreeze([
  category({ id: 'infantry-type', name: 'Infantry-Type' }),
  category({ id: 'tank-type', name: 'Tank-Type' }),
  category({ id: 'recce-type', name: 'Recce-Type' }),
  category({ id: 'artillery-type', name: 'Artillery-Type' }),
  category({ id: 'anti-tank-type', name: 'Anti-Tank-Type' }),
  category({ id: 'anti-aircraft-type', name: 'Anti-aircraft-Type' }),
  category({ id: 'headquarters', name: 'Headquarters' }),
  category({ id: 'engineers', name: 'Engineers' }),
  category({ id: 'tank-recovery-squadrons', name: 'Tank Recovery Squadrons' }),
  category({ id: 'squadron-ground-support-units', name: 'Squadron Ground Support Units' }),
  category({ id: 'dummy-tank-formations', name: 'Dummy Tank Formations', note: 'Do not possess a counter; the exception to the Counter Manifest (4.22) listing.' }),
  category({ id: 'trucks', name: 'Trucks' }),
]);

/** Case 3.22 intro sentence (printed at the bottom of PDF 5, column 3). */
export const ATTACK_CLASS_INTRO: string = 'For Barrage and aircraft attacks (Strafing and Bombardment) units are grouped into the following classes:';

/** Case 3.22 note printed below the four classes (target-splitting rule). */
export const ATTACK_CLASS_NOTE: string = 'Any Artillery or Anti-tank unit that is comprised of weapons (TOE Strength Points) with an Armor Protection Rating and of weapons without one are considered two units for target purposes.';

interface ClassRow {
  id: string;
  name: string;
  definition: string;
}

function attackClass(row: ClassRow): AttackClass {
  return { id: row.id, name: row.name, definition: row.definition, ruleId: 'cna.3.22', source: SRC_3_22 };
}

/** Case 3.22 — barrage / aircraft-attack target classes (PDF 6, column 1), in printed order. */
export const ATTACK_CLASSES: readonly AttackClass[] = deepFreeze([
  attackClass({ id: 'infantry-class', name: 'Infantry-class', definition: 'All Infantry-Type, Engineers, Headquarters possessing a defensive Close Assault Rating, but not possessing an Armor Protection Rating, SGSU, and Recce-Type that do not possess an Armor Protection Rating.' }),
  attackClass({ id: 'armor-class', name: 'Armor-class', definition: 'All Tank-Type, Dummy Tank Formations, Tank Recovery Squadrons, Headquarters possessing an Armor Protection Rating, Recce-Type possessing an Armor Protection Rating, and those Artillery- and Anti-tank-Type units possessing an Armor Protection Rating (SPA and Tank Destroyers).' }),
  attackClass({ id: 'gun-class', name: 'Gun-class', definition: 'All Artillery-Type, Anti-aircraft-Type and Anti-tank-Type units comprised of any TOE Strength Points not possessing an Armor Protection Rating, including HQs and infantry with Barrage capability.' }),
  attackClass({ id: 'truck-class', name: 'Truck-class', definition: 'All Trucks.' }),
]);

/** Case 3.23 — combat-unit definition. */
export const COMBAT_UNIT_DEFINITION: string = 'Combat units consist of all Infantry-Type, Tank-Type, Recce-Type, Artillery-Type, Anti-tank-Type, and Anti-aircraft-Type units. For certain determinations, such as Zone of Control, Reconnaissance, Barrage and Bombardment, certain non-combat units may be considered combat units.';

const COMBAT_UNIT_DEFINITION_SOURCE: SourceReference = SRC_3_23;

/** Case 3.3 intro sentence for Headquarters Units. */
export const HQ_UNITS_INTRO: string = 'HQ’s serve two functions: They act as command coordination for the individual units under them, and they also represent, when on the game-map, all of the units attached to that HQ.';

interface HqRow {
  id: string;
  caseId: string;
  text: string;
}

function hqRule(row: HqRow): HqRule {
  return { id: row.id, caseId: row.caseId, ruleId: `cna.${row.caseId}`, text: row.text, source: SRC_3_3 };
}

/** Cases 3.31–3.36 — Headquarters Unit rules (S1 PDF 6), in printed order. */
export const HQ_RULES: readonly HqRule[] = deepFreeze([
  hqRule({ id: '3.31', caseId: '3.31', text: 'HQ units represent all combat units, Trucks (and their Supplies), etc. attached to that counter. If any combat units are attached, the HQ counter itself is considered a combat unit, and fights with the combined strengths of all units in it.' }),
  hqRule({ id: '3.32', caseId: '3.32', text: 'An HQ (and for that matter, all Parent Units) have a CPA equal to the CPA of the ‘slowest’ unit attached to the HQ.' }),
  hqRule({ id: '3.33', caseId: '3.33', text: 'The Stacking Points printed on the HQ are those of a full complement of units. Thus a divisional HQ representing an entire division occupies 5 Stacking Points of space. The rules on unit Equivalents (see Case 9.2) discuss what happens if the division operates at less than full strength. If an HQ has no combat units attached it occupies zero Stacking Points and may use its parenthesized Ratings. It is no longer considered to be a combat unit and may not voluntarily attack.' }),
  hqRule({ id: '3.34', caseId: '3.34', text: 'Certain HQ units, mostly with the Italian Army, have artillery assigned to regimental HQ’s (guns directly under command of the HQ). These HQ’s may use their combat strengths, and losses for the guns are taken as regular losses. However, when all gun TOE Strength Points are eliminated, the HQ is not destroyed: it reverts to the status of a non-combat HQ.' }),
  hqRule({ id: '3.35', caseId: '3.35', text: 'Armored Division and Armored Brigade HQ units usually have a “platoon” of tanks assigned, as Players will note by the ratings of each such HQ. These tanks may not be used in combat unless the HQ has no combat units attached. Tanks assigned to HQ’s may not be transferred to combat units, regardless of the situation. If such an HQ loses its tanks, they should be replaced by the first available Tank Replacement Points. HQ’s with tanks attached are not subject to Breakdown.' }),
  hqRule({ id: '3.36', caseId: '3.36', text: 'An HQ unit that has no combat values, either with or without parenthesized, is captured instantly if it is in a hex without any combat units and an Enemy combat unit places the HQ in its Zone of Control. There is no Capability Point expenditure required for such a capture, and the HQ is treated as one Prisoner Point.' }),
]);

/** Case 3.4 intro paragraph for Combat Units. */
export const COMBAT_UNIT_TYPES_INTRO: string = 'CNA has a great variety of combat units — more than 25 different types, not including aircraft. Although the structure of the game is operational, flavor has been an attempt to inject a “tactical” flavor into the game by differentiating between the functions of the various units. However, players should keep in mind that this is an operational game, and that many purely tactical functions have been abstracted or ignored. Below is a brief resume of the various types of units, noting any exceptions. Some of the completely familiar units have been omitted.';

interface SubcategoryRow {
  id: string;
  name: string;
  text: string;
}

function subcategory(row: SubcategoryRow): CombatUnitSubcategory {
  return { id: row.id, name: row.name, text: row.text, ruleId: 'cna.3.4', source: SRC_3_4 };
}

/** Case 3.4 — the 13 named combat-unit sub-categories (S1 PDF 6), in printed order. */
export const COMBAT_UNIT_SUBCATEGORIES: readonly CombatUnitSubcategory[] = deepFreeze([
  subcategory({ id: 'motorized-infantry', name: 'Motorized Infantry', text: 'These are infantry units that are usually transported in Trucks. (The British often called their units Lorried infantry.) Motorized Infantry units must actually have Trucks in order to use their Motorized CPA (i.e., that of the Truck). Otherwise they are regular “foot” Infantry. Units that were usually motorized are so indicated on the units’ Characteristics Charts.' }),
  subcategory({ id: 'mechanized-infantry', name: 'Mechanized Infantry', text: 'Primarily, these units were not only motorized but also usually supplied with some Armored Cars, half-tracks, armored Personnel carriers, etc. Unless there is a terrible and total emergency, Mechanized Infantry should remain motorized at all times.' }),
  subcategory({ id: 'motorcycle-infantry-reconnaissance', name: 'Motorcycle Infantry/Reconnaissance', text: 'These are mostly Italian Bersaglieri mitraglieri (motorcycle) units (plus two German battalions of Kradschutzen). The equipment is the popular two-man cycle, plus a few jeeps, Armored Cars, etc. Weaponry was pretty good, with a high percentage of machineguns; thus their relatively high firepower. Cycles may not enter hexes prohibited to Light Trucks. Moreover, even though motorcycles are vehicles, they do not use Fuel nor do they suffer Breakdown.' }),
  subcategory({ id: 'heavy-weapons-units', name: 'Heavy Weapons Units', text: 'There are several of these units, such as the German Schwere-Infanterie-geschutz units. Equipment varied, but often included machineguns, mortars, some light artillery and anti-tank guns, perhaps a light AA battery. It varies from unit to unit.' }),
  subcategory({ id: 'garrison-infantry', name: 'Garrison Infantry', text: 'These units are virtually the sole property of the Italians — and they are usually welcome to them. Most Italian Garrison Infantry came from the GaF Settori di Copertura Regiments, comprised of over-age Italians living in Libya. Their training was minimal, their spirits low, their performance poor. However, units labeled as garrison units (with a G on the counter — and this includes all types of garrison units) stack free in the city or town which they were originally assigned to garrison. E.g., the 30th GaF infantry units have zero Stacking Points when in Bardia. There is one Commonwealth unit which is considered a Garrison: The Matruh Garrison. The OA Sheet gives specific instructions on this unit.' }),
  subcategory({ id: 'airborne-infantry', name: 'Airborne Infantry', text: 'These are treated as normal infantry, unless they are capable of being paradropped, which capability is listed on the Arrival Sheet for that unit. See Case 40.4.' }),
  subcategory({ id: 'armored-recce-armored-car-units', name: 'Armored Recce and Armored Car units', text: 'Recce units usually comprise light armored cars (Bren Carriers, Autob lindas, etc.), while the Armored Car units have some tanks (Stuarts, PzII’s, etc.) and heavier cars. The sole difference is the fact that Armored Car units are virtually light Tank Battalions. (The British considered Recce as infantry, but Armored Car as Armored units.) Recce and AC units have remarkable mobility and are best used to probe and freeze (Pin) small enemy formations.' }),
  subcategory({ id: 'artillery', name: 'Artillery', text: 'The Artillery units in the game comprise a wide variety of weapons, from 65mm Infantry guns up to 21cm German howitzers and British 5.5″ howitzers. Some of the minor guns have been ignored or combined into one “piece” with similar ratings. Italian mortar companies have been melded into the regimental HQ’s and ad hoc artillery units. Ratings for guns and howitzers were based on Range and Penetration effect, as well as rate of fire and type of shell. Unless stated otherwise on the Arrival Sheet, all Artillery has its own intrinsic (built-in) transport, transport which may never be stripped (unless you wish to abandon the guns). Artillery units use Fuel (when moving) as well as Water. However, they are not subject to Breakdown. Players will also note that certain Artillery units have more than one type of gun (e.g., the 221st Artillery Regt. of the German 90th Light Division). All guns belong to the same unit and they are treated as one unit.' }),
  subcategory({ id: 'self-propelled-artillery', name: 'Self-Propelled Artillery', text: 'These are guns mounted on Tank or quasi-tank chassis. They fire like guns and have Vulnerability Ratings, but they also may be destroyed by Anti-Tank Fire. Their advantage is in increased mobility and Assault value. SP Artillery consumes Fuel and Water and suffers Breakdown.' }),
  subcategory({ id: 'coastal-defense-guns', name: 'Coastal Defense Guns', text: 'These artillery units always have a CPA of 10 for combat purposes only, unless they have printed CPAs of greater than ten. They may not be moved unless Trucks are attached and assigned to that purpose. Guns with a ‘0’ (not ‘0+’) CPA are emplaced and may never be moved. Emplaced Guns do not possess a Vulnerability Rating and may be destroyed only by Barrage, Capture or Air Bombardment. Coastal Defense Artillery that is motorized is subject to Breakdown.' }),
  subcategory({ id: 'anti-tank-units', name: 'Anti-Tank Units', text: 'These have “guns” with the ability to pierce armor, thus destroying tanks and other armored units. There are certain TOE Strength Points, not specifically anti-tank, that also have this ability: British 25-pdrs., the famous German 88mm Flak units, Italian 75mm and 90mm AA/Flak units, etc. British Heavy Anti-aircraft units, with 3.7″ guns, theoretically had the capability to fire as anti-tank weapons. However, British doctrine was such that they were never (well, hardly ever) used in this role. (“If they were meant to be used as anti-tank guns they would have been called anti-tank guns.” Apocryphal, but true.) Unless self-propelled, anti-tank units are not armored.' }),
  subcategory({ id: 'anti-aircraft-flak-units', name: 'Anti-Aircraft/Flak Units', text: 'Of all the units in the game, AA/Flak units suffered the most liberties in terms of design. The myriad and voluminous AA/Flak batteries spread over Africa were often combined into larger regiments and battalions, making the historical battalions/regiments seem larger than they perhaps were. AA/Flak units comprise a fairly wide section of weapons: British 40mm, as well as the ill-used 3.7″s, German 20 and 88mm’s, plus Italian 20mm’s, 75’s and 90mm’s. Many of these guns had other tactical uses, apart from shooting down planes. Thus AA/Flak units are given a variety of ratings, most of them parenthesized. Some units, especially German 88’s, can be used in many roles. These decisions were not based on innate capabilities, but rather on tactical doctrine and actual usage.' }),
  subcategory({ id: 'parenthesized-strengths', name: 'Units with Parenthesized Strengths', text: 'Certain combat units — and certain non-combat units — have parenthesized Combat Ratings. These ratings may be used only if such a unit is in a hex not occupied by Friendly combat units with appropriate non-parenthesized ratings is attacked by Enemy units.' }),
]);

/** Case 3.5 intro paragraph for Unit Characteristics. */
export const UNIT_CHARACTERISTICS_INTRO: string = 'Each counter comprises a number of TOE Strength Points. The unit’s abilities are those of the TOE Strength Points comprising it (certain counters may exist if there are no TOE Strength Points in them; these possess only a Capability Point Allowance). The following is a brief explanation of the units’ characteristics:';

interface CharacteristicRow {
  id: string;
  name: string;
  abbreviation?: string;
  definition: string;
}

function characteristic(row: CharacteristicRow): UnitCharacteristic {
  const entry: UnitCharacteristic = { id: row.id, name: row.name, definition: row.definition, ruleId: 'cna.3.5', source: SRC_3_5 };
  if (row.abbreviation !== undefined) entry.abbreviation = row.abbreviation;
  return entry;
}

/** Case 3.5 — the 12 unit characteristics (S1 PDF 7, column 1), in printed order. */
export const UNIT_CHARACTERISTICS: readonly UnitCharacteristic[] = deepFreeze([
  characteristic({ id: 'cpa', name: 'Capability Point Allowance', abbreviation: 'CPA', definition: 'The unit’s ability to execute movement and combat, stated numerically.' }),
  characteristic({ id: 'barrage-rating', name: 'Barrage Rating', definition: 'A combat strength expressing the relative capability of that unit to inflict damage when firing as an artillery piece (i.e., indirect fire).' }),
  characteristic({ id: 'vulnerability', name: 'Vulnerability', definition: 'A numerical expression of a gun’s susceptibility to being destroyed or captured when in a Forward Position (see Case 12.1). It is based mostly on the gun’s range and tactical usage doctrine.' }),
  characteristic({ id: 'anti-armor-strength', name: 'Anti-armor Strength', definition: 'A numerical expression of a unit’s ability to destroy armored vehicles.' }),
  characteristic({ id: 'armor-protection-rating', name: 'Armor Protection Rating', definition: 'The ability of an armored vehicle to withstand enemy anti-armor fire. This is based on the vehicle’s armor thickness and excellence of construction.' }),
  characteristic({ id: 'offensive-close-assault-rating', name: 'Offensive Close Assault Rating', definition: 'The ability, stated numerically, of a unit to engage enemy forces in “hand-to-hand” (i.e., Close Assault) combat.' }),
  characteristic({ id: 'defensive-assault-rating', name: 'Defensive Assault Rating', definition: 'The ability, stated numerically, of a unit to defend against a Close Assault.' }),
  characteristic({ id: 'anti-aircraft-rating', name: 'Anti-aircraft Rating', definition: 'A numerical expression of a unit’s ability to shoot down aircraft (this ability occurs, aside from anti-aircraft units, only in a few headquarters, tanks, and other units).' }),
  characteristic({ id: 'maximum-toe-strength', name: 'Maximum TOE Strength', definition: 'This is, all things considered, the most important number on the sheet (see Case 4.46). It is the numerical expression of the manpower (for infantry), tank platoons (for armored units), or batteries (for guns) in that unit. The infantry manpower figures are based roughly on anywhere from 100 to 200 men, depending on the combat function of the individual and his use within the unit. The tank platoons are calculated in groups of five to eight vehicles. The gun batteries are calculated in groups of four guns.' }),
  characteristic({ id: 'basic-morale-rating', name: 'Basic Morale Rating', definition: 'A numerical (and somewhat subjective) expression of a unit’s training, combat experience, and esprit d’corps, on a scale of +3 (excellent) to −3 (armed rabble with minimal interest in anything harmful). Certain Commonwealth units must be Trained in order to reach their listed Basic Morale.' }),
  characteristic({ id: 'fuel-rate', name: 'Fuel Rate', definition: 'A simplified reduction of the vehicle’s miles per gallon efficiency.' }),
  characteristic({ id: 'breakdown-adjustment-rating', name: 'Breakdown Adjustment Rating', definition: 'An expression, stated numerically, of the general construction and ease of maintenance of a vehicle coupled with the level of mechanical competence of the unit performing the maintenance.' }),
]);

export function findGlossaryTerm(id: string): GlossaryTerm | undefined {
  return GLOSSARY_TERMS.find(entry => entry.id === id);
}

export function findUnitCategory(id: string): UnitCategory | undefined {
  return UNIT_CATEGORIES.find(entry => entry.id === id);
}

export function findAttackClass(id: string): AttackClass | undefined {
  return ATTACK_CLASSES.find(entry => entry.id === id);
}

export function findHqRule(id: string): HqRule | undefined {
  return HQ_RULES.find(entry => entry.id === id || entry.caseId === id);
}

export function findCombatUnitSubcategory(id: string): CombatUnitSubcategory | undefined {
  return COMBAT_UNIT_SUBCATEGORIES.find(entry => entry.id === id);
}

export function findUnitCharacteristic(id: string): UnitCharacteristic | undefined {
  return UNIT_CHARACTERISTICS.find(entry => entry.id === id);
}

interface CheckableEntry {
  id: string;
  ruleId: string;
  source: SourceReference;
  text: string;
  label: string;
}

function checkCollection(collectionName: string, entries: readonly CheckableEntry[], issues: string[]): void {
  const seenIds = new Set<string>();
  for (const entry of entries) {
    if (entry.id.trim() === '') {
      issues.push(`${collectionName}: entry with empty id`);
      continue;
    }
    if (seenIds.has(entry.id)) {
      issues.push(`${collectionName}: duplicate id '${entry.id}'`);
    }
    seenIds.add(entry.id);
    if (entry.text.trim() === '') {
      issues.push(`${collectionName} '${entry.id}': empty ${entry.label}`);
    }
    if (entry.source.sourceId !== 'S1') {
      issues.push(`${collectionName} '${entry.id}': sourceId must be 'S1' (glossary is S1-only), got '${entry.source.sourceId}'`);
    }
    if (entry.source.pdfPage < 5 || entry.source.pdfPage > 7) {
      issues.push(`${collectionName} '${entry.id}': pdfPage must be 5–7 for rule area 3.0, got ${entry.source.pdfPage}`);
    }
    if (entry.source.reference.trim() === '') {
      issues.push(`${collectionName} '${entry.id}': empty source reference`);
    }
    if (!entry.ruleId.startsWith('cna.3.')) {
      issues.push(`${collectionName} '${entry.id}': ruleId must start with 'cna.3.', got '${entry.ruleId}'`);
    }
  }
}

/** Structural validation of all 3.0 glossary/unit-definition data; returns a list of issues (empty when clean). */
export function findGlossaryDataIssues(): string[] {
  const issues: string[] = [];
  checkCollection('GLOSSARY_TERMS', GLOSSARY_TERMS.map(e => ({ id: e.id, ruleId: e.ruleId, source: e.source, text: `${e.term} ${e.definition}`, label: 'term/definition' })), issues);
  const seenTerms = new Set<string>();
  for (const entry of GLOSSARY_TERMS) {
    const key = entry.term.toLowerCase();
    if (seenTerms.has(key)) {
      issues.push(`GLOSSARY_TERMS: duplicate term '${entry.term}'`);
    }
    seenTerms.add(key);
  }
  checkCollection('UNIT_CATEGORIES', UNIT_CATEGORIES.map(e => ({ id: e.id, ruleId: e.ruleId, source: e.source, text: e.name, label: 'name' })), issues);
  checkCollection('ATTACK_CLASSES', ATTACK_CLASSES.map(e => ({ id: e.id, ruleId: e.ruleId, source: e.source, text: `${e.name} ${e.definition}`, label: 'name/definition' })), issues);
  checkCollection('HQ_RULES', HQ_RULES.map(e => ({ id: e.id, ruleId: e.ruleId, source: e.source, text: e.text, label: 'text' })), issues);
  checkCollection('COMBAT_UNIT_SUBCATEGORIES', COMBAT_UNIT_SUBCATEGORIES.map(e => ({ id: e.id, ruleId: e.ruleId, source: e.source, text: `${e.name} ${e.text}`, label: 'name/text' })), issues);
  checkCollection('UNIT_CHARACTERISTICS', UNIT_CHARACTERISTICS.map(e => ({ id: e.id, ruleId: e.ruleId, source: e.source, text: `${e.name} ${e.definition}`, label: 'name/definition' })), issues);
  if (COMBAT_UNIT_DEFINITION.trim() === '' || COMBAT_UNIT_DEFINITION_SOURCE.sourceId !== 'S1' || COMBAT_UNIT_DEFINITION_SOURCE.pdfPage !== 6) {
    issues.push('COMBAT_UNIT_DEFINITION: missing text or bad source (expected S1 PDF 6, Case 3.23)');
  }
  for (const [name, text, page] of [
    ['UNIT_CATEGORY_RULE_TEXT', UNIT_CATEGORY_RULE_TEXT, 5],
    ['ATTACK_CLASS_INTRO', ATTACK_CLASS_INTRO, 5],
    ['ATTACK_CLASS_NOTE', ATTACK_CLASS_NOTE, 6],
    ['HQ_UNITS_INTRO', HQ_UNITS_INTRO, 6],
    ['COMBAT_UNIT_TYPES_INTRO', COMBAT_UNIT_TYPES_INTRO, 6],
    ['UNIT_CHARACTERISTICS_INTRO', UNIT_CHARACTERISTICS_INTRO, 7],
  ] as const) {
    if (text.trim() === '') {
      issues.push(`${name}: empty intro text`);
    }
    if (page < 5 || page > 7) {
      issues.push(`${name}: pdfPage ${page} outside rule area 3.0 (S1 PDF 5–7)`);
    }
  }
  return issues;
}
