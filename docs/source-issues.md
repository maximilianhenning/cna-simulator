# Source issues and ambiguity log

This log records issues that must not be silently resolved from memory, geography, secondary summaries, or another wargame.

Under the user's standing direction, unclear primary data is first checked against duplicate printings and zoomed source reads. If it remains unclear, community consensus may be sought and recorded as non-authoritative evidence; if no consensus exists, an explicit project decision may be made and recorded here. Neither community interpretations nor project decisions are official errata.

## SI-001 — Benghazi hex conflict — RESOLVED BY USER-DIRECTED PROJECT RULING

- **S1, Summary of Important Locations, PDF 73:** visually verified as `A4827`.
- **S1, Case 60.31, PDF 78:** visually verified as `B4827` for the initial Benghazi Garrison deployment.
- **S2/S4, September 1979 errata/addenda, Case 60.31:** correct a duplicated XXI Corps Artillery entry; neither resolves the Benghazi hex.
- **Project ruling, 2026-12-24:** the user explicitly selected `A4827` from the location summary for the canonical Section 60 setup. This is a project decision, **not official errata**.
- **Current handling:** `VICTORY_LOCATIONS` uses `A4827`, retains `B4827` and both source references for audit, and records the user-directed resolution. `findCampaignDataIssues()` no longer reports this as unresolved.

## SI-002 — Omitted Italian division OA sheets — RESOLVED BY S4

- **S2, Case 4.44b, errata PDF page 1:** states that OA sheets for the entire Italian Sirte, Cirene, and Marmarica divisions were left out. The S2 copy does not contain the referenced sheets.
- **S4, complete September 1979 Addenda:** page 3 contains Sirte and Marmarica; page 4 contains Cirene. All three tables were visually verified.
- **S1, PDF 149:** supplies the ID code and TOE for the attached LXII(L) and LXIII(L) tank battalions whose addenda rows leave those columns blank.
- **Current handling:** all 43 factual OA rows are transcribed in `src/scenario/italian-oa.ts`, with source references and validation in `test/italian-oa.test.ts`. The five required characteristics rows (`b`, `u`, `bb`, `aaa`, `bbb`) are cross-checked between S1 PDF 136 and PDF 169–170 in `src/scenario/italian-characteristics.ts`; zoomed primary-source reads resolve headquarters `b` as Close Assault `0/(1)` and maximum TOE `(1)`. All 29 normal-TOE OA units now resolve to their printed chart maximums with parentheses preserved. This closes the missing-source and normal-TOE blockers for these formations; the remaining characteristics rows and setup mechanics are still implementation work.

## SI-003 — Italian flying-boat identifier — RESOLVED BY ERRATA

- **S1, Case 60.32, PDF 78:** the scan/OCR is ambiguous and can read `2S01`.
- **S2/S4, Case 60.32:** explicitly say the plane listed as `2S01`/`2501` should be `Z501`.
- **Current handling:** use `Z501` with both references when initial air data is transcribed.

## SI-004 — Commonwealth initial fleet lists — RESOLVED BY ERRATA

- **S1, Case 60.45, PDF 79:** the first paragraph states one battleship, three cruisers, and seven destroyers; following deployment lists contain conflicting totals.
- **S2/S4, Case 60.45:** state that only the first paragraph is correct and say to ignore the information beginning with “The following units are available….”
- **Current handling:** use one battleship, three cruisers, and seven destroyers, deployed according to the Section 30 fleet schedule. Do not use the conflicting lists.

## SI-005 — Commonwealth truck placement region — RESOLVED BY USER-DIRECTED PROJECT RULING

- **S1, Case 60.43, PDF 78:** one truck row reads only “Anywhere, maps” and lists 15 Light, 40 Medium, and 5 Heavy Truck Points. High-resolution visual inspection did not reveal map-section letters after “maps.”
- **S2/S4:** no correction for this row was found.
- **Project ruling, 2026-12-24:** the user directed that “All map regions” works. The canonical project interpretation is any hex on game maps **A–E**. This is a project decision, **not official errata**.
- **Current handling:** the original label and `issueId` remain for audit, `mapSections` is `A–E`, and the resolution is recorded. `findInitialSupportDataIssues()` no longer reports the row as unresolved. Case 59.43–59.45 placement, air-facility, initial-loading, and stacking restrictions still apply; the region ruling does not waive them.

## SI-006 — “Anywhere in Libya” deployment grouping — RESOLVED BY USER-DIRECTED PROJECT RULING

- **S1, Case 60.31, PDF 78:** the row reads `1/1AR; 2/1AR; 3/1AR; 4/1AR; XXI Cp; XXVI Cp 4/1AR; XXI Cp (Ar)`. The lack of a separator in `XXVI Cp 4/1AR` is present in the scan and repeated OCR/image reads.
- **S2/S4, Case 60.31:** note that XXI Corps Artillery is listed twice, but do not explain the run-together `XXVI Cp 4/1AR` entry or explicitly identify which XXI entry to omit.
- **Project ruling, 2026-12-24:** the user selected “Parent + subordinate”: `XXVI Cp` is the parent of `4/1AR`, and XXI Corps Artillery is counted once. The canonical project data therefore contains one `4/1AR` counter with `parentUnitLabel: 'XXVI Cp'`, one `XXVI Cp`, and one `XXI Cp`. This is a project decision, **not official errata**.
- **Current handling:** all seven printed entries remain in `printedEntries` for audit, while `units` contains the six distinct counters. `findInitialDeploymentDataIssues()` validates the parent link and no longer reports the issue as unresolved.

## SI-007 — Weather chart alignment and final Game-Turn 111 — RESOLVED BY USER-DIRECTED PROJECT RULING

- **S1, Case 64.2, PDF 88:** both campaign games end with completion of the third Operations Stage of Game-Turn 111.
- **S1, Case 29.1, PDF 41:** Spring runs from March III through June II, Summer from June III through September II, Fall from September III through December II, and Winter from December III through March II.
- **S1, chart 29.61, PDF 101:** the printed Game-Turn ranges are misaligned with the named season rows, and the last printed range ends at Game-Turn 110 rather than 111. The printed ranges are retained in `WEATHER_TABLE` for audit, not used as the canonical season mapping.
- **S4, Cases 29.1 and 29.61, PDF 2:** Case 29.61 says the chart is “completely backwards” and refers to Case 29.1. The addenda is internally inconsistent: Case 29.1 says Spring is March III–June II, while the Case 29.61 parenthetical says March IV–June III.
- **Project ruling:** the user explicitly selected the season-named rows using **Case 29.1**, ignoring the backwards printed Game-Turn columns. Final Game-Turn 111 is treated as Winter. This resolves both the addenda endpoint conflict in favor of Case 29.1 and the missing final-turn row as a project decision, **not official errata**.
- **Current handling:** `seasonForGameTurn()` implements the Case 29.1 cycle, `WEATHER_PROJECT_RULINGS['SI-007']` records the final-turn decision, and `determineWeather()` attaches `SI-007` to turn-111 results. `test/weather.test.ts` covers every season boundary, all valid two-die results, and turn 111. `findWeatherDataIssues()` returns no unresolved data issues.

## SI-008 — Exact-half tied-unit cohesion averages — RESOLVED BY USER-DIRECTED PROJECT RULING

- **S1, Case 6.27, PDF 13:** tied largest units add their cohesion levels and divide by the number of contributing counters. The official example rounds `-2 / 3` to `-1`, but neither the case nor its example defines an exact-half result such as `-1 / 2` or `+1 / 2`.
- **S2/S4, September 1979 errata/addenda:** no rounding clarification for Case 6.27 was found.
- **Project ruling:** the user explicitly selected rounding exact halves **away from zero**, with all other fractions rounded to the nearest integer. Thus `-0.5` becomes `-1` and `+0.5` becomes `+1`. This is a project decision, **not official errata**.
- **Current handling:** `battleCohesion()` uses integer quotient/remainder arithmetic rather than floating-point rounding, normalizes rounded zero to `0`, and preserves the individual input unit records. `COHESION_PROJECT_RULINGS['SI-008']` records the decision. `test/cohesion.test.ts` covers the official example, positive and negative exact halves, non-half fractions, and unique-largest-unit behavior.

## SI-009 — Grouped supply-dump construction costs — RESOLVED BY INDEPENDENT PROJECT DECISION

- **S1, Case 6.3, PDF 96:** the compressed printed row reads `Construct a Real or Dummy/Non-Dump Supply Dump` with cost `3/2`. It is not typographically clear whether this is a fraction or grouped alternatives.
- **S1, Case 24.9, PDF 37:** explicitly requires three CP for a real supply dump and three CP for a dummy supply dump; it also permits supplies in a hex without a constructed dump.
- **Community check, 2026-12-24:** exact-phrase web searches and BoardGameGeek/Reddit searches for the row, `Non-Dump`, `3/2`, and dummy-dump CP costs located no community consensus. No secondary mechanic was adopted.
- **Project decision:** interpret the grouping as **real or dummy dump = 3 CP; non-dump = 2 CP**, not 1.5 CP. This is an independent project decision under the user's standing direction, **not official errata**.
- **Current handling:** `CP_COST_ROWS` preserves one printed row ID with `real-or-dummy` and `non-dump` variants. `CP_COST_PROJECT_RULINGS['SI-009']` records the decision and `test/cp-costs.test.ts` verifies both values and their audit metadata.

## SI-010 — Airdrop chart costs versus Addenda 42.47 — RESOLVED BY INDEPENDENT PROJECT DECISION

- **S1, Case 6.3, PDF 96:** lists paradrop paratroops at `0` CP and paradrop commandos at `5` CP.
- **S1, Case 42.47, PDF 60:** says airdropped combat units may not voluntarily exceed their CPA in the drop Operations Stage.
- **S4, Case 42.47 addition, PDF 2:** says units that have been airdropped are considered to have used `5` CP already. The interaction with the chart's `0` and `5` values is not explicit.
- **Community check, 2026-12-24:** searches for Case 42.47, the exact addendum phrase, and airdropped-unit five-CP discussions located no community consensus. No secondary mechanic was adopted.
- **Project decision:** treat the addendum as a **minimum total of 5 expended CP after any airdrop**, not an additional 5 CP. Thus `0 → 5`, `5 → 5`, and higher existing expenditure is unchanged. This is an independent project decision under the user's standing direction, **not official errata**.
- **Current handling:** original chart values remain unchanged in `CP_COST_ROWS`; `applyAirdropCpConsideration()` implements the minimum-total overlay. `CP_COST_PROJECT_RULINGS['SI-010']` and `test/cp-costs.test.ts` preserve the decision and boundary tests.

## SI-011 — Patrol Phase eligibility conflict — RESOLVED BY INDEPENDENT PROJECT DECISION

- **S1, Section 33 M, PDF 51:** permits patrols if the Phasing Player “has not engaged in Assault.”
- **S1, Section 48 M, PDF 67:** permits patrols only “if there has been no combat in the current Operations Stage.”
- **Community check, 2026-12-24:** exact-phrase web and BoardGameGeek searches for both patrol conditions located no community consensus. No secondary mechanic was adopted.
- **Project decision:** the combined Land + Air + Logistics campaign uses the stricter Logistics condition, **no combat in the current Operations Stage**. The Air no-assault wording remains recorded as `alternateConditionIds` rather than being discarded. This is an independent project decision under the user's standing direction, **not official errata**.
- **Current handling:** `src/scenario/sequence.ts` stores the selected condition, alternate, sources, and `SI-011` on the patrol node. `SEQUENCE_PROJECT_RULINGS['SI-011']` and `test/sequence.test.ts` record and verify the decision.

## SI-012 — Engineer minefield-entry CP conflict — RESOLVED BY INDEPENDENT PROJECT DECISION

- **S1, Case 6.3, PDF 96:** the general capability-point chart gives enemy-minefield engineer entry rates of **2 CP non-motorized / 4 CP motorized**.
- **S1, Case 23.21, PDF 36:** the engineer rules instead give **3 CP non-motorized / 6 CP motorized** for enemy minefields.
- **S1, Case 26.24, PDF 38:** the minefield-specific rule gives a flat **4 CP** for engineers entering an enemy minefield; the Terrain Effects Chart in Case 8.37, PDF 70, separately lists ordinary friendly/enemy entry as `+1/+4` and `+4/CPA` for non-motorized/motorized units.
- **S2/S4, September 1979 errata/addenda:** no correction resolving these three engineer rates was found.
- **Community check, 2026-12-24:** searches for the conflicting case numbers and minefield-entry rates located no established community consensus. The promising BoardGameGeek thread https://boardgamegeek.com/thread/565953/minefields could not be opened by the web tool because automated access is disallowed; it was not retried or accessed through a mirror, archive, cache, or proxy. The thread therefore supplies no adopted mechanic.
- **Project decision:** use the minefield-specific **Case 26.24** rates for canonical play: engineers pay **0 additional CP for a friendly minefield and 4 CP for an enemy minefield**, regardless of motorization. Other units use the Case 8.37 chart rates. This is an independent project decision under the user's standing direction, **not official errata**.
- **Current handling:** `minefieldEntryAdditionalCp()` implements the selected rates while `TERRAIN_PROJECT_RULINGS['SI-012']` preserves the Case 6.3 and Case 23.21 alternatives and the inaccessible-thread limitation. `test/terrain.test.ts` covers engineer and non-engineer, friendly and enemy, and motorized and non-motorized cases. This is an entry-cost helper only; movement legality, minefield effects, removal, and engine integration remain unimplemented.

## SI-013 — Later errata (S5, *Strategy & Tactics* #78) unavailable — RESOLVED BY USER-DIRECTED PROJECT DECISION

- **Issue:** the N1 article index lists later CNA errata in *Strategy & Tactics* #78 (January/February 1980), page 37, "Errata / Addenda Available Updates" by Eric Goldberg (source S5). The article text could not be located through any accessible source despite repeated searches across sessions (spigames.net errata menu and downloads page, web searches). Its contents and applicability are unverified.
- **User direction, 2026-12-25:** the user stated they cannot find S5 anywhere either and directed the project to **proceed without it**.
- **Project decision:** the canonical rules baseline is the original SPI 1979 printing (S1) plus the September 1979 errata/addenda (S2/S4). Later-errata completeness is an **accepted, documented limitation**, not a resolved question. This is a user-directed project decision, **not official errata**, and must never be presented as evidence that no later corrections exist.
- **Current handling:** S5 is no longer a completion blocker. docs/sources.md and docs/rules-coverage.md record the waiver. If S5 content is discovered later, it must be overlaid as errata with full source references and any affected transcriptions re-checked.
- **Residual risk:** any mechanics altered by the missing later errata would be implemented from the September 1979 baseline until such content surfaces.

## SI-014 — Agedabia/Agapobia spelling variants — RESOLVED BY RECORDED PROJECT DECISION

- **Issue:** S1 prints the Map A location at hex A2629 with two spellings: "Agedabia"
  (PDF 71 Section 37 Example 2; PDF 80) and "Agadabia" (PDF 79; PDF 80 landing-strip
  list; PDF 82). Two independent visual reads of the Summary of Important Locations
  cell (PDF 73) disagreed; a 4x zoom read gives "Agedabia".
- **Current handling:** `src/scenario/locations.ts` records primary name "Agedabia"
  with name variant "Agadabia"; the hex ID A2629 is consistent across all printings,
  so there is no mechanical impact. This is a spelling variant within S1, not
  official errata; no community consensus was sought (low-impact editorial variant).
- **Note:** the PDF 71 example's route legs (A2629→B2629→…→E2629) confirm A2629 as
  the starting hex; no conflicting hex ID exists for this location.

## SI-015 — Fractional CP accumulation and DP on fractional excess — RESOLVED BY INDEPENDENT PROJECT DECISION

- **Issue:** the Terrain Effects Chart (S1 Case 8.37, PDF 70) prints fractional movement costs (road/major-city motorized entry = ½ CP; S1 8.31 PDF 14 confirms "½ CP for roads"), and S1 8.46 (PDF 15) plus the S4 addenda halve terrain/hexside costs on tracks. S1 6.14 (PDF 12) directs players to track CPs expended, and 6.21 (PDF 13) earns one Disorganization Point "for each Capability Point that a unit uses over its CPA" — but no case states how fractional expenditure accumulates against an integer CPA or how DP are earned on a fractional excess.
- **Duplicate printings check, 2026-12-26:** S1 PDF 12-18 read visually column-by-column; the archive.org full-text duplicate printing was searched for every rounding rule. The rulebook states rounding explicitly where intended — 18.24 (half CPA "rounded down"), 32.17 ("rounding upwards"), 21.35 ("All Breakdown fractions are rounded up"), 49.13 (fuel groups of 5 CP "or fraction thereof") — and states none for CP expenditure or DP on fractional excess. S6.1 agrees with S1 on all fractional cost values.
- **Community check, 2026-12-26:** web searches for CNA fractional/half CP rounding and DP on fractional excess located no community consensus; secondary coverage (Bell of Lost Souls CPA article) confirms ½ CP costs exist and gives only integer DP examples. No secondary mechanic was adopted.
- **Project decision:** (1) fractional CP expenditure is tracked **exactly at half-CP granularity** with no per-entry rounding — every sourced fractional cost is a half (printed ½ costs; track halving of integer costs), and halving never applies to an already-fractional base (road and track are mutually exclusive surfaces; 8.33 track movement ignores other hex terrain), so half-CP units are exact for all sourced costs; any evaluation producing a finer fraction fails loudly instead of rounding. (2) DP on excess use **ceiling per commenced CP**: each commenced CP over CPA earns 1 DP (0.5 over → 1 DP; cumulative DP = ceil(total excess)), because S1 6.0 states unconditionally that exceeding CPA "will affect a unit's Cohesion, earning it Disorganization Points", while 6.21 — unlike 49.13 — does not say "or fraction thereof". This is an independent project decision under the user's standing direction, **not official errata**.
- **Alternatives preserved:** floor (only whole CPs over earn DP — rejected: contradicts 6.0's unconditional statement); exact fractional DP (rejected: cohesion levels are integers per 6.22/6.23 examples); per-entry rounding of fractional costs (rejected: contradicts the printed ½ CP costs).
- **Current handling:** `COHESION_PROJECT_RULINGS['SI-015']` records the decision; `expendCapabilityPoints` computes DP as ceil(newExcess) − ceil(previousExcess) (identical for integer inputs); capability state validates half-CP granularity; TEC evaluation fails loudly on any finer fraction. Affected mechanics: movement cost payment (M3) and any future fractional cost.

## SI-016 — Simultaneous Contact and Engaged break-off CP — RESOLVED BY USER-DIRECTED PROJECT DECISION

- **Issue:** S1 8.15 (PDF 14) states 2 CP for Contact **or** 4 CP for Engaged; 8.24 uses the same break-off payment wording, and 8.64–8.66 (PDF 15) assign the respective costs. No case explicitly determines whether a preserved phase-start Contact marker and a new segment Engaged marker create one higher-cost obligation or two cumulative charges.
- **Duplicate printings check:** PR #84's visual review reports that S1 and S6.1 PDF 14–15 agree on the relevant wording; neither supplies an explicit maximum or additive formula.
- **Community check, 2026-12-27:** exact-phrase searches covering 8.65/8.66, Breaking Off with 2 CP, Contact/Engaged with 2/4 CP, simultaneous obligations, Reddit, and BoardGameGeek located no community consensus. The accessible [Bell of Lost Souls combat article](https://www.belloflostsouls.net/2026/04/the-combat-of-the-logistical-nightmare-of-the-campaign-for-north-africa.html) says Engaged units incur extra expenditures but gives no simultaneous formula; the [companion logistics article](https://www.belloflostsouls.net/2026/04/the-logistics-of-the-logistical-nightmare.html) discusses ordinary movement CP only. BoardGameGeek threads 3653400 and 582714 denied automated access and were not bypassed through mirrors, archives, caches, or proxies. The accessible Archive.org duplicate-text result truncated before section 8 and supplied no new evidence. Rulebook copies were not treated as community consensus, and no secondary mechanic was adopted.
- **Project ruling:** after that research, the user selected **Higher cost only**. When phase-start Contact and segment Engaged coexist, charge one break-off obligation at the higher applicable cost: `max(2, 4) = 4 CP`, not `2 + 4 = 6 CP`. Contact/Contact remains 2 CP and Engaged/Engaged remains 4 CP. This is an explicit project interpretation, **not official errata**; the printed 2 CP and 4 CP values are unchanged.
- **Alternatives preserved:** additive charging (2 + 4 = 6 CP) was not selected. Deferring the decision after the completed research was also not selected.
- **Implementation handoff:** PR #84 contains the higher-cost evaluation and the cycle-0 regression (4 CP break-off + 2 CP terrain = 6 CP total, not 8 CP). The worker must cite SI-016 in the PR, coverage, and progress documentation; remove provisional wording; merge the updated policy #31; and rerun final validation and clean checks. Policy #31 now allows `test/mechanics/movement-cycle.test.ts` and adds S1 PDF 96 (chart 6.3). PDF 24 is deliberately not added because 15.81 expiry is split into issue #89.

## SI-017 — Parenthesized formation-chart quantities — RESOLVED BY USER-DIRECTED PROJECT DECISION

- **Issue:** chart 19.33 uses parenthesized quantity notation such as `(2)`, but the rule text does not explicitly define whether parentheses change how those quantities count toward a parent formation's 19.3 capacity.
- **Duplicate printings check:** the original worker recorded S1 PDF 29 / S6.1 PDF 29 for cases 19.21/19.28 and chart 19.33 on S6.6 PDF 32 / S1 PDF 175 as visually checked; neither supplies an additional parenthesized-quantity formula.
- **Project ruling, 2026-12-31:** the user selected the **literal-sum reading**. Capacity is the sum of the printed `quantity.value` for every matching composition symbol. The `parenthesized` flag remains recorded for audit, but it does not apply a multiplier, exclusion, or other transformation. This is an explicit project decision, **not official errata**.
- **Current handling:** `formationCapacityForSymbol()` implements that literal sum and `FORMATION_ASSIGNMENT_PROJECT_RULINGS` records SI-017. A composition entry with no printed quantity at all, such as the row-01 tick mark, still fails loudly with `MissingCanonicalDataError`; SI-017 does not invent a value for it.

## SI-018 — chart [17.4] row −4 prints no cell covering roll 56 — needs-human

- **Issue:** chart [17.4] (Morale Modifier Table, S1 PDF 100 top-left) transcribes cleanly for 25 of 26 rows: each covers all 36 valid two-dice rolls (11–66, digits 1–6). Row −4, however, prints cells covering only 35 rolls — valid roll **56** falls in a gap between the printed "42…55" and "61…66" cells. The printed gap is transcribed literally; it is not yet ruled what result roll 56 in row −4 should produce.
- **Evidence:** S1 PDF 100, top-left chart, row labeled −4; verified against zoomed renders of the page (row −4 gap re-checked at 800 dpi during issue #148). Arithmetic cross-check: all other rows sum to exactly 36 valid rolls, row −4 sums to 35 with the single missing roll 56.
- **Current handling:** `moraleChartResult(-4, 56)` in `src/scenario/mechanics/morale.ts` throws a `RangeError` citing SI-018 rather than inventing a result; `validateMoraleChartData()` pins the gap (row −4 must cover exactly 35 rolls with 56 absent). Needs a human ruling on the intended cell before any close-assault integration consumes that cell.

## SI-019 — chart [17.6] (Training) values read inconsistently — needs-human

- **Issue:** chart [17.6] (S1 PDF 100, top-right) prints the Operations Stages of training required per unit type (17.34). Two independent zoomed reads of the same page disagreed on at least two entries (Commando read as 12 vs 10; a Commonwealth entry read as 6 vs 12). Because the conflict could not be resolved from the available renders, the values are **not transcribed**.
- **Evidence:** S1 PDF 100, top-right chart; conflicting zoomed renders recorded during issue #148 (page-image reading was unavailable in the worker session, so no third read could be taken).
- **Current handling:** `trainingStagesRequiredByChart17_6()` in `src/scenario/mechanics/morale.ts` throws an `Error` citing SI-019 instead of returning invented values. The rest of 17.3 (17.33 no-CP rule, 17.34 +1-per-completed-period capped at designated Basic Morale, 17.35 ≥ ½ TOE presence) is implemented and tested independently of the chart values. Needs a human re-read of S1 PDF 100.

## SI-020 — chart [27.92] (Raid on Rommel Table) absent from the S1 printing — needs-human

- **Issue:** rule 27.63 (S1 PDF 39) cross-refers the two-dice Raid on Rommel roll to a "Raid on Rommel Table", but no chart [27.92] appears anywhere in the S1 printing: the S1 index (PDF 111) lists only charts [27.91] and [27.93] for section 27, and the section-27 pages (S1 PDF 38–40, 98, 103) contain no Rommel raid table.
- **Evidence:** S1 PDF 39 case 27.63 cross-reference text; S1 PDF 111 index; S1 PDF 98 and S1 PDF 103 (the only section-27 charts present, both visually verified against rendered page images during issue #152).
- **Current handling:** `rollRommelRaidDice()` in `src/engine/cna/desert-raiders.ts` returns the two rolled dice with `table: 'cna.27.92-untranscribed'` rather than inventing table contents; rule ID `cna.27.92` is pinned in `DESERT_RAIDERS_RULE_IDS` with the gap documented. Needs a human ruling — or a source printing that actually contains chart [27.92] — before the Raid on Rommel result can be resolved.

## SI-021 — [30.15] "west of hexrow xx29 on Map B" direction vs the glossed [30.23] Derna example — needs-human

- **Issue:** rule 30.15 (S1 PDF 41) forbids fleet placement "west of hexrow xx29 on Map B", but the glossed bombardment example in 30.23 (S1 PDF 42) places Valiant and Ajax at Derna, which is Map B hex B5925 (eastWest 25). Per the binding coordinate convention in `docs/map-coordinate-system.md` (hex digits 3–4, eastWest, INCREASE EASTWARD — e.g. Tobruk C4807 at 23.98°E vs Sidi Barrani at ~25.9°E; Jalo B0513 21.55°E west of Derna B5925 22.63°E), hexrow xx29 is the eastern limit and "west of xx29" means eastWest < 29, which would make Derna (B5925) a forbidden placement — contradicting the printed 30.23 example that bombards Derna from ships at sea nearby.
- **Evidence:** S1 PDF 41 case 30.15 text; S1 PDF 42 case 30.23 Derna example; `docs/map-coordinate-system.md` (binding EW-increases-eastward evidence: Tobruk C4807 23.98°E, Sidi Barrani ~25.9°E, Jalo B0513 21.55°E, Derna B5925 22.63°E); `parseHexId` in `src/scenario/map-grid.ts` (digits 3–4 = eastWest).
- **Current handling:** `isWestOfMapBHexRow29()` in `src/engine/cna/mediterranean-fleet.ts` implements the literal reading `mapSection === 'B' && eastWest < 29` (forbidden), so `shipMayBePlacedInHex('B5925')` (Derna) returns false while 'B6031' and 'B2929' return true; the 30.23 golden `VALIANT_AJAX_DERNA_EXAMPLE_30_23` records target hex 'B5925' only as the bombardment target, not a placement. Needs a human re-read of S1 PDF 41–42 (and possibly the Map B hexrow numbering on the printed map) before Derna-adjacent placement legality can be settled; no values invented.

## SI-022 — [30.36] "below 50%" port-exit ban vs repair-target prose "better than 50%" — needs-human

- **Issue:** rule 30.36 (S1 PDF 42) states a ship whose gun rating is "below 50%" of its face value may not leave port, while the repair prose in 30.3 (S1 PDF 42) describes repair as restoring a ship to "better than 50%" — the two phrasings disagree at exactly 50% (strictly below vs strictly above), leaving the exactly-50% boundary ambiguous.
- **Evidence:** S1 PDF 42 case 30.36 text; S1 PDF 42 case 30.3 repair paragraph.
- **Current handling:** `mayLeavePort()` in `src/engine/cna/mediterranean-fleet.ts` implements the literal 30.36 strict reading — a ship at exactly 50% (`gunRating * 2 === faceGunRating`) MAY leave port; only strictly below 50% is blocked. Boundary pinned by tests in `test/mechanics/mediterranean-fleet.test.ts`. Needs a human ruling if the intended boundary is "50% or less may not leave".

## Sequence printing resolutions

These are not independent rule changes:

- **Non-phasing player label:** use Player B, supported by the Air and Land movement sequences; the Logistics sequence prints Player A in this single label.
- **Rail movement reference:** use Case 8.7, which is the actual Rail Movement section and the Air sequence reference. Logistics Case 8.9 is Motorized Units/Trucks.
- **Commonwealth production planning:** use one month under official S4 Case 20.72, which also matches the Air sequence; the Logistics two-month printing is superseded by that addendum.

All three are encoded in `SEQUENCE_EDITORIAL_RESOLUTIONS` and tested in `test/sequence.test.ts`.

## Transcription verification note

OCR is used only to locate candidate text. Dense tables, map letters, parentheses, unit identifiers, and dice ranges must be checked against rendered source pages. Ambiguities that remain after S1/S2/S4 comparison stay in this log rather than being filled by assumption.
