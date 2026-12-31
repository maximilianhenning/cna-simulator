# CNA scope baseline

Revision: 2026-12-31T18:48:00.562Z

Source commit: `121e1d203465629d47c24146ae651db7c5a84c8f`

This report is generated from `docs/scope-baseline.json`. The JSON file, together with `docs/scope-overrides.json` and the tracked source data used by `scripts/build-scope-baseline.mjs`, is the authoritative scope ledger. Do not edit this report directly.

Status semantics:

- `ready`, `blocked`, and `needs-human` packages have issue-backed work.
- `awaiting-source` and `awaiting-decomposition` packages must not become ready implementation issues until structured evidence is added.
- `complete` packages require completion evidence; `reference-only` packages require no implementation issue.
- `retired` packages may close a mapped issue only after replacement proof exists.

## Coverage summary

| Rule sections | Validation gates | Packages | Legacy issue mappings |
| ---: | ---: | ---: | ---: |
| 65 | 8 | 186 | 23 |

| Kind / status | Packages |
| --- | ---: |
| data-transcription/ready | 5 |
| map-decomposition/ready | 10 |
| phase-integration/blocked | 16 |
| phase-integration/complete | 4 |
| phase-integration/ready | 44 |
| project-component/blocked | 1 |
| project-component/ready | 3 |
| rule-decomposition/ready | 57 |
| rule-implementation/blocked | 4 |
| rule-implementation/needs-human | 3 |
| rule-implementation/ready | 19 |
| rule-reference/reference-only | 8 |
| source-ruling/needs-human | 4 |
| validation-gate/blocked | 6 |
| validation-gate/ready | 1 |
| validation-gate/reference-only | 1 |

## Rule sections

| Section | Documented status | Baseline package IDs |
| --- | --- | --- |
| 1.0 Introduction | Reference only | RULE-01-REFERENCE |
| 2.0 How to play | In progress | RULE-02-DECOMPOSE |
| 3.0 Glossary and unit definitions | Transcribed as frozen canonical data (issue #145); terminology only, no engine mechanics derived yet | RULE-03-DECOMPOSE |
| 4.0 Game equipment and OA system | In progress; remaining equipment, counters, characteristics and OA data; per-hex map transcription and independent audit in progress | LEGACY-191, LEGACY-190, RULE-04-DECOMPOSE |
| 5.0 Land sequence of play | In progress; phase graph is executable, but only initiative/weather/turn-advance nodes have mechanics—all other nodes fail loudly as unimplemented | RULE-05-DECOMPOSE |
| 6.0 Capability points and cohesion | Engine-integrated for cost resolution, expenditure, OS rollover, motorization CPA, nested cohesion; blocked: TEC evaluation (M3), commando choice wiring, attach/detach actions (section 19 transcription), 6.25 morale (section 17), full motorization (8.9/53), rebate/airdrop engine wiring (M4/M6) | RULE-06-DECOMPOSE |
| 7.0 Initiative | Engine-integrated for determination + declaration; Rommel presence state/return handling (31.0) and later-turn context updates not implemented | RULE-07-DECOMPOSE |
| 8.0 Land movement | Engine-integrated for basic voluntary movement + costs + 8.2/8.21/8.23 continual-movement eligibility + 8.24 phase-start Contact break-off with preserved one-time snapshot + 8.6 segment Contact/Engaged break-off and markers; deferred (documented in mechanics-progress.md): 8.5 reaction, 8.22 cycle-decision supplying player action (#72), 8.24 Engaged variant (#73), 8.25 Ammunition/CP checks (#74), 8.7 rail (rules module done in `src/engine/cna/rail-movement.ts` — see 8.7/8.71–8.78 row below; engine wiring deferred), 8.9 trucks (implemented in `src/engine/cna/truck-movement.ts` — see 8.18/8.91–8.99 row below), 8.19 Marble Arch, 8.32/8.44/8.45 unit-class prohibitions (loud on missing data), weather effects; 8.23 Reserve Status exception now implemented (18.25, see 18.0 row) | LEGACY-192, LEGACY-73, LEGACY-72, LEGACY-51, LEGACY-50, LEGACY-37, LEGACY-36, LEGACY-35, RULE-08-DECOMPOSE, PHASE-MOVEMENT-COMBAT, PHASE-MOVEMENT, PHASE-TRUCK-CONVOY-MOVEMENT, PHASE-COMMONWEALTH-RAIL-MOVEMENT |
| 9.0 Stacking | Engine-integrated for destination limits at move time; deferred: 9.12 HQ parenthesized values, 9.16 garrison/AA exceptions, 9.26-9.28 shells, 9.33 road space, 9.35 retreat stacking | RULE-09-DECOMPOSE |
| 10.0 Zones of control | Engine-integrated for movement-related ZOC; deferred: 10.21c enterability limit (documented over-generation gap), 10.3 holding off (combat, M4), 10.16 declaration protocol | RULE-10-DECOMPOSE |
| 11.0 Combat system | Rules module implemented and tested; die rolls, barrage plotting, and assault resolution (12.0–15.0) not implemented | LEGACY-74, LEGACY-61, RULE-11-DECOMPOSE, PHASE-COMBAT, PHASE-POSITION-DETERMINATION |
| 12.0 Barrage | In progress; plotting, targets, artillery CRT, shift application, and resolution not implemented | LEGACY-62, RULE-12-DECOMPOSE, PHASE-BARRAGE |
| 13.0 Retreat before assault | Engine-integrated at the 'retreat-before-assault' step of the Combat Segment. Documented deferrals: barrage "Pinned" marker (13.0/13.1) realized as `status === 'active'` until 12.0 barrage engine exists (8.53b, S1 PDF 15, confirms ZOC presence does not block retreat); 13.28 combat effects on units retreating into attacked/occupied hexes; fuel/breakdown costs for vehicles (13.21); blowing supply dumps (13.25); 8.17 1.5x-CPA cap not applied in this step (13.24 supplies the cap); break-off CP not counted toward the 13.24 cap; 13.26 "unavoidable" = no legal destinations; 10.29-style non-combat ZOC-entry check omitted | LEGACY-63, RULE-13-DECOMPOSE, PHASE-RETREAT-BEFORE-ASSAULT |
| 14.0 Anti-armor combat | In progress; fire, armor loss, captured equipment, shift application, and resolution not implemented (chart 14.6 data transcribed and tested) | LEGACY-64, RULE-14-DECOMPOSE, PHASE-ANTI-ARMOR |
| 15.0 Close assault | In progress; assignment, probes, CRT, shift application, other loss/surrender causes and resolution not implemented | LEGACY-66, LEGACY-65, RULE-15-DECOMPOSE, PHASE-CLOSE-ASSAULT |
| 16.0 Patrols and reconnaissance | In progress; patrol mechanics not implemented | RULE-16-DECOMPOSE, PHASE-PATROL |
| 17.0 Morale | Data + pure helpers implemented and tested; close-assault engine integration pending (15.0 unimplemented); chart [17.4] row −4 roll 56 gap pending SI-018 (needs-human); chart [17.6] values pending SI-019 (needs-human) | RULE-17-DECOMPOSE, RULE-17-INTEGRATION, PHASE-TRAINING, PHASE-TRAINING-COMPLETION, PHASE-TRAINING-INITIATION-CONTINUATION |
| 18.0 Reserve status | Engine-integrated for 18.11–18.26 movement/CP/designation/release effects; deferred (documented in mechanics-progress.md): combat restrictions 18.23(2) one offensive Close Assault, 18.24(2) one CA/Probe, 18.24(3) automatic 1 DP on voluntary CA/Anti-Armor/Barrage (combat resolution not implemented) | RULE-18-DECOMPOSE, PHASE-RESERVE-DESIGNATION, PHASE-RESERVE-RELEASE |
| 19.0 Organization and reorganization | Engine-integrated for 19.41/19.43/19.44 and 19.21 assignments (German chart 19.33 rows only) on the reorganization segment; blocked: 19.42 attach-unassigned (19.5 Maximum Attachment Chart), 19.21 engine integration for Italian 19.32 / Commonwealth 19.31 plus OA/counter→symbol mappings, 19.68 absorb (section 20.4), battle groups (19.7), 19.41 "at any time" timing beyond the reorganization segment | LEGACY-189, LEGACY-56, LEGACY-55, LEGACY-54, LEGACY-53, RULE-19-DECOMPOSE, PHASE-REORGANIZATION |
| 20.0 Reinforcements/replacements/withdrawals | Implemented as a pure rules leaf module (no `module.ts` action wiring yet); deferred to track/data: charts 20.3 (RP Conversion), 20.66 (Pool Table), 20.67 (Type Limitations), 20.78 (CW Production System); printed date-like turn labels kept as opaque strings — no turn→date mapping exists in the repo | RULE-20-DECOMPOSE, RULE-20-INTEGRATION, PHASE-NAVAL-CONVOY-ARRIVAL |
| 21.0 Breakdown | In progress; vehicle checks, dice, effects, capture, towing, and engine integration not implemented | RULE-21-DECOMPOSE |
| 22.0 Repair | Implemented as a pure rules leaf module (no `module.ts` action wiring yet); docs/rules-coverage.md and docs/mechanics-progress.md updates remain outstanding from legacy issue #151 | RULE-22-DECOMPOSE, RULE-22-INTEGRATION, PHASE-FLEET-REPAIR, PHASE-REPAIR, PHASE-TOWING, PHASE-MAINTENANCE |
| 23.0 Engineers | In progress; conflicting rates resolved only by independent project decision; all other engineer capabilities and restrictions not implemented | RULE-23-DECOMPOSE |
| 24.0 Construction | In progress; construction mechanics not implemented | RULE-24-DECOMPOSE, PHASE-CONSTRUCTION, PHASE-CONSTRUCTION-COMPLETION, PHASE-CONSTRUCTION-INITIATION-CONTINUATION |
| 25.0 Fortifications | In progress; construction, level changes, effects application, and engine integration not implemented | RULE-25-DECOMPOSE |
| 26.0 Minefields | In progress; entry-cost helper only—movement legality, effects, removal, and engine integration not implemented | RULE-26-DECOMPOSE |
| 27.0 Desert raiders and commandos | Implemented as a pure rules leaf module (no `module.ts` action wiring yet); 27.16 reform timing counted in Game-Turns per the printed example (July II → August II = four Game-Turns later); OpStage arithmetic used only for the 27.35 resupply window, 27.87 monthly spacing, and per-OpStage raid limits; chart [27.92] absent from S1 → SI-020 needs-human, no values invented; 27.55(b) text-vs-chart discrepancy (text "higher than" vs chart [27.91] "equal to or greater than") resolved to chart semantics (sum ≥ raw defense survives) | RULE-27-DECOMPOSE, RULE-27-INTEGRATION |
| 28.0 Prisoners | Implemented as a pure rules leaf module (no `module.ts` action wiring yet); 28.15 rounding of partial groups implemented as ceil(points/5) → SI-021 needs-human; 28.16 Axis departure point off-map → null (20.14 precedent); 28.24 "one month later" kept as opaque constant `ESCAPEE_RP_CONVERSION_MONTHS_LATER = 1` (no turn→month mapping invented) | RULE-28-DECOMPOSE, RULE-28-INTEGRATION |
| 29.0 Weather | In progress; determination engine-integrated; SI-007 resolved by user ruling; supply, movement, construction, breakdown, aviation, well/wadi/river/delta effects not implemented | RULE-29-DECOMPOSE |
| 30.0 Commonwealth Mediterranean fleet | Not implemented | LEGACY-154, RULE-30-DECOMPOSE, PHASE-COMMONWEALTH-FLEET, PHASE-FLEET-ASSIGNMENT |
| 31.0 Rommel | In progress; presence state/return handling, counter movement/combat and raids not implemented | RULE-31-DECOMPOSE |
| 32.0 Abstract logistics and air | Optional—not canonical | RULE-32-REFERENCE |
| 33.0 Air sequence of play | In progress; no engine transitions or air actions | RULE-33-DECOMPOSE, PHASE-AIR-DESIGNATION, PHASE-LAND-SUPPORT-AIR, PHASE-STRATEGIC-AIR-RECOVERY |
| 34.0 Aircraft | Implemented as a pure rules leaf module (no `module.ts` action wiring yet); charts 34.6/4.44b/c and 34.86–34.89 deferred to track/data (`requireAircraftCharacteristics`/`pilotArrivalsForDiceSum` throw `MissingCanonicalDataError`, never invent); 34.81(A) "no more than 10%" implemented as floor(t×10/100); 34.82 ceil per the printed goldens; USAF earliest-turn label kept opaque (no turn→date mapping in repo) | RULE-34-DECOMPOSE, RULE-34-INTEGRATION |
| 35.0 Squadron ground support units | Implemented as a pure rules leaf module (no `module.ts` action wiring yet); 35.23 reserve rounding for non-multiples of 3 unprinted — `Math.ceil(ready/3)` recorded (all printed rows divisible by 3); 35.18/35.23 date-dependent values kept as opaque labels (no Game-Turn→date mapping in repo) | RULE-35-DECOMPOSE, RULE-35-INTEGRATION |
| 36.0 Air facilities | In progress; damage/construction/current capacity not implemented | RULE-36-DECOMPOSE |
| 37.0 Flight | Implemented as a pure rules leaf module (no `module.ts` action wiring yet); 37.4 Air Distance Table deferred to track/data (`requireAirDistanceTable` throws, never invents; hexes counted by path per 37.12); interpretation notes recorded in module header (37.23 second-roll 3–6 = neither survives as complement of printed 1–2; 37.33 bomber sub-families count as bombers per 34.0, flying-boat not named → rejected) | RULE-37-DECOMPOSE, RULE-37-INTEGRATION, PHASE-MISSION-DEPLOYMENT, PHASE-TACTICAL-RETURN-TO-BASE, PHASE-STRATEGIC-RETURN-TO-BASE |
| 38.0 Aircraft maintenance | Not implemented | RULE-38-DECOMPOSE, PHASE-TACTICAL-MAINTENANCE, PHASE-STRATEGIC-AIRCRAFT-MAINTENANCE |
| 39.0 Missions | Not implemented | RULE-39-DECOMPOSE, PHASE-STRATEGIC-MISSION-ASSIGNMENT, PHASE-MISSION-ASSIGNMENT, PHASE-MISSION-COMPLETION |
| 40.0 Fighter combat | Not implemented | RULE-40-DECOMPOSE |
| 41.0 Bombing missions | Not implemented | RULE-41-DECOMPOSE, PHASE-CONVOY-BOMBING |
| 42.0 Non-combat missions | In progress; mission mechanics not implemented | RULE-42-DECOMPOSE |
| 43.0 Axis Italian/Aegean air bases | Not implemented | RULE-43-DECOMPOSE |
| 44.0 Malta | Not implemented | RULE-44-DECOMPOSE, PHASE-AXIS-MALTA-AVAILABILITY, PHASE-MALTA-RAID |
| 45.0 Air-to-air combat | Not implemented | RULE-45-DECOMPOSE, PHASE-AIR-TO-AIR-RESOLUTION |
| 46.0 Anti-aircraft fire | Not implemented | RULE-46-DECOMPOSE, PHASE-FLAK-RESOLUTION |
| 47.0 Abstract logistics | Optional—not canonical | RULE-47-REFERENCE |
| 48.0 Logistics sequence of play | In progress; no engine transitions or logistics actions | RULE-48-DECOMPOSE |
| 49.0 Fuel | Not implemented | RULE-49-DECOMPOSE |
| 50.0 Ammunition | Not implemented | RULE-50-DECOMPOSE |
| 51.0 Stores | Not implemented | RULE-51-DECOMPOSE, PHASE-STORES-EXPENDITURE |
| 52.0 Water | Not implemented | RULE-52-DECOMPOSE, PHASE-WATER-DISTRIBUTION |
| 53.0 Trucks and transport | Not implemented | RULE-53-DECOMPOSE |
| 54.0 Supply coordination | In progress; supply coordination and demolition mechanics not implemented | RULE-54-DECOMPOSE, PHASE-ATTRITION, PHASE-SUPPLY-DISTRIBUTION |
| 55.0 Ports and supply | Not implemented | RULE-55-DECOMPOSE |
| 56.0 Axis naval convoys | In progress | RULE-56-DECOMPOSE, PHASE-NAVAL-CONVOY-SCHEDULE, PHASE-CONVOY-RESOLUTION, PHASE-CONVOY-RECONNAISSANCE, PHASE-CONVOY-LANE-ASSIGNMENT, PHASE-TACTICAL-SHIPPING |
| 57.0 Commonwealth supply base | Not implemented | RULE-57-DECOMPOSE |
| 58.0 Abstract air rules | Optional—not canonical | RULE-58-REFERENCE |
| 59.0 Scenario introduction | In progress | RULE-59-DECOMPOSE |
| 60.0 Scenario Group I: The Italians | In progress; SI-006 resolved by recorded user ruling; OA linking not implemented | RULE-60-DECOMPOSE |
| 61.0 Scenario Group II: Desert Fox | Reference only | RULE-61-REFERENCE |
| 62.0 Scenario Group III: Crusader | Reference only | RULE-62-REFERENCE |
| 63.0 Scenario Group IV: El Alamein | Reference only | RULE-63-REFERENCE |
| 64.0 Overall campaign | In progress; turn advance engine-integrated; no engine termination/victory evaluation or supply tracing (blocked on map occupancy + supply data) | RULE-64-DECOMPOSE |
| 65.0 Conclusion | Reference only | RULE-65-REFERENCE |

## Validation gates

| Gate | Package | Status | Requirement |
| --- | --- | --- | --- |
| GATE-01 | GATE-01 | blocked | Complete maps, counters, OA/arrival charts, and Section 60 setup transcribed and independently checked. |
| GATE-02 | GATE-02 | ready | September 1979 errata overlaid; later-errata research closed by user waiver SI-013 (2026-12-25). |
| GATE-03 | GATE-03 | blocked | Every canonical case/chart linked to code and tests above. |
| GATE-04 | GATE-04 | blocked | Human and AI actions share one legal-action generator and validator. |
| GATE-05 | GATE-05 | blocked | Versioned checkpoints, seeded RNG, append-only events, and divergence-checking replay implemented. |
| GATE-06 | GATE-06 | blocked | At least one full 111-turn-or-earlier-terminal campaign completed from official setup and replayed deterministically. |
| GATE-07 | GATE-07 | blocked | Full-campaign AI batch reports include unfinished games, limitations, sample sizes, and uncertainty. |
| GATE-08 | GATE-08 | reference-only | No action-limit result is reported as a draw, victory, or successful validation. |

## Work packages

| ID | Kind | Track | Status | Title | Legacy issues | Replaces |
| --- | --- | --- | --- | --- | --- | --- |
| LEGACY-192 | rule-implementation | mechanics | ready | M3 8.7: wire rail movement into movement cycle (follow-up) | #192 |  |
| LEGACY-191 | data-transcription | data | ready | Counters 4.46c: transcribe German characteristics engineer/recon rows and key (follow-up) | #191 |  |
| LEGACY-190 | data-transcription | data | ready | Counters 4.46a: transcribe Commonwealth characteristics rows mm–uu and key (follow-up) | #190 |  |
| LEGACY-189 | data-transcription | data | ready | Data 19.33: transcribe German formation chart legend, exceptions, and symbols (follow-up) | #189 |  |
| LEGACY-154 | rule-implementation | mechanics | needs-human | Implement 30.0 Commonwealth Mediterranean fleet | #154 |  |
| LEGACY-74 | rule-implementation | mechanics | blocked | M4 8.25: enforce Ammunition and CP for repeated combat | #74 |  |
| LEGACY-73 | rule-implementation | mechanics | blocked | M4 8.24: implement Engaged break-off state and 4 CP cost | #73 |  |
| LEGACY-72 | rule-implementation | mechanics | blocked | M3 8.22: wire the player movement-cycle continuation decision | #72 |  |
| LEGACY-66 | rule-implementation | mechanics | ready | M4 section 15: implement close-assault resolution and surrender | #66 |  |
| LEGACY-65 | rule-implementation | mechanics | ready | M4 section 15: implement close-assault assignment and probes | #65 |  |
| LEGACY-64 | rule-implementation | mechanics | ready | M4 section 14: implement anti-armor combat | #64 |  |
| LEGACY-63 | rule-implementation | mechanics | ready | M4 section 13: implement retreat before assault | #63 |  |
| LEGACY-62 | rule-implementation | mechanics | ready | M4 section 12: implement barrage plotting and resolution | #62 |  |
| LEGACY-61 | rule-implementation | mechanics | ready | M4 section 11: implement combat strength calculations | #61 |  |
| LEGACY-56 | rule-implementation | mechanics | ready | Organization 19.68/20.4: implement absorb-replacements | #56 |  |
| LEGACY-55 | data-transcription | data | ready | Data 20.4: transcribe replacement context from S1 PDF 32 | #55 |  |
| LEGACY-54 | data-transcription | data | ready | Data 20.4: transcribe replacement-use rules from S1 PDF 31 | #54 |  |
| LEGACY-53 | rule-implementation | mechanics | needs-human | Organization 19.42: implement unassigned-unit attachment | #53 |  |
| LEGACY-51 | rule-implementation | mechanics | ready | M3: integrate counter characteristics into ZOC checks | #51 |  |
| LEGACY-50 | rule-implementation | mechanics | ready | M3: integrate counter characteristics into movement prohibitions | #50 |  |
| LEGACY-37 | rule-implementation | mechanics | ready | M3 29: implement weather movement effects | #37 |  |
| LEGACY-36 | rule-implementation | mechanics | ready | M3 8.19: implement Marble Arch movement effects | #36 |  |
| LEGACY-35 | rule-implementation | mechanics | needs-human | M3 9.33: implement road-space limits | #35 |  |
| RULE-01-REFERENCE | rule-reference | scope | reference-only | 1.0 Introduction |  |  |
| RULE-02-DECOMPOSE | rule-decomposition | scope | ready | 2.0 How to play: decompose remaining documented scope |  |  |
| RULE-03-DECOMPOSE | rule-decomposition | scope | ready | 3.0 Glossary and unit definitions: decompose remaining documented scope |  |  |
| RULE-04-DECOMPOSE | rule-decomposition | scope | ready | 4.0 Game equipment and OA system: decompose remaining documented scope |  | #173, #174, #175 |
| RULE-05-DECOMPOSE | rule-decomposition | scope | ready | 5.0 Land sequence of play: decompose remaining documented scope |  | #174 |
| RULE-06-DECOMPOSE | rule-decomposition | scope | ready | 6.0 Capability points and cohesion: decompose remaining documented scope |  | #174 |
| RULE-07-DECOMPOSE | rule-decomposition | scope | ready | 7.0 Initiative: decompose remaining documented scope |  |  |
| RULE-08-DECOMPOSE | rule-decomposition | scope | ready | 8.0 Land movement: decompose remaining documented scope |  | #174, #176 |
| RULE-09-DECOMPOSE | rule-decomposition | scope | ready | 9.0 Stacking: decompose remaining documented scope |  | #174 |
| RULE-10-DECOMPOSE | rule-decomposition | scope | ready | 10.0 Zones of control: decompose remaining documented scope |  | #174 |
| RULE-11-DECOMPOSE | rule-decomposition | scope | ready | 11.0 Combat system: decompose remaining documented scope |  |  |
| RULE-12-DECOMPOSE | rule-decomposition | scope | ready | 12.0 Barrage: decompose remaining documented scope |  |  |
| RULE-13-DECOMPOSE | rule-decomposition | scope | ready | 13.0 Retreat before assault: decompose remaining documented scope |  |  |
| RULE-14-DECOMPOSE | rule-decomposition | scope | ready | 14.0 Anti-armor combat: decompose remaining documented scope |  |  |
| RULE-15-DECOMPOSE | rule-decomposition | scope | ready | 15.0 Close assault: decompose remaining documented scope |  | #176 |
| RULE-16-DECOMPOSE | rule-decomposition | scope | ready | 16.0 Patrols and reconnaissance: decompose remaining documented scope |  |  |
| RULE-17-DECOMPOSE | rule-decomposition | scope | ready | 17.0 Morale: decompose remaining documented scope |  |  |
| RULE-17-INTEGRATION | rule-implementation | mechanics | blocked | 17.0 Morale: integrate the existing leaf module and close documented deferrals |  |  |
| RULE-18-DECOMPOSE | rule-decomposition | scope | ready | 18.0 Reserve status: decompose remaining documented scope |  |  |
| RULE-19-DECOMPOSE | rule-decomposition | scope | ready | 19.0 Organization and reorganization: decompose remaining documented scope |  | #173, #174 |
| RULE-20-DECOMPOSE | rule-decomposition | scope | ready | 20.0 Reinforcements/replacements/withdrawals: decompose remaining documented scope |  |  |
| RULE-20-INTEGRATION | rule-implementation | mechanics | ready | 20.0 Reinforcements/replacements/withdrawals: integrate the existing leaf module and close documented deferrals |  |  |
| RULE-21-DECOMPOSE | rule-decomposition | scope | ready | 21.0 Breakdown: decompose remaining documented scope |  |  |
| RULE-22-DECOMPOSE | rule-decomposition | scope | ready | 22.0 Repair: decompose remaining documented scope |  |  |
| RULE-22-INTEGRATION | rule-implementation | mechanics | ready | 22.0 Repair: integrate the existing leaf module and close documented deferrals |  |  |
| RULE-23-DECOMPOSE | rule-decomposition | scope | ready | 23.0 Engineers: decompose remaining documented scope |  |  |
| RULE-24-DECOMPOSE | rule-decomposition | scope | ready | 24.0 Construction: decompose remaining documented scope |  |  |
| RULE-25-DECOMPOSE | rule-decomposition | scope | ready | 25.0 Fortifications: decompose remaining documented scope |  |  |
| RULE-26-DECOMPOSE | rule-decomposition | scope | ready | 26.0 Minefields: decompose remaining documented scope |  |  |
| RULE-27-DECOMPOSE | rule-decomposition | scope | ready | 27.0 Desert raiders and commandos: decompose remaining documented scope |  |  |
| RULE-27-INTEGRATION | rule-implementation | mechanics | ready | 27.0 Desert raiders and commandos: integrate the existing leaf module and close documented deferrals |  |  |
| RULE-28-DECOMPOSE | rule-decomposition | scope | ready | 28.0 Prisoners: decompose remaining documented scope |  |  |
| RULE-28-INTEGRATION | rule-implementation | mechanics | ready | 28.0 Prisoners: integrate the existing leaf module and close documented deferrals |  |  |
| RULE-29-DECOMPOSE | rule-decomposition | scope | ready | 29.0 Weather: decompose remaining documented scope |  |  |
| RULE-30-DECOMPOSE | rule-decomposition | scope | ready | 30.0 Commonwealth Mediterranean fleet: decompose remaining documented scope |  |  |
| RULE-31-DECOMPOSE | rule-decomposition | scope | ready | 31.0 Rommel: decompose remaining documented scope |  |  |
| RULE-32-REFERENCE | rule-reference | scope | reference-only | 32.0 Abstract logistics and air |  |  |
| RULE-33-DECOMPOSE | rule-decomposition | scope | ready | 33.0 Air sequence of play: decompose remaining documented scope |  |  |
| RULE-34-DECOMPOSE | rule-decomposition | scope | ready | 34.0 Aircraft: decompose remaining documented scope |  |  |
| RULE-34-INTEGRATION | rule-implementation | mechanics | ready | 34.0 Aircraft: integrate the existing leaf module and close documented deferrals |  |  |
| RULE-35-DECOMPOSE | rule-decomposition | scope | ready | 35.0 Squadron ground support units: decompose remaining documented scope |  |  |
| RULE-35-INTEGRATION | rule-implementation | mechanics | ready | 35.0 Squadron ground support units: integrate the existing leaf module and close documented deferrals |  |  |
| RULE-36-DECOMPOSE | rule-decomposition | scope | ready | 36.0 Air facilities: decompose remaining documented scope |  |  |
| RULE-37-DECOMPOSE | rule-decomposition | scope | ready | 37.0 Flight: decompose remaining documented scope |  | #157 |
| RULE-37-INTEGRATION | rule-implementation | mechanics | ready | 37.0 Flight: integrate the existing leaf module and close documented deferrals |  |  |
| RULE-38-DECOMPOSE | rule-decomposition | scope | ready | 38.0 Aircraft maintenance: decompose remaining documented scope |  | #158 |
| RULE-39-DECOMPOSE | rule-decomposition | scope | ready | 39.0 Missions: decompose remaining documented scope |  | #159 |
| RULE-40-DECOMPOSE | rule-decomposition | scope | ready | 40.0 Fighter combat: decompose remaining documented scope |  | #160 |
| RULE-41-DECOMPOSE | rule-decomposition | scope | ready | 41.0 Bombing missions: decompose remaining documented scope |  | #161 |
| RULE-42-DECOMPOSE | rule-decomposition | scope | ready | 42.0 Non-combat missions: decompose remaining documented scope |  |  |
| RULE-43-DECOMPOSE | rule-decomposition | scope | ready | 43.0 Axis Italian/Aegean air bases: decompose remaining documented scope |  | #162 |
| RULE-44-DECOMPOSE | rule-decomposition | scope | ready | 44.0 Malta: decompose remaining documented scope |  | #163 |
| RULE-45-DECOMPOSE | rule-decomposition | scope | ready | 45.0 Air-to-air combat: decompose remaining documented scope |  | #164 |
| RULE-46-DECOMPOSE | rule-decomposition | scope | ready | 46.0 Anti-aircraft fire: decompose remaining documented scope |  | #165 |
| RULE-47-REFERENCE | rule-reference | scope | reference-only | 47.0 Abstract logistics |  |  |
| RULE-48-DECOMPOSE | rule-decomposition | scope | ready | 48.0 Logistics sequence of play: decompose remaining documented scope |  |  |
| RULE-49-DECOMPOSE | rule-decomposition | scope | ready | 49.0 Fuel: decompose remaining documented scope |  | #166 |
| RULE-50-DECOMPOSE | rule-decomposition | scope | ready | 50.0 Ammunition: decompose remaining documented scope |  | #167 |
| RULE-51-DECOMPOSE | rule-decomposition | scope | ready | 51.0 Stores: decompose remaining documented scope |  | #168 |
| RULE-52-DECOMPOSE | rule-decomposition | scope | ready | 52.0 Water: decompose remaining documented scope |  | #169 |
| RULE-53-DECOMPOSE | rule-decomposition | scope | ready | 53.0 Trucks and transport: decompose remaining documented scope |  | #170 |
| RULE-54-DECOMPOSE | rule-decomposition | scope | ready | 54.0 Supply coordination: decompose remaining documented scope |  |  |
| RULE-55-DECOMPOSE | rule-decomposition | scope | ready | 55.0 Ports and supply: decompose remaining documented scope |  | #171 |
| RULE-56-DECOMPOSE | rule-decomposition | scope | ready | 56.0 Axis naval convoys: decompose remaining documented scope |  | #174 |
| RULE-57-DECOMPOSE | rule-decomposition | scope | ready | 57.0 Commonwealth supply base: decompose remaining documented scope |  | #172 |
| RULE-58-REFERENCE | rule-reference | scope | reference-only | 58.0 Abstract air rules |  |  |
| RULE-59-DECOMPOSE | rule-decomposition | scope | ready | 59.0 Scenario introduction: decompose remaining documented scope |  |  |
| RULE-60-DECOMPOSE | rule-decomposition | scope | ready | 60.0 Scenario Group I: The Italians: decompose remaining documented scope |  |  |
| RULE-61-REFERENCE | rule-reference | scope | reference-only | 61.0 Scenario Group II: Desert Fox |  |  |
| RULE-62-REFERENCE | rule-reference | scope | reference-only | 62.0 Scenario Group III: Crusader |  |  |
| RULE-63-REFERENCE | rule-reference | scope | reference-only | 63.0 Scenario Group IV: El Alamein |  |  |
| RULE-64-DECOMPOSE | rule-decomposition | scope | ready | 64.0 Overall campaign: decompose remaining documented scope |  | #174 |
| RULE-65-REFERENCE | rule-reference | scope | reference-only | 65.0 Conclusion |  |  |
| PHASE-INITIATIVE-DETERMINATION | phase-integration | mechanics | complete | Initiative Determination Stage (`initiative-determination`) |  |  |
| PHASE-STRATEGIC-AIR-PLANNING | phase-integration | mechanics | blocked | Strategic Air Planning Stage (`strategic-air-planning`) |  |  |
| PHASE-AIR-DESIGNATION | phase-integration | mechanics | ready | Designation Phase (`air-designation`) |  |  |
| PHASE-AXIS-MALTA-AVAILABILITY | phase-integration | mechanics | ready | Axis Malta Availability Determination Phase (`axis-malta-availability`) |  |  |
| PHASE-STRATEGIC-MISSION-ASSIGNMENT | phase-integration | mechanics | ready | Strategic Mission Assignment Phase (`strategic-mission-assignment`) |  |  |
| PHASE-MALTA-RAID | phase-integration | mechanics | ready | Malta Raid Phase (`malta-raid`) |  |  |
| PHASE-NAVAL-CONVOY-STAGE | phase-integration | mechanics | blocked | Naval Convoy Stage (`naval-convoy-stage`) |  |  |
| PHASE-NAVAL-CONVOY-SCHEDULE | phase-integration | mechanics | ready | Naval Convoy Schedule Phase (`naval-convoy-schedule`) |  |  |
| PHASE-CONVOY-RESOLUTION | phase-integration | mechanics | blocked | Convoy Resolution Phase (`convoy-resolution`) |  |  |
| PHASE-CONVOY-RECONNAISSANCE | phase-integration | mechanics | ready | Naval Convoy Reconnaissance Segment (`convoy-reconnaissance`) |  |  |
| PHASE-CONVOY-LANE-ASSIGNMENT | phase-integration | mechanics | ready | Convoy Lane Assignment Segment (`convoy-lane-assignment`) |  |  |
| PHASE-CONVOY-BOMBING | phase-integration | mechanics | ready | Convoy Bombing Segment (`convoy-bombing`) |  |  |
| PHASE-STORES-EXPENDITURE | phase-integration | mechanics | blocked | Stores Expenditure Stage (`stores-expenditure`) |  |  |
| PHASE-FIRST-OPERATIONS-STAGE | phase-integration | mechanics | blocked | First Operations Stage (`first-operations-stage`) |  |  |
| PHASE-INITIATIVE-DECLARATION | phase-integration | mechanics | complete | Initiative Declaration Phase (`initiative-declaration`) |  |  |
| PHASE-WEATHER-DETERMINATION | phase-integration | mechanics | complete | Weather Determination Phase (`weather-determination`) |  |  |
| PHASE-ORGANIZATION | phase-integration | mechanics | blocked | Organization Phase (`organization`) |  |  |
| PHASE-WATER-DISTRIBUTION | phase-integration | mechanics | ready | Water Distribution Segment (`water-distribution`) |  |  |
| PHASE-REORGANIZATION | phase-integration | mechanics | ready | Reorganization Segment (`reorganization`) |  |  |
| PHASE-ATTRITION | phase-integration | mechanics | ready | Attrition Segment (`attrition`) |  |  |
| PHASE-CONSTRUCTION | phase-integration | mechanics | blocked | Construction Segment (`construction`) |  |  |
| PHASE-CONSTRUCTION-COMPLETION | phase-integration | mechanics | ready | Construction Completion Step (`construction-completion`) |  |  |
| PHASE-CONSTRUCTION-INITIATION-CONTINUATION | phase-integration | mechanics | ready | Construction Initiation/Continuation Step (`construction-initiation-continuation`) |  |  |
| PHASE-TRAINING | phase-integration | mechanics | blocked | Training Segment (`training`) |  |  |
| PHASE-TRAINING-COMPLETION | phase-integration | mechanics | ready | Training Completion Step (`training-completion`) |  |  |
| PHASE-TRAINING-INITIATION-CONTINUATION | phase-integration | mechanics | ready | Training Initiation/Continuation Step (`training-initiation-continuation`) |  |  |
| PHASE-SUPPLY-DISTRIBUTION | phase-integration | mechanics | ready | Supply Distribution Segment (`supply-distribution`) |  |  |
| PHASE-TACTICAL-SHIPPING | phase-integration | mechanics | ready | Tactical Shipping Segment (`tactical-shipping`) |  |  |
| PHASE-NAVAL-CONVOY-ARRIVAL | phase-integration | mechanics | ready | Naval Convoy Arrival Phase (`naval-convoy-arrival`) |  |  |
| PHASE-COMMONWEALTH-FLEET | phase-integration | mechanics | blocked | Commonwealth Fleet Phase (`commonwealth-fleet`) |  |  |
| PHASE-FLEET-ASSIGNMENT | phase-integration | mechanics | ready | Fleet Assignment Segment (`fleet-assignment`) |  |  |
| PHASE-FLEET-REPAIR | phase-integration | mechanics | ready | Fleet Repair Segment (`fleet-repair`) |  |  |
| PHASE-LAND-SUPPORT-AIR | phase-integration | mechanics | blocked | Land Support Air Phase (`land-support-air`) |  |  |
| PHASE-MISSION-ASSIGNMENT | phase-integration | mechanics | ready | Mission Assignment Segment (`mission-assignment`) |  |  |
| PHASE-MISSION-DEPLOYMENT | phase-integration | mechanics | ready | Mission Deployment Segment (`mission-deployment`) |  |  |
| PHASE-AIR-TO-AIR-RESOLUTION | phase-integration | mechanics | ready | Air-to-Air Combat Resolution Segment (`air-to-air-resolution`) |  |  |
| PHASE-FLAK-RESOLUTION | phase-integration | mechanics | ready | Flak Resolution Segment (`flak-resolution`) |  |  |
| PHASE-MISSION-COMPLETION | phase-integration | mechanics | ready | Mission Completion Segment (`mission-completion`) |  |  |
| PHASE-TACTICAL-RETURN-TO-BASE | phase-integration | mechanics | ready | Return to Base Segment (`tactical-return-to-base`) |  |  |
| PHASE-TACTICAL-MAINTENANCE | phase-integration | mechanics | ready | Tactical Maintenance Segment (`tactical-maintenance`) |  |  |
| PHASE-RESERVE-DESIGNATION | phase-integration | mechanics | ready | Reserve Designation Phase (`reserve-designation`) |  |  |
| PHASE-MOVEMENT-COMBAT | phase-integration | mechanics | blocked | Movement and Combat Phase (`movement-combat`) |  |  |
| PHASE-MOVEMENT | phase-integration | mechanics | ready | Movement Segment (`movement`) |  |  |
| PHASE-BREAKDOWN-DETERMINATION | phase-integration | mechanics | ready | Breakdown Determination Segment (`breakdown-determination`) |  |  |
| PHASE-COMBAT | phase-integration | mechanics | blocked | Combat Segment (`combat`) |  |  |
| PHASE-POSITION-DETERMINATION | phase-integration | mechanics | ready | Position Determination Step (`position-determination`) |  |  |
| PHASE-BARRAGE | phase-integration | mechanics | ready | Barrage Step (`barrage`) |  |  |
| PHASE-RETREAT-BEFORE-ASSAULT | phase-integration | mechanics | ready | Retreat Before Assault Step (`retreat-before-assault`) |  |  |
| PHASE-FORCE-ASSIGNMENT | phase-integration | mechanics | ready | Force Assignment Step (`force-assignment`) |  |  |
| PHASE-ANTI-ARMOR | phase-integration | mechanics | ready | Anti-Armor Step (`anti-armor`) |  |  |
| PHASE-CLOSE-ASSAULT | phase-integration | mechanics | ready | Close Assault Step (`close-assault`) |  |  |
| PHASE-RESERVE-RELEASE | phase-integration | mechanics | ready | Reserve Release Segment (`reserve-release`) |  |  |
| PHASE-TRUCK-CONVOY-MOVEMENT | phase-integration | mechanics | ready | Truck Convoy Movement Phase (`truck-convoy-movement`) |  |  |
| PHASE-COMMONWEALTH-RAIL-MOVEMENT | phase-integration | mechanics | ready | Commonwealth Rail Movement Phase (`commonwealth-rail-movement`) |  |  |
| PHASE-REPAIR | phase-integration | mechanics | blocked | Repair Phase (`repair`) |  |  |
| PHASE-TOWING | phase-integration | mechanics | ready | Towing Segment (`towing`) |  |  |
| PHASE-MAINTENANCE | phase-integration | mechanics | ready | Maintenance Segment (`maintenance`) |  |  |
| PHASE-PATROL | phase-integration | mechanics | ready | Patrol Phase (`patrol`) |  |  |
| PHASE-SECOND-OPERATIONS-STAGE | phase-integration | mechanics | blocked | Second Operations Stage (`second-operations-stage`) |  |  |
| PHASE-THIRD-OPERATIONS-STAGE | phase-integration | mechanics | blocked | Third Operations Stage (`third-operations-stage`) |  |  |
| PHASE-STRATEGIC-AIR-RECOVERY | phase-integration | mechanics | blocked | Strategic Air Recovery Stage (`strategic-air-recovery`) |  |  |
| PHASE-STRATEGIC-RETURN-TO-BASE | phase-integration | mechanics | ready | Return to Base Phase (`strategic-return-to-base`) |  |  |
| PHASE-STRATEGIC-AIRCRAFT-MAINTENANCE | phase-integration | mechanics | ready | Aircraft Maintenance Phase (`strategic-aircraft-maintenance`) |  |  |
| PHASE-END-OF-GAME-TURN | phase-integration | mechanics | complete | End of Game-Turn (`end-of-game-turn`) |  |  |
| MAP-A-BASE-DECOMPOSE | map-decomposition | map-section-a | ready | Map A: verify lattice and decompose 1,064 base-missing records into exact batches |  |  |
| MAP-A-FEATURES-DECOMPOSE | map-decomposition | map-section-a | ready | Map A: inventory and decompose remaining feature layers |  |  |
| MAP-B-BASE-DECOMPOSE | map-decomposition | map-section-b | ready | Map B: verify lattice and decompose 962 base-missing records into exact batches |  |  |
| MAP-B-FEATURES-DECOMPOSE | map-decomposition | map-section-b | ready | Map B: inventory and decompose remaining feature layers |  |  |
| MAP-C-BASE-DECOMPOSE | map-decomposition | map-section-c | ready | Map C: verify lattice and decompose 731 base-missing records into exact batches |  | #188 |
| MAP-C-FEATURES-DECOMPOSE | map-decomposition | map-section-c | ready | Map C: inventory and decompose remaining feature layers |  |  |
| MAP-D-BASE-DECOMPOSE | map-decomposition | map-section-d | ready | Map D: verify lattice and decompose 1,026 base-missing records into exact batches |  |  |
| MAP-D-FEATURES-DECOMPOSE | map-decomposition | map-section-d | ready | Map D: inventory and decompose remaining feature layers |  |  |
| MAP-E-BASE-DECOMPOSE | map-decomposition | map-section-e | ready | Map E: verify lattice and decompose 822 base-missing records into exact batches |  |  |
| MAP-E-FEATURES-DECOMPOSE | map-decomposition | map-section-e | ready | Map E: inventory and decompose remaining feature layers |  |  |
| SI-018 | source-ruling | scope | needs-human | SI-018: chart [17.4] row −4 prints no cell covering roll 56 |  |  |
| SI-019 | source-ruling | scope | needs-human | SI-019: chart [17.6] (Training) values read inconsistently |  |  |
| SI-020 | source-ruling | scope | needs-human | SI-020: chart [27.92] (Raid on Rommel Table) absent from the S1 printing |  |  |
| SI-021 | source-ruling | scope | needs-human | SI-021: rule 28.15 Store Point rounding for non-multiples of five Prisoner Points |  |  |
| CLI-ACTION-SCHEMA | project-component | cli | ready | Define the CLI action and query schema for implemented CNA actions |  |  |
| AI-POLICY-MATRIX | project-component | ai | ready | Write the canonical AI policy matrix for implemented CNA decisions |  |  |
| SETUP-OA-LINKING | project-component | data | ready | Link existing OA, deployment, formation-chart, and counter records |  |  |
| REPLAY-CANONICAL-GOLDEN-PATH | project-component | mechanics | blocked | Extend checkpoint and replay verification to a source-linked CNA golden path |  |  |
| GATE-01 | validation-gate | data | blocked | Validation gate 1: Complete maps, counters, OA/arrival charts, and Section 60 setup transcribed and independently checked. |  |  |
| GATE-02 | validation-gate | data | ready | Validation gate 2: September 1979 errata overlaid; later-errata research closed by user waiver SI-013 (2026-12-25). |  |  |
| GATE-03 | validation-gate | scope | blocked | Validation gate 3: Every canonical case/chart linked to code and tests above. |  |  |
| GATE-04 | validation-gate | mechanics | blocked | Validation gate 4: Human and AI actions share one legal-action generator and validator. |  |  |
| GATE-05 | validation-gate | mechanics | blocked | Validation gate 5: Versioned checkpoints, seeded RNG, append-only events, and divergence-checking replay implemented. |  |  |
| GATE-06 | validation-gate | mechanics | blocked | Validation gate 6: At least one full 111-turn-or-earlier-terminal campaign completed from official setup and replayed deterministically. |  |  |
| GATE-07 | validation-gate | ai | blocked | Validation gate 7: Full-campaign AI batch reports include unfinished games, limitations, sample sizes, and uncertainty. |  |  |
| GATE-08 | validation-gate | scope | reference-only | Validation gate 8: No action-limit result is reported as a draw, victory, or successful validation. |  |  |
