# Source issues and ambiguity log

This log records issues that must not be silently resolved from memory, geography, secondary summaries, or another wargame.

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
- **Current handling:** all 43 factual OA rows are transcribed in `src/scenario/italian-oa.ts`, with source references and validation in `test/italian-oa.test.ts`. `N` remains a normal-TOE reference to the characteristics charts rather than an invented numeric strength. This closes the missing-source blocker; linking the remaining characteristics and setup mechanics is still implementation work.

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

## Transcription verification note

OCR is used only to locate candidate text. Dense tables, map letters, parentheses, unit identifiers, and dice ranges must be checked against rendered source pages. Ambiguities that remain after S1/S2/S4 comparison stay in this log rather than being filled by assumption.
