# Source issues and ambiguity log

This log records issues that must not be silently resolved from memory, geography, secondary summaries, or another wargame.

## SI-001 — Benghazi hex conflict — UNRESOLVED

- **S1, Summary of Important Locations, PDF 73:** visually verified as `A4827`.
- **S1, Case 60.31, PDF 78:** visually verified as `B4827` for the initial Benghazi Garrison deployment.
- **S2, September 1979 errata, Case 60.31:** corrects a duplicated XXI Corps Artillery entry; it does not resolve the Benghazi hex.
- **Impact:** canonical initial deployment, geographical occupation, and supply-route validation.
- **Current handling:** `VICTORY_LOCATIONS` retains the location-summary value and the conflicting value with both source references. `findCampaignDataIssues()` reports the conflict. No canonical initial setup may be generated until this is resolved.

## SI-002 — Omitted Italian division OA sheets — UNRESOLVED / MISSING SOURCE DATA

- **S2, Case 4.44b, errata PDF page 1:** states that OA sheets for the entire Italian Sirte, Cirene, and Marmarica divisions were left out and says “See below.”
- **Supplied S1 PDF:** Section 60.31 deploys 63 Cirene and 62 Marmarica and the reinforcement schedule includes 61 Sirte, but the complete division OA sheets were not found in the 192-page scan. References to attached tank battalions do not replace the missing division data.
- **Supplied S2 PDF:** four pages; page images were inspected. The omitted OA sheets are not present.
- **Impact:** official initial setup, unit characteristics, formation assignment/attachment, replacements, and full-campaign play for these formations.
- **Current handling:** no stats or organization are invented. Canonical setup remains blocked pending the omitted sheets or another authoritative source containing their complete factual data.

## SI-003 — Italian flying-boat identifier — RESOLVED BY ERRATA

- **S1, Case 60.32, PDF 78:** the scan/OCR is ambiguous and can read `2S01`.
- **S2, Case 60.32:** explicitly says the plane listed as `2501` should be `Z501`.
- **Current handling:** use `Z501` with both references when initial air data is transcribed.

## SI-004 — Commonwealth initial fleet lists — RESOLVED BY ERRATA

- **S1, Case 60.45, PDF 79:** the first paragraph states one battleship, three cruisers, and seven destroyers; following deployment lists contain conflicting totals.
- **S2, Case 60.45:** states that only the first paragraph is correct and says to ignore the information beginning with “The following units are available….”
- **Current handling:** use one battleship, three cruisers, and seven destroyers, deployed according to the Section 30 fleet schedule. Do not use the conflicting lists.

## Transcription verification note

OCR is used only to locate candidate text. Dense tables, map letters, parentheses, unit identifiers, and dice ranges must be checked against rendered source pages. Ambiguities that remain after S1/S2 comparison stay in this log rather than being filled by assumption.
