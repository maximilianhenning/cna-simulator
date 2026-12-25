# Rules coverage and traceability

## Status

**The simulator is incomplete and the official campaign is not yet playable.** Deterministic engine primitives, synthetic-tested checkpoints/replay, generic autonomous/batch infrastructure, and isolated canonical data/helpers exist. The official setup, complete campaign mechanics, canonical CNA AI policies, and full-game validation have not been implemented. Source decisions and any remaining blockers are tracked in [source-issues.md](source-issues.md). The generic `src/ai/*` runner and reports are tested only with synthetic modules and are not canonical rules coverage or balance evidence.

Current canonical fragments, none of which constitutes a playable scenario:

- `src/scenario/convoys.ts`: S1 Cases 56.4–56.5 data and capacity calculation; tests in `test/campaign-rules.test.ts`.
- `src/scenario/campaign.ts`: S1 Cases 60.6–60.7 modifiers and 64.2–64.3, 64.73–64.76 data/pure helpers; tests in `test/campaign-rules.test.ts`. Supply-line evaluation and engine termination are not implemented.
- `src/scenario/cohesion.ts`: S1 Cases 6.11–6.16, 6.21–6.24, 6.26–6.27 and 15.87–15.88 pure CPA/cohesion helpers, with S4’s surrender clarification; tests in `test/cohesion.test.ts`, including official Examples 6.14, 6.22, and 6.27. SI-008 is resolved by recorded user ruling. Motorization, morale, nested formation aggregation, ammunition surrender, and engine state transitions are not implemented.
- `src/scenario/cp-costs.ts`: all 36 S1 Case 6.3 printed cost rows normalized into 37 records, related case references, supply-dump rounding, defender rebate, and airdrop overlay helpers; tests in `test/cp-costs.test.ts`. SI-009 and SI-010 are independent project decisions after unsuccessful community-consensus searches, not official errata. Complete TEC evaluation, commando choice selection, fractional CP state, and full action integration are not implemented.
- `src/scenario/sequence.ts`: 64 source-linked nodes covering the combined S1 Sections 33/48 campaign sequence, including all stages, phases, segments, steps, any-order organization, Player B repeats, and movement/combat cycles; tests in `test/sequence.test.ts`. SI-011 selects the stricter no-combat patrol condition as a project decision. This is sequence data only; engine transitions and legal actions are not implemented.
- `src/scenario/terrain.ts`: all 27 S1 Case 8.37 Terrain Effects Chart rows and 13 note references, S4 track-cost and Major City/Swamp footnote overlays, major-city fortification levels, and track/minefield entry-cost helpers; tests in `test/terrain.test.ts`. SI-012 selects the Case 26.24 engineer minefield rates as an independent project decision after no community consensus was found, not as official errata. This is chart data and isolated helpers only; movement, stacking enforcement, breakdown checks, combat resolution, and minefield mechanics are not implemented.
- `src/scenario/initiative.ts`: S1 Cases 7.11–7.16, chart 7.2, the Section 60 first-turn modifier, and the Section 31 Rommel initiative check; tests in `test/initiative.test.ts`, including the official Case 7.14 example. This is not yet connected to a CNA rules module.
- `src/scenario/weather.ts`: S1/S4 Cases 29.1 and 29.61 season/weather determination, chart 29.7 locations, and the Case 29.41/29.46/29.52 delta and Mediterranean exceptions; tests in `test/weather.test.ts`. SI-007 is resolved by recorded user ruling. Hot-weather supply losses, movement, construction, breakdown, aviation, well, wadi, river, and delta movement effects are not implemented.
- `src/scenario/italian-oa.ts`: 43 visually verified S4/S1 OA rows for Sirte, Marmarica, and Cirene; tests in `test/italian-oa.test.ts`. Formation mechanics are not implemented.
- `src/scenario/italian-characteristics.ts`: five S1 chart rows (`b`, `u`, `bb`, `aaa`, `bbb`) cross-checked between PDF 136 and PDF 169–170, plus resolution of all 29 normal-TOE OA units; tests in `test/italian-characteristics.test.ts`. The remaining characteristics rows and parenthesized-rating combat mechanics are not implemented.
- `src/scenario/initial-support.ts`: visually verified S1/S4 initial aircraft, pilots, fleet, trucks, supplies, repair facilities, and coastal-shipping data; tests in `test/initial-support.test.ts`. SI-005 is resolved by recorded user ruling; land deployment is separate.
- `src/scenario/initial-facilities.ts`: 60 expanded S1 facility records and standard capacities from Cases 36.1–36.4; tests in `test/initial-facilities.test.ts`. Current capacity/damage and facility mechanics are not implemented.
- `src/scenario/initial-deployment.ts`: 41 S1 land-deployment groups with original labels and first-line trucks; tests in `test/initial-deployment.test.ts`. SI-006 is resolved by recorded user ruling; OA expansion/linking is not implemented.
- `src/engine/*`: generic deterministic engine infrastructure tested only by the explicitly synthetic module in `test/engine.test.ts`; no CNA rules module exists.

Status meanings:

- **Not implemented:** no canonical engine code or tests exist for the rule area.
- **In progress:** source analysis has started, but canonical code/tests are absent or incomplete.
- **Optional—not canonical:** an abstraction or alternate scenario not selected for the requested canonical full campaign. This is not an implemented feature.
- **Reference only:** introductory, concluding, or alternate-scenario material with no independent canonical mechanic.

Provisional canonical interpretation for the requested simulator: original SPI 1979 rules plus September 1979 errata; full campaign from Game-Turn 1, Operations Stage 1 (third week of September 1940), using Section 60 setup; complete Land + Air + Logistics games without substituting the abstract supply/air systems; three Operations Stages per Game-Turn; termination under Section 64. Optional abstractions in Sections 32, 47, and 58 and alternate start/scenario groups are not canonical shortcuts. The S5 January/February 1980 later-errata lead was waived by user decision on 2026-12-25 (SI-013 in [source-issues.md](source-issues.md)); later-errata completeness is an accepted documented limitation, so this baseline is canonical for the project unless S5 content surfaces later.

Source references use the PDF page numbers registered in [sources.md](sources.md). Every implementation task must expand the relevant section into individual cases/charts and add code and test links before it can be marked complete.

| Rule area | Primary source | Canonical scope | Implementation | Tests | Status |
| --- | --- | --- | --- | --- | --- |
| 1.0 Introduction | S1 PDF 4 | Scale and game identity | — | — | Reference only |
| 2.0 How to play | S1 PDF 4–5 | Setup and combined-game structure | — | — | In progress |
| 3.0 Glossary and unit definitions | S1 PDF 5–7 | All unit/state terminology | — | — | Not implemented |
| 4.0 Game equipment and OA system | S1 PDF 7–11; charts PDF 96–179; S4 PDF 3–4 | Maps, counters, charts, OA/arrival data, logs | `src/scenario/italian-oa.ts`: three omitted OA sheets; `src/scenario/italian-characteristics.ts`: five required chart rows and normal-TOE resolver | `test/italian-oa.test.ts`: 43 OA rows; `test/italian-characteristics.test.ts`: duplicate-chart values and all 29 normal-TOE resolutions | In progress; remaining equipment, maps, counters, characteristics and OA data not implemented |
| 5.0 Land sequence of play | S1 PDF 11–12; combined outline in `src/scenario/sequence.ts` | Explicit stages/phases/segments | `src/scenario/sequence.ts`: combined 64-node outline and repeat metadata | `test/sequence.test.ts`: hierarchy, children, repeats, sources | In progress; no engine transitions or legal actions |
| 6.0 Capability points and cohesion | S1 PDF 12–13; cost chart PDF 96 | CPA, all 6.3 costs, DP/RP, disabled units, largest-unit cohesion | `src/scenario/cohesion.ts`: CPA/cohesion helpers; `src/scenario/cp-costs.ts`: all 36 printed cost rows as 37 normalized records, rebate/rounding/airdrop helpers and `cna.6.3.*` rule IDs; `src/scenario/terrain.ts`: isolated track and minefield TEC helpers | `test/cohesion.test.ts`: official examples and boundaries; `test/cp-costs.test.ts`: every cost row, rebate/rounding boundaries, SI-009/SI-010; `test/terrain.test.ts`: track and SI-012 minefield costs | In progress; complete TEC evaluation, commando choices, fractional CP state, 6.17 motorization, 6.25 morale, 6.28 nested aggregation and engine integration not implemented |
| 7.0 Initiative | S1 PDF 13; chart PDF 97; S1 PDF 79 Case 60.6 | Ratings, die rolls, ties, first-turn initiative, Player A/B | `src/scenario/initiative.ts`: chart ratings, deterministic determination/tie rerolls, declaration, first-turn override; rule IDs `cna.7.2`, `cna.7.14`, `cna.7.11` | `test/initiative.test.ts`: official 7.14 golden example, boundaries, ties, invalid rolls, seeded restore | In progress; no CNA engine integration |
| 8.0 Land movement | S1 PDF 13–16; Case 8.37 chart PDF 70; S4 PDF 1 Case 8.37 | Terrain, continual movement, reaction, rail, trucks | `src/scenario/terrain.ts`: 27 source-linked chart rows/13 notes, printed and canonical values, `applyTrackCost()` with S4 down-escarpment exception | `test/terrain.test.ts`: every base/surface/hexside row, track fractions and exception, invalid inputs | In progress; chart data/helpers only—movement legality, continual movement, reactions, rail, trucks, and engine integration not implemented |
| 9.0 Stacking | S1 PDF 16–17; chart PDF 97; Case 8.37 PDF 70 | Stacking points and restrictions | `src/scenario/terrain.ts`: printed per-terrain stacking-limit column only | `test/terrain.test.ts`: base, surface, mountain, and road limits | In progress; stacking-point calculation, restrictions, enforcement, and engine integration not implemented |
| 10.0 Zones of control | S1 PDF 17–18 | ZOC, holding off, combat requirements | — | — | Not implemented |
| 11.0 Combat system | S1 PDF 18–19; chart PDF 97 | Combat ratings and strength calculations | — | — | Not implemented |
| 12.0 Barrage | S1 PDF 19–21; chart PDF 97; Case 8.37 PDF 70 | Plotting, targets, artillery CRT | `src/scenario/terrain.ts`: terrain/fortification barrage column-shift data only | `test/terrain.test.ts`: rough, mountain, and fortification shifts | In progress; plotting, targets, artillery CRT, shift application, and resolution not implemented |
| 13.0 Retreat before assault | S1 PDF 21 | Eligibility, movement, effects | — | — | Not implemented |
| 14.0 Anti-armor combat | S1 PDF 21–22; chart PDF 97; Case 8.37 PDF 70 | Fire, armor loss, captured equipment, CRT | `src/scenario/terrain.ts`: terrain/hexside/fortification/minefield anti-armor column-shift data only | `test/terrain.test.ts`: vegetation, rough, mountain, hexside, fortification, and friendly-minefield shifts | In progress; fire, armor loss, captured equipment, CRT, shift application, and resolution not implemented |
| 15.0 Close assault | S1 PDF 22–26; charts PDF 97 ff.; Case 8.37 PDF 70; S4 PDF 2 Case 15.88 | Assignment, probes, assault CRT, losses, surrender | `src/scenario/cohesion.ts`: 15.87 loss-threshold DP and 15.88 cohesion-only assault surrender threshold; rule IDs `cna.15.87`, `cna.15.88`; `src/scenario/terrain.ts`: close-assault column-shift data only | `test/cohesion.test.ts`: exact 30% boundary and assault/adjacency distinction; `test/terrain.test.ts`: terrain, hexside, fortification, and minefield shifts | In progress; assignment, probes, CRT, shift application, other loss/surrender causes and resolution not implemented |
| 16.0 Patrols and reconnaissance | S1 PDF 26–27, 51, 67; chart PDF 97 | Patrols, dummy formations, reconnaissance | `src/scenario/sequence.ts`: patrol phase condition and Player B repeat only; SI-011 | `test/sequence.test.ts`: condition, alternate, and repeat metadata | In progress; patrol mechanics not implemented |
| 17.0 Morale | S1 PDF 27–28 | Ratings, adjustments, training, surrender | — | — | Not implemented |
| 18.0 Reserve status | S1 PDF 28 | Designation, release, effects | — | — | Not implemented |
| 19.0 Organization and reorganization | S1 PDF 28–31; formation charts PDF 173–175 | Assignment/attachment, TOE, battle groups | `src/scenario/cp-costs.ts`: attachment/detachment/replacement CP rows and payers only | `test/cp-costs.test.ts`: parent-action costs and sources | In progress; organization mechanics and formation charts not implemented |
| 20.0 Reinforcements/replacements/withdrawals | S1 PDF 31–32; production charts PDF 175 ff. | Arrivals, RP, production, withdrawals | — | — | Not implemented |
| 21.0 Breakdown | S1 PDF 32–34; Case 8.37 PDF 70 | Vehicle checks, effects, capture, towing | `src/scenario/terrain.ts`: printed terrain/hexside/minefield breakdown-number column only | `test/terrain.test.ts`: all base, hexside, road, track, and minefield breakdown values | In progress; vehicle checks, dice, effects, capture, towing, and engine integration not implemented |
| 22.0 Repair | S1 PDF 34–35 | Field/facility repair and recovery units | — | — | Not implemented |
| 23.0 Engineers | S1 PDF 35–36; Cases 6.3/23.21/26.24 PDF 96/36/38 | Capabilities and restrictions | `src/scenario/terrain.ts`: SI-012 minefield entry-cost helper selects Case 26.24 and preserves Case 6.3/23.21 alternatives | `test/terrain.test.ts`: all engineer/non-engineer minefield entry-cost combinations and audit metadata | In progress; conflicting rates resolved only by independent project decision; all other engineer capabilities and restrictions not implemented |
| 24.0 Construction | S1 PDF 36–38 | Mines, fortifications, roads, rail, air/repair facilities, dumps | `src/scenario/cp-costs.ts`: real/dummy/non-dump supply-dump CP data only; SI-009 | `test/cp-costs.test.ts`: grouped cost decision and Case 24.9 reference | In progress; construction mechanics not implemented |
| 25.0 Fortifications | S1 PDF 38; Case 8.37 PDF 70; S4 PDF 1 Case 8.37 | Levels and effects | `src/scenario/terrain.ts`: three TEC fortification rows, combat shifts, and Alexandria/Cairo/other-major-city levels | `test/terrain.test.ts`: every level's shifts, note 12, and major-city assignments | In progress; construction, level changes, effects application, and engine integration not implemented |
| 26.0 Minefields | S1 PDF 38–39; Cases 8.37/26.24 PDF 70/38; Case 6.3 PDF 96 | Types, entry, effects, removal | `src/scenario/terrain.ts`: friendly/enemy chart rows and `minefieldEntryAdditionalCp()`; SI-012 independent project decision | `test/terrain.test.ts`: chart values, combat shifts, every entry-cost combination, alternatives and source-conflict metadata | In progress; entry-cost helper only—movement legality, effects, removal, and engine integration not implemented |
| 27.0 Desert raiders and commandos | S1 PDF 39–40; raid charts PDF 97 ff. | LRDG, commandos, spotting, raids | — | — | Not implemented |
| 28.0 Prisoners | S1 PDF 40–41 | Guards, escapes, captured equipment | — | — | Not implemented |
| 29.0 Weather | S1 PDF 41–42; charts PDF 101, 103; S4 PDF 2 Cases 29.1/29.61 | Seasons, sequential dice, weather/location tables, map/hex exceptions and all weather effects | `src/scenario/weather.ts`: determination, named-season table under S4, locations, delta/Mediterranean exceptions; rule IDs `cna.29.1`, `cna.29.61`, `cna.29.7`, `cna.29.31`, `cna.29.41`, `cna.29.46`, `cna.29.52` | `test/weather.test.ts`: every chart boundary, all 36 dice/season via validator, all locations, exceptions, invalid rolls, seeded restore | In progress; SI-007 resolved by user ruling; supply, movement, construction, breakdown, aviation, well/wadi/river/delta effects not implemented |
| 30.0 Commonwealth Mediterranean fleet | S1 PDF 41–43; naval charts PDF 175 ff. | Ships, bombardment, damage, raids, transport | — | — | Not implemented |
| 31.0 Rommel | S1 PDF 42 | Counter, effects, beginning-of-turn check, raids | `src/scenario/initiative.ts`: two-die Germany check and initiative override only; rule ID `cna.31.0.initiative` | `test/initiative.test.ts`: present/absent, 12/not-12, invalid dice | In progress; presence state/return handling, counter movement/combat and raids not implemented |
| 32.0 Abstract logistics and air | S1 PDF 43–47 | Optional Land Game abstraction | — | — | Optional—not canonical |
| 33.0 Air sequence of play | S1 PDF 49–51 | Combined Land/Air/Logistics phase structure | `src/scenario/sequence.ts`: strategic air, convoy, land-support air, recovery, and combined outline | `test/sequence.test.ts`: all air nodes and repeat rules | In progress; no engine transitions or air actions |
| 34.0 Aircraft | S1 PDF 51–52; aircraft charts PDF 144 ff. | Individual planes, pilots, squadrons, arrivals | — | — | Not implemented |
| 35.0 Squadron ground support units | S1 PDF 52–53 | SGSU capacity, supply, movement | — | — | Not implemented |
| 36.0 Air facilities | S1 PDF 53–54, 79 | Airfields, capacity, damage, construction | `src/scenario/initial-facilities.ts`: initial registry and standard capacities only | `test/initial-facilities.test.ts` | In progress; damage/construction/current capacity not implemented |
| 37.0 Flight | S1 PDF 54–55 | Routes, range, fuel, scramble/interception | — | — | Not implemented |
| 38.0 Aircraft maintenance | S1 PDF 54–55 | Readiness, damage, repair, refit | — | — | Not implemented |
| 39.0 Missions | S1 PDF 55–56 | Assignment and mission decision space | — | — | Not implemented |
| 40.0 Fighter combat | S1 PDF 56–58 | CAP, interception, fighter combat | — | — | Not implemented |
| 41.0 Bombing missions | S1 PDF 58–60; bombing charts PDF 96 ff. | Land/naval/convoy bombing and effects | — | — | Not implemented |
| 42.0 Non-combat missions | S1 PDF 60–61; S4 PDF 2 Case 42.47 | Recon, transport, airdrop, supply | `src/scenario/cp-costs.ts`: chart airdrop costs and minimum-5-CP overlay helper only; SI-010 | `test/cp-costs.test.ts`: original 0/5 values and overlay boundaries | In progress; mission mechanics not implemented |
| 43.0 Axis Italian/Aegean air bases | S1 PDF 60–61 | Off-map bases and availability | — | — | Not implemented |
| 44.0 Malta | S1 PDF 61–62; Malta charts PDF 178 | Malta raids, facilities, strategic availability | — | — | Not implemented |
| 45.0 Air-to-air combat | S1 PDF 62–64; charts PDF 96 ff. | Maneuver, kills, recovery, extended range | — | — | Not implemented |
| 46.0 Anti-aircraft fire | S1 PDF 64–65; flak charts PDF 96 ff. | Flak restrictions, fire, adjustments | — | — | Not implemented |
| 47.0 Abstract logistics | S1 PDF 64–66 | Optional Air Game abstraction | — | — | Optional—not canonical |
| 48.0 Logistics sequence of play | S1 PDF 66–67; S4 PDF 2 Case 20.72 | Full logistics stages and phases | `src/scenario/sequence.ts`: stores expenditure, water/attrition, any-order organization, one-month production metadata, and combined outline | `test/sequence.test.ts`: logistics nodes and official production correction | In progress; no engine transitions or logistics actions |
| 49.0 Fuel | S1 PDF 67; S2 case 49 | Consumption, transport, evaporation/spillage | — | — | Not implemented |
| 50.0 Ammunition | S1 PDF 67–68; S2 case 50 | Consumption and depletion | — | — | Not implemented |
| 51.0 Stores | S1 PDF 68 | Usage and shortage effects | — | — | Not implemented |
| 52.0 Water | S1 PDF 68–69; S2 case 52 | Wells, pipelines, oases, usage, shortage, pasta rule | — | — | Not implemented |
| 53.0 Trucks and transport | S1 PDF 69–70 | Truck lines, loading, restrictions, abandonment | — | — | Not implemented |
| 54.0 Supply coordination | S1 PDF 69–74; S2 case 54 | Dumps, trucks, rail, equivalent weights, demolition | `src/scenario/cp-costs.ts`: one-third-CPA dump-demolition base helper only | `test/cp-costs.test.ts`: rounding boundaries and Case 54.14 link | In progress; supply coordination and demolition mechanics not implemented |
| 55.0 Ports and supply | S1 PDF 74–75; S2 case 55 | Capacity, efficiency, harbor blocking | — | — | Not implemented |
| 56.0 Axis naval convoys | S1 PDF 75–76; charts PDF 179; S2 case 56 | Routes, cargo, coastal shipping, convoy capacity | `src/scenario/convoys.ts`: 56.4–56.5 only | `test/campaign-rules.test.ts`: S1 56.4–56.5 | In progress |
| 57.0 Commonwealth supply base | S1 PDF 76 | Strategic supply arrival and allocation | — | — | Not implemented |
| 58.0 Abstract air rules | S1 PDF 76 | Optional Logistics Game abstraction | — | — | Optional—not canonical |
| 59.0 Scenario introduction | S1 PDF 76–77 | Setup reading, initial air/trucks/supply | — | — | In progress |
| 60.0 Scenario Group I: The Italians | S1 PDF 77–80; S2/S4 case 60 and 4.44b | **Canonical initial deployment and scenario adjustments** | `src/scenario/campaign.ts`: modifiers; `src/scenario/italian-oa.ts`: omitted OA data; `src/scenario/initial-support.ts`: air/fleet/trucks/supply; `src/scenario/initial-facilities.ts`: facilities; `src/scenario/initial-deployment.ts`: land groups | `test/campaign-rules.test.ts`; `test/italian-oa.test.ts`; `test/initial-support.test.ts`; `test/initial-facilities.test.ts`; `test/initial-deployment.test.ts` | In progress; SI-006 resolved by recorded user ruling; OA linking not implemented |
| 61.0 Scenario Group II: Desert Fox | S1 PDF 80–82 | Alternate scenario/shorter campaign start | — | — | Reference only |
| 62.0 Scenario Group III: Crusader | S1 PDF 82–84 | Alternate scenario | — | — | Reference only |
| 63.0 Scenario Group IV: El Alamein | S1 PDF 84–88 | Alternate scenarios | — | — | Reference only |
| 64.0 Overall campaign | S1 PDF 88–89; S2 case 63 where applicable | **111 turns, Section 60 start, termination and victory** | `src/scenario/campaign.ts`: 64.2–64.3, 64.73–64.76 data/pure helpers only | `test/campaign-rules.test.ts`: S1 64 boundaries/data | In progress; no engine termination or supply tracing |
| 65.0 Conclusion | S1 PDF 89 | No independent mechanic | — | — | Reference only |
| September 1979 errata/addenda | S2/S4, all case references | Corrections overlay every affected area | `src/scenario/italian-oa.ts`: 4.44b OA sheets; other corrections pending | `test/italian-oa.test.ts` | In progress |
| Later errata/addenda | S5 lead: *Strategy & Tactics* #78, Jan/Feb 1980, p. 37; article text not retrieved | Waived by user decision 2026-12-25 (SI-013); accepted limitation, overlay if content surfaces | — | — | **Waived (SI-013); no mechanics sourced** |

## Required case-level expansion

Before any section can be marked implemented, its row must be replaced or supplemented with entries for every applicable primary/secondary case and every chart/table/exception. Each entry needs:

1. S1/S2 case or chart identifier and PDF page.
2. Canonical applicability decision, including optional-rule reasoning.
3. Engine module and internal rule ID.
4. Positive, negative, boundary, and golden/synthetic test identification.
5. Validation status and any ambiguity resolution.

## Validation gates

- [ ] Complete maps, counters, OA/arrival charts, and Section 60 setup transcribed and independently checked.
- [ ] September 1979 errata overlaid; later-errata research closed by user waiver SI-013 (2026-12-25).
- [ ] Every canonical case/chart linked to code and tests above.
- [ ] Human and AI actions share one legal-action generator and validator.
- [ ] Versioned checkpoints, seeded RNG, append-only events, and divergence-checking replay implemented.
- [ ] At least one full 111-turn-or-earlier-terminal campaign completed from official setup and replayed deterministically.
- [ ] Full-campaign AI batch reports include unfinished games, limitations, sample sizes, and uncertainty.
- [ ] No action-limit result is reported as a draw, victory, or successful validation.
