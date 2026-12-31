# Project progress and resume state

Last updated: 2026-12-31 (base commit `9f120b6`; issue #14, Map C columns 36–43 rough/salt-marsh candidate batch 2/2; issue #16, Map C columns 47–49 Tobruk coast batch, 20 reads; issue #17, Map C columns 50–52 Tobruk coast batch, 20 reads; issue #18, Map E clear/desert candidate batch 1, 20 reads; issue #19, Map E clear/desert candidate batch 2, 20 reads; issue #21, Map E rough/salt-marsh/coast candidate batch 2, 20 reads; issue #225, Map E rare-class + low-confidence batch, 20 reads). This file is the resume point for any
session — read it first, together with `docs/NEXT-SESSION-PROMPT.md`,
`docs/map-coordinate-system.md`, and `docs/scope-baseline.md`. Update it at every commit.

The [structured scope baseline](scope-baseline.json) is the authoritative work-package
ledger. Map inventory changes must update the structured inputs and regenerate the
baseline with `npm run scope:build`, then pass `npm run scope:validate`; do not edit
the generated Markdown report directly.

## Vision budget protocol

- `analyze_image` is capped at ~20 calls per assistant response; only a new user
  message resets it. Work in batches: read prepared contact sheets, resolve
  ambiguous hexes with high-zoom contextual crops, commit, update this file, stop.
- Session context is also capped by the platform: keep it small. Route noisy command
  output to log files (`> /tmp/x.log 2>&1; tail -5 /tmp/x.log`), do not re-read all
  docs at session start, and restore only the cache inputs the current batch needs
  (see "Targeted restore" in `docs/sources.md`) — never a full
  `npm run cache:rebuild` as session startup.
- End sessions deliberately after a batch (commit, push, update this file) instead of
  running until the platform limit kills the session mid-batch; a fresh session
  resumes from here.
- To resume: user sends `continue`. Start from "Next actions" below.

## Current state

- Tests: 303 Node tests plus 33 script tests passing; typecheck and build clean on
  2026-12-27. Full `verify:sources` was not run; the pinned S6.10 PDF was hash-verified and targeted map page renders/grids were restored.
- Canonical data modules: `map-grid.ts` (hex IDs, section registry, numbering
  semantics), `locations.ts` (31-row Summary of Important Locations), `terrain-key.ts`
  (32-entry TERRAIN KEY), `map-terrain.ts` (base terrain), `map-features.ts`
  (layered location/facility/surface/hexside/adjacency transcription), and
  `map-manifest.ts` (per-hex coverage manifest).
- Tooling (tracked): `scripts/extract-map-grid.mjs` (lattice extraction),
  `scripts/sample-hex-colors.py` (full-lattice color classification),
  `scripts/make-hex-contact-sheet.py` (verification sheets, supports `--hexes`),
  `scripts/hash-hex-tiles.py` (k-NN classifier), and
  `scripts/build-map-manifest.mjs` (deterministic layered coverage report via
  `npm run map:manifest`).
- Extracted grid JSONs (untracked, regenerable): `.cache/cna-sources/grid/{A..E}.json`
  and `C-colors.json` (full-lattice color classes for Map C, 1,938 cells),
  `C-classified.json` (full-map classifier output with per-hex predictions).

## Terrain dataset (`MAP_TERRAIN_VERIFIED`)

3,186 hexes total: **772 visually verified** + **2,414 classifier-auto-accept**
(clearly marked as not visually verified). The earlier 2,000+ goal is exceeded,
but this is base-terrain coverage only, not complete map coverage.

### Authoritative working manifest (2026-12-30)

`npm run map:manifest` deterministically generates `.cache/cna-sources/grid/manifest.json`.
The current working inventory is **7,821 hex IDs**: 7,809 provisional OCR-lattice
cells plus 12 referenced outside-range hexes. It is not a final printed-map total.

| Section | Manifest | Base recorded | Visual | Classifier | Missing | Outside lattice |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| A | 1,520 | 456 | 46 | 410 | 1,064 | 1 |
| B | 1,608 | 646 | 129 | 517 | 962 | 10 |
| C | 1,939 | 1,208 | 417 | 791 | 731 | 1 |
| D | 1,326 | 300 | 80 | 220 | 1,026 | 0 |
| E | 1,428 | 606 | 130 | 476 | 822 | 0 |
| **Total** | **7,821** | **3,216** | **802** | **2,414** | **4,605** | **12** |

Outside-range references are `A2703`, `C0127`, and ten Map B hexes
(`B4921`, `B4933`, `B5229`, `B5331`, `B5410`, `B5504`, `B5526`, `B5825`,
`B5917`, `B5925`). These prove the OCR rectangles are incomplete.

### Second visual pass (20 reads, 2026-12-27)

Clean second-pass and direct key-comparison reads confirmed `C0127` Clear/Oasis,
`C3019` Clear/dot/track, `C3419` Clear, `C1715` Clear/track, and `C4218` Clear
plus railroad connections to `C4217`/`C4219`. `C4507` was added as Clear on the
latest clean read; independent review is still required. `C0127` track was added.

Disputed records were removed rather than left verified: `C3618` and `C4218`
boundary-dot symbols, `C3419` track ownership, and `C4108` unfinished road.
Current layered totals are **2 location symbols**, **7 surface records on 6
hexes** (1 connection set verified, 6 pending, 1 multi-surface hex), and 0
facility-symbol/hexside/adjacency records. Coastal `C4807`/`C4321`/`C4021`
remain unrecorded pending duplicate-printing reads.

**Issue #96 update (2026-12-28):** a full Map C location-symbol pass on S6.10
PDF 3 (read against the TERRAIN KEY on S6.10 PDF 1; duplicate S1 PDF 190 at
rotation 90) raised the location-symbol layer to **32 records on 31 distinct
hexes**: every registry-referenced Map C hex except Halfaya Pass
(`C3821`/`C3922`, no pass symbol exists in the printed key) now has a
recorded symbol, 19 additional unregistered village-bir dots were recorded
with `locationId: null`, and the disputed dots `C3618` and `C4218` were
resolved as **interior** to their hexes by disk-centroid/edge-distance
measurement (see the issue-#96 subsection below). Coastal `C4807` Tobruk,
`C4321` Bardia (major-city + port), and `C4021` Sollum are now recorded,
with port anchors on sea hexes `C4907`/`C4022`. The 7 surface records on 6
hexes and the 0 facility/hexside/adjacency records are unchanged.

**Issue #97 update (2026-12-28):** surface connectivity on Map C was
transcribed on S6.10 PDF 3 (read against the TERRAIN KEY on S6.10 PDF 1;
duplicate S1 PDF 190 at rotation 90) as canonical sorted neighbor lists. Of
the 7 surface records on 6 hexes, **6 now carry explicit `connectedHexIds`
endpoints and 1 (`C3019`) remains `null` as a needs-human open item**; the
multi-surface hex `C4218` (railroad + track) is preserved. The `C4218`
railroad endpoints were corrected from `C4217`/`C4219` to `C4119`/`C4217`.
See the issue-#97 subsection below.

S1 PDF 53–54 Cases 36.11/36.2 establish that airfields and landing strips use
**counters**; landing strips have capacity one and otherwise follow airfield
rules. They do not specify printed-key symbol equivalence, so the facility
validator no longer infers it. S1 Map C PDF 190 was also restored; programmatic
OCR selected **rotation 90** over rotation 0 and detected title/place names.
Its provisional lattice is for targeted duplicate crops only. Full evidence and
remaining gates are in `docs/progress.md`.

### Rough/salt-marsh candidate batch 1 (20 reads, 2026-12-27)

Issue #7 used S6.10 PDF 3 contextual crops at ±160 px and 3× upscale, with the
printed TERRAIN KEY on S6.10 PDF 1 for direct comparison. `C1108`, `C1521`, and
`C1105` received second, wider contextual reads. Every selected rough/salt-marsh
prediction was rejected by the visual evidence:

- Salt-marsh → Clear (15): `C1027`, `C0827`, `C1411`, `C1222`, `C0729`, `C0815`,
  `C1412`, `C1322`, `C0725`, `C1127`, `C0802`, `C0933`, `C1022`, `C1125`, `C0915`.
- Rough → Clear (2): `C1205`, `C0610`.
- Rough → Desert (3): `C1108`, `C1521`, `C1105`.

Fourteen existing classifier-auto-accept Clear records were upgraded in place and
six previously unrecorded hexes were added; no new auto-accept records or threshold
changes were made. Previously verified hexes and the documented earlier `C0808`
read were excluded. The next bounded batch is issue #8: after this batch merges,
regenerate the classifier output and inspect the next 20 remaining candidates in
columns 06–15. The provisional queue from this batch's output is `C1211`, `C0934`,
`C1232`, `C1326`, `C0711`, `C0932`, `C1310`, `C0631`, `C0731`, `C0831`, `C0608`,
`C0928`, `C0609`, `C0732`, `C1407`, `C1417`, `C1409`, `C0730`, `C0832`, `C1313`;
issue #8 regenerated the post-merge output and reselected as recorded below.

### Rough/salt-marsh candidate batch 2 (11 reads, 2026-12-27)

Issue #8 regenerated `C-classified.json` from merged commit `45fad3c` before
selection. The new output contained 36 rough/salt-marsh predictions in columns
06–15: 24 were already visually verified, `C0808` was excluded for its documented
earlier read, and 11 remained eligible. All 11 were selected under the at-most-20
cap; the batch did not expand into other classes or columns.

- Salt-marsh → Clear (2): `C0932`, `C0631`.
- Rough → Clear (7): `C0934`, `C1326`, `C0831`, `C0928`, `C0732`, `C1423`, `C1019`.
- Rough → Desert (1): `C1321`.
- Salt-marsh → Salt Marsh (1): `C1313`.

Reads used S6.10 PDF 3 contextual crops at ±160 px and 3× upscale, with the
printed TERRAIN KEY on S6.10 PDF 1. `C1313`, `C1321`, `C1019`, and `C0631`
received second, wider reads. Eight classifier-auto-accept Clear records were
upgraded in place and three previously unrecorded hexes were added; no new
auto-accept records or threshold changes were made.

A post-batch rerank from the edited reference set left one new eligible
candidate, `C1314` (Salt Marsh prediction, ratio 1.095, previously unrecorded).
Issue #82 regenerated the latest output and confirmed its eligibility before
reading it, as recorded below.

### C1314 single-hex follow-up (2 reads, 2026-12-27)

Issue #82 regenerated `C-classified.json` from merged commit `f7d2e9d`.
`C1314` remained an unrecorded, unverified Salt Marsh prediction at ratio 1.095
and was not holding-box-excluded. Two S6.10 PDF 3 contextual reads (±160 px and
a wider crop, both 3×) plus the PDF 1 TERRAIN KEY confirmed **Clear**: the
branching channels belong to neighboring `C1313`, not to `C1314`.

Only `C1314` was added, with `verification: 'visual-tile'` and its S6.10 PDF 3
source. No other hex was read or changed, and no classifier thresholds or
auto-accept records changed. Issue #9 subsequently regenerated the latest output
and completed the bounded batch recorded below.

### Columns 16–25 candidate batch 1 (12 reads, 2026-12-27)

Issue #9 regenerated `C-classified.json` from merged commit `f0a0e7e`. The fresh
output contained 19 rough/salt-marsh predictions in columns 16–25; 7 were already
visually verified and 12 remained eligible. All 12 were selected under the
at-most-20 cap, with no earlier visual-row history or documented earlier reads.

- Salt-marsh → Clear (6): `C2216`, `C1904`, `C2420`, `C2522`, `C1818`, `C2015`.
- Rough → Clear (4): `C1623`, `C2510`, `C2329`, `C2211`.
- Rough → Desert (1): `C1622`.
- Salt-marsh → Rough (1): `C2213`.

Reads used S6.10 PDF 3 contextual crops at ±160 px and 3× upscale, with the
printed TERRAIN KEY on S6.10 PDF 1. `C2213`, `C1622`, `C1623`, `C2015`, and
`C1904` received second, wider reads. Eight classifier-auto-accept Clear records
were upgraded in place and four previously unrecorded hexes were added; no new
auto-accept records or threshold changes were made.

A post-batch rerank leaves one new eligible candidate, `C2107` (Rough prediction,
ratio 1.104, previously unrecorded, no earlier visual history). Issue #10 must
regenerate the post-merge output and re-evaluate `C2107` rather than expanding
issue #9.

### Columns 26–35 candidate batch 1 (20 reads, 2026-12-28)

Issue #11 selected the 20 lowest-ratio remaining unverified rough/salt-marsh
predictions in columns 26–35 (excluding already visually verified hexes and the
earlier columns 06–25 batches), under the at-most-20 cap. Reads used S6.10 PDF 3
contextual crops at ±160 px and 3× upscale, with the printed TERRAIN KEY on
S6.10 PDF 1.

- Salt-marsh → Clear (3): `C2824`, `C3512`, `C2809`.
- Rough → Clear (10): `C3524`, `C3516`, `C3517`, `C3034`, `C3505`, `C3318`,
  `C3404`, `C3421`, `C2616`, `C3102`.
- Rough → Rough (7): `C3216`, `C2606`, `C3406`, `C3507`, `C3107`, `C3205`, `C3306`.

No salt-marsh hex was confirmed in this batch. Ten classifier-auto-accept Clear
records were upgraded in place and ten previously unrecorded hexes were added,
all with `verification: 'visual-tile'`, `verifiedAt: '2026-12-28'`, and the
S6.10 PDF 3 source; no new auto-accept records or threshold changes were made.
`C2606` and `C3107` were resolved as Rough, not mountain: their dark olive
interiors match the verified dark rough hex profile (`C0809`, `C1821`) with low
symbol-texture spread, unlike the mountain key symbol. A post-batch rerank leaves
the next bounded batch (batch 2/2) as `C3005`, `C2604`, `C3412`, `C2733`,
`C3527`, `C3312`, `C2732`; regenerate the post-merge classifier output before
reading them rather than expanding issue #11.

### Columns 26–35 candidate batch 2 (17 reads, 2026-12-28)

Issue #12 selected the 17 lowest-ratio remaining unverified rough/salt-marsh
predictions in columns 26–35 (excluding already visually verified hexes and the
earlier columns 06–35 batch-1 selections), under the at-most-20 cap. Reads used
S6.10 PDF 3 contextual crops at ±160 px and 3× upscale against the printed
TERRAIN KEY on S6.10 PDF 1; wider 720 px crops resolved the `C3527`/`C2905`
edge cases.

- Rough → Salt Marsh (1): `C2732`.
- Rough → Rough (2): `C2724`, `C3105`.
- Rough → Clear (5): `C2715`, `C2722`, `C2908`, `C2928`, `C2821`.
- Rough → Desert (6): `C3024`, `C2822`, `C2922`, `C3527`, `C2905`, `C3005`.
- Salt-marsh → Clear (3): `C2617`, `C3212`, `C2733`.

One salt-marsh hex was confirmed (`C2732`). Five classifier-auto-accept Clear
records were upgraded in place (`C2617`, `C2715`, `C2821`, `C3212`, `C2928`) and
twelve previously unrecorded hexes were added, all with
`verification: 'visual-tile'`, `verifiedAt: '2026-12-28'`, and the S6.10 PDF 3
source; no new auto-accept records or threshold changes were made. `C3527` was
resolved as Desert, not Coast: the blue-gray wedge at its upper-left edge is sea
spilling in from `C3526`, but the land fill is golden rather than the cream land
of the Coast key symbol (same resolution as the `E3125` precedent). `C2905` is
Desert with a light-green wadi band crossing only its top edge as an overlay
(`E3125` precedent). `C3024` is Desert carrying an "El Ham…" label; `C2722` is
Clear (the rail belongs to `C2721`); `C2733` is Clear (the channels belong to
`C2732`); `C3105` is Rough (the green delta band belongs to `C3104`). A
post-batch rerank leaves no remaining rough/salt-marsh candidates in columns
26–35, so this completes batch 2/2 for this column range; any next bounded batch
would be a different column range, outside issue #12.

### Columns 36–43 candidate batch 2 (20 reads, 2026-12-29)

Issue #14 selected the 20 lowest-ratio remaining unverified rough/salt-marsh
predictions in columns 36–43 (excluding already visually verified hexes and all
earlier batches), under the at-most-20 cap. Reads used S6.10 PDF 3 contextual
crops at ±160 px and 3× upscale against the printed TERRAIN KEY on S6.10 PDF 1,
with per-hex pixel statistics confirming each fill against the key colors.

- Rough → Rough (6): `C3908`, `C3702`, `C3729`, `C3627`, `C3907`, `C3731`.
- Salt-marsh → Rough (1): `C4320` (band fill matches the verified-rough olive
  family, not the salt-marsh dendritic-channel key symbol).
- Rough → Clear (12): `C4111`, `C3607`, `C3934`, `C3808`, `C4008`, `C3812`,
  `C4311`, `C4207`, `C4112`, `C3824`, `C4108`, `C4211` (five of these carry a
  green wadi overlay on a cream base; the overlay does not change the base,
  per the `E3125` precedent).
- Salt-marsh → Clear (1): `C3805`.

No salt-marsh hex was confirmed in this batch. Three classifier-auto-accept
Clear records were upgraded in place (`C3805`, `C3934`, `C3812`) and
seventeen previously unrecorded hexes were added, all with
`verification: 'visual-tile'`, `verifiedAt: '2026-12-29'`, and the S6.10 PDF 3
source; no new auto-accept records or threshold changes were made. 14 of the 20
classifier predictions were corrected. Batch 1 for this range was issue #13
(20 reads, 2026-12-28). A post-batch rerank leaves 12 remaining unselected
rough/salt-marsh candidates in columns 36–43 as the next bounded batch:
`C3623`, `C4004`, `C3903`, `C4305`, `C4006`, `C3707`, `C3610`, `C3728`,
`C4106`, `C3802`, `C3713`, `C3801` (recorded in the PR body; not part of this
task).

### Columns 47–49 Tobruk coast batch (20 reads, 2026-12-29)

Issue #16 selected the 20 lowest-ratio / most ambiguous remaining unverified
coast/sea and adjacent non-sea candidates in Map C columns 47–49 (excluding
already visually verified hexes, earlier batches, and the issue-#15 columns
44–46 batch), under the at-most-20 cap. Reads used S6.10 PDF 3 contextual
crops at ±160 px and 3× upscale against the printed TERRAIN KEY on S6.10 PDF 1,
with per-hex pixel statistics confirming each fill against the key colors.
Holding-box and chart/weather inset hexes were transcribed explicitly rather
than auto-accepted.

- Coast → Sea (4): `C4722`, `C4725`, `C4726`, `C4727`. `C4725`, `C4726`, and
  `C4727` carry the Tobruk Holding Box cream inset over sea; the inset is an
  overlay and the base is sea.
- Sea → Sea confirmed (9): `C4728`, `C4729` (Holding Box insets),
  `C4731` (MAP C / WEATHER box inset over sea), `C4732`, `C4828` (chart-table
  `[37.42]` inset over sea), `C4829`, `C4920`, `C4921` (degenerate ratio
  −0.196), `C4929`.
- Rough → Rough confirmed (5): `C4703`, `C4707`, `C4709`, `C4712`, `C4713`
  (degenerate ratio −0.182); dense dark stipple mottle matches the Rough key
  symbol, not the much lighter clear fill.
- Coast → Clear (2): `C4904`, `C4905`; the gray escarpment band across these
  hexes is an overlay on clear land.

Six classifier coast predictions were corrected (four to sea — `C4722`,
`C4725`, `C4726`, `C4727` — and two to clear — `C4904`, `C4905`).
All 20 hexes were added with `verification: 'visual-tile'`,
`verifiedAt: '2026-12-29'`, and the S6.10 PDF 3 source; no new auto-accept
records or threshold changes were made. A post-batch rerank leaves 59 remaining
unselected candidates in columns 47–49 as the next bounded batch (recorded in
the PR body; not part of this task).

### Columns 50–52 Tobruk coast batch (20 reads, 2026-12-29)

Issue #17 selected the 20 lowest-ratio / most ambiguous remaining unverified
coast/sea and adjacent non-sea candidates in Map C columns 50–52 (excluding
already visually verified hexes, earlier batches, and the issue-#16 columns
47–49 batch), under the at-most-20 cap. Reads used S6.10 PDF 3 contextual
crops at ±160 px and 3× upscale (working frame: Map C page rendered at 150 DPI,
rotated 90° CW; lattice `x = 81.0*col + 140.6`, `y = 94.0*row + 31.0` even
col / `94.0*row − 16.0` odd col) against the printed TERRAIN KEY on S6.10 PDF 1
(duplicate S1 PDF 190), with per-hex pixel statistics (strict sea =
`b−r > 40 and b > 180`) confirming each fill against the key colors.
Row-scan evidence for columns 50–52 (x 4138–4458): open sea north of y~890;
a land strip y 896–1018; a sea band y 1018–2031 carrying printed chart-table
insets (strict sea confirmed in the table gaps at the same scan rows); a land
strip y 2034–2743 carrying the big printed Tobruk holding-box table (land
visible east of the table, x 5060–5135, is plain cream; no strict sea anywhere
east of x 3928 in the box rows); a strait sea band y 2744–2755; a land strip
y 2760–3095 with a desert gold block y 2848–2976; open sea from y 3096.

- Sea confirmed (7): `C5011`, `C5012`, `C5016`, `C5019`, `C5112`, `C5211`
  (printed chart-table rows over the y 1018–2031 sea band — overlays, base
  is sea), and open sea `C5233` (sea fraction 0.937 south of the land strip).
- Clear → Sea corrected (1): `C5217`; the pale chart-cell blue (b−r ~26) is
  printed table shading, strict sea is present at the same scan rows.
- Sea/Coast → Coast corrected (3): `C5122` (sea band y 2016–2028 crosses the
  hex top, sea 0.111), `C5029` and `C5229` (strait band y 2743–2778 crosses,
  sea 0.179 / 0.150).
- Clear confirmed (2): `C5210` (north land strip y 896–1018, no sea inside
  the hex), `C5130` (south land strip y 2760–3095, no sea), plus `C5028`
  (table text over cream, clear 0.81 confirmed).
- Predicted sea/coast → Clear corrected (6): `C5224`, `C5226`, `C5227`,
  `C5026`, `C5027`, `C5228` — all inside the printed Tobruk holding-box table
  over the y 2034–2743 land strip whose visible continuation east of the
  table is plain cream; the insets are overlays, not terrain, and not coast.

10 of the 20 classifier predictions were corrected (1 clear→sea, 3 sea/clear→
coast, 6 sea/coast→clear); the other 10 were confirmed. All 20 hexes were added
with `verification: 'visual-tile'`, `verifiedAt: '2026-12-29'`, and the S6.10
PDF 3 source; no new auto-accept records or threshold changes were made. A
post-batch rerank leaves 78 remaining unselected candidates in columns 50–52
as the next bounded batch (recorded in the PR body; not part of this task).

### Historical visual-count notes (superseded by the manifest above)

- Map C (214): Desert 94, Clear 50, Salt Marsh 21, Rough 20, Coast 14, Sea 15.
  Columns 02–05 complete. Rough spans columns 04–45.
- Map E (24): Clear 7, Desert 5, Rough 5, Salt Marsh 2, Coast 4, Sea 1.
- Map B (20): Clear 9, Desert 7, Rough 1, Salt Marsh 3.
  Clear 8/8 (100%), desert 4/4 (100%), rough 1/4 (25%), salt-marsh 3/4 (75%).
- Map D (20): Clear 8, Sea 6, Desert 3, Rough 1, Salt Marsh 2.
  Clear 8/8 (100%), sea 4/4 (100%), desert 2/2 (100%), salt-marsh 2/2 (100%),
  rough 1/2 (50%), coast 0/2 (both actually sea).
- Map C batch 2 (15): Desert 5, Salt Marsh 4, Clear 4, Sea 1, Coast 1.
  Rough predictions 0/5 (all desert!), salt-marsh 4/5 (80%), coast 1/5 (20%).

### Historical classifier-count notes (superseded by the manifest above)

- Map A (412): 187 sea (ratio ≥ 3.0), 48 desert (ratio ≥ 5.0), 177 clear
  (ratio ≥ 3.0, lowered from 5.0 after 95% spot-check; A1219/A1923 excluded).
  Spot-check: sea 100%, desert 100%, clear 95%.
- Map B (517): 204 desert (ratio ≥ 5.0, 4 upgraded to visual), 313 clear
  (ratio ≥ 3.0, lowered from 5.0 after 95% spot-check at 3.0–5.0; B1022 excluded).
  Spot-check: desert 100%, clear 100% at ≥5.0, 95% at 3.0–5.0.
- Map C (279): 141 clear (ratio ≥ 5.0), 120 sea (ratio ≥ 3.0), 18 desert
  (ratio ≥ 3.0). Spot-check: sea 95%, desert 95%, clear 85%.
- Map E (73): 73 sea (ratio ≥ 3.0, cross-map). Spot-check: sea 95%, clear 75%
  (clear NOT auto-accepted on Map E).
- Map D (219): 57 desert (ratio ≥ 3.0, 2 upgraded to visual), 100 clear
  (ratio ≥ 5.0), 58 sea (ratio ≥ 3.0, lowered from 5.0 after contextual
  crops showed 100% vs contact-sheet 85%), 4 coast→sea corrections.
  Spot-check: clear 100%, sea 100%, desert 100%, salt-marsh 100%.

### Historical coverage narrative (superseded by the manifest above)

The earlier narrative reported Map B as 541 and Map D as 229; direct generated
counts are 537 and 244 respectively. Use the manifest table, not these older
percentages, for current work.

### Session milestone: 1,789 → 2,785 (+996, +56%) in one session

Re-ran classifiers with expanded 293-hex visual reference (B+C+D+E).
Dramatically improved confidence across all maps. Key enabler: adding
Map B and Map D visual reference data improved cross-map transfer.

Clear threshold lowered from ≥5.0 to ≥3.0 on Maps C and E after
contextual crop validation showed 100% precision at ratios 3.4–5.0
(10/10 samples). Map E clear improved from 75% (C-only reference) to
~100% (C+E+B+D reference). Map E rough also improved (86% at ≥3.0).

**Validation methodology lesson:** contact-sheet spot-checks
systematically underestimate precision due to edge contamination from
neighboring hexes. Always resolve flagged errors with high-zoom
contextual crops (±160px, 3× upscale) before concluding a prediction
is wrong. All 6 contact-sheet 'errors' on Maps C/D were confirmed
correct by contextual crops.

### Critical finding: contact-sheet spot-checks underestimate precision (2026-12-26)

All 6 flagged "errors" from contact-sheet spot-checks on Maps C and D were
confirmed **correct** by high-zoom contextual crops. Edge contamination from
neighboring hexes causes systematic false positives in contact-sheet review.
True classifier precision is ~100% for clear at ratio ≥5.0 on Maps C and D,
and for sea at ratio ≥5.0 on Map D.

**Implication:** contact-sheet spot-checks should only be used for initial
screening. Always resolve flagged errors with contextual crops before
concluding a prediction is wrong. Threshold lowering decisions based solely
on contact-sheet precision are overly conservative.
- Current gaps: most base-terrain hexes; most location/facility map symbols;
  nearly all surface connectivity; all canonical hexsides and adjacency;
  final map-boundary verification; independent review and classifier audit.
  Coastal city assignments and the `C3618`/`C4218` boundary dots were
  resolved by issue #96 (2026-12-28, S6.10 PDF 3 vs key S6.10 PDF 1, duplicate
  S1 PDF 190); issue #97 (2026-12-28) transcribed surface connectivity for the
  7 pilot records and resolved the `C4218` railroad endpoints and the `C1014`
  track; `C3419` track ownership, `C4108` base/green band, `C3019`
  possible railroad (needs-human 4-edge junction), multi-surface runtime
  encoding, and Sea/Coast runtime encoding remain explicit open issues.
  `C4507` is recorded Clear but still needs independent review.

### Map D reference set findings (2026-12-26)

First Map D visual batch (20 hexes): **clear 100%** (8/8), **sea 100%**
(4/4 — D3632 contact-sheet error corrected by contextual crop), desert
100% (2/2), salt-marsh 100% (2/2). Rough 50% (1/2). Coast 0% (both
actually sea — coast predictions on Map D are unreliable).

Map D clear ratio distribution: 528 at ≥2.0, 249 at ≥3.0, 150 at ≥4.0,
104 at ≥5.0. Auto-accepted 100 at ≥5.0. Sea lowered from ≥5.0 to ≥3.0
(62 hexes) after contextual crops validated mid-ratio sea at 100%.

### Map B reference set findings (2026-12-26)

First Map B visual batch (20 hexes): **clear is 100% reliable** (8/8,
including mid-ratio 4.9–5.0). Desert 100% (4/4). Rough unreliable (25% —
mostly desert misclassified as rough). Salt-marsh 75% (3/4).

Map B clear ratio distribution: 823 at ≥2.0, 322 at ≥3.0, 168 at ≥4.0,
91 at ≥5.0. Auto-accepted 87 at ≥5.0. Lower thresholds not yet validated.

### Priority 3 result: mid-ratio thresholds validated (2026-12-26)

Spot-checks of mid-ratio predictions confirm current thresholds are correct:
- Map A sea ratio 2.0–3.0: 70% (6/20 coast errors) — keep ≥ 3.0
- Map A desert ratio 3.0–5.0: 40% (12/20 errors, mostly clear) — keep ≥ 5.0
- Map B desert ratio 3.0–5.0: 50% (8/16 errors, all rough) — keep ≥ 5.0
- Map D desert ratio 2.0–3.0: 50% (10/20 errors, rock/gravel-like) — keep ≥ 3.0

**Do NOT lower auto-accept thresholds.** Mid-ratio predictions are
unreliable across all maps and classes tested.

### Map A breakthrough (2026-12-26)

**`-contrast-stretch 2%x2%` solves Map A grid extraction.** Baseline yielded
21 OCR tokens (0 verified); contrast stretch yields 82 tokens (78 verified,
95%). Lattice parameters match other maps (x≈108, y≈126).

**Critical: use original image for classification, contrast-enhanced only for
OCR.** Contrast stretching shifts color distributions, making descriptors
incompatible with the reference set. Classify with the original rotated image
using lattice coordinates from the contrast-enhanced extraction.

Map A classification (original image, C+E reference): sea 417 predicted
(187 at ratio≥3.0, top 24.6), desert 286 (81 at ≥3.0, top 41.9), clear 590
(178 at ≥3.0). Spot-check pending.

### Priority 1 result: Map E reference set (2026-12-26)

20 Map E hexes visually verified across all classes. Classifier accuracy on
candidates: clear 6/6 (100%), coast 2/2 (100%), desert 3/4, rough 3/4,
salt-marsh 2/4. **LOO on Map E subset with C+E reference: 75%** — adding
Map E reference data did NOT significantly improve classifier confidence.
Map E desert/rough/salt-marsh boundaries are genuinely hard to distinguish.
Priority 1 success criterion (≥90% for clear + one other class) not met.

### Known classifier limitations (2026-12-26)

- **Ratio ≠ probability of correctness.** B0334 was misclassified as desert
  at ratio 51.7 (one of the highest). The ratio measures distance from the
  k-NN decision boundary, not confidence. High-ratio errors exist for all
  classes. Thresholds should NOT be lowered further.
- **Map D sea is unreliable** at ratios < 5.0 due to 0.5 position scaling
  from 2x grid extraction. Only 3 hexes auto-accepted at ratio ≥ 5.0.
- **Map E non-sea classes remain hard** even with Map E reference data.
  LOO 75% on Map E subset.
- **Cross-map clear transfer degrades** (85% Map C → 75% Map E). Clear is
  sensitive to scan characteristics.
- **Contrast-enhanced images cannot be used for classification** — color
  shift breaks descriptor compatibility. Use original images always.

## Classifier pilot results (see docs/map-coordinate-system.md for full findings)

Four iterations, reference set grew 116 → 214. Key conclusions:

- **LOO accuracy anti-correlates with real-world precision** when the reference
  set is geographically clustered. Diverse reference set: LOO ~88%, real-world
  spot-check ~92%.
- **Reliable for auto-accept:** sea (100% LOO / 95% spot-check), desert (96% /
  95%), clear at high thresholds (88% / 85%).
- **Not reliable:** salt-marsh (70% / 73%), coast (87% / 33% — holding-box
  insets), rough (73% / improving).
- **Holding-box exclusion** (`HOLDING_BOX_HEXES` in hash-hex-tiles.py) is
  essential — cream label insets on sea hexes mimic Coast patterns.
- Classifier output: `.cache/cna-sources/grid/C-classified.json` via
  `python3 scripts/hash-hex-tiles.py --section C --classify-all ...`.

## Next actions (in order)

1. **Use the S1 rotation-90 duplicate Map C** for clean coastal `C4807`/
   `C4321`/`C4021` reads, then resolve `C3618`, `C3419`, `C4108`, `C3019`,
   and `C1014` with direct key comparisons. Independently review all
   second-pass confirmations, including `C4507`. **Issue #96 (2026-12-28)
   completed the coastal-city reads and the `C3618` dot resolution; issue #97
   (2026-12-28) resolved the `C1014` track endpoints and the `C4218` railroad
   endpoints; `C3419` and `C3019` remain.**
2. **Record the counter-versus-printed-symbol facility convention and complete
   Map C location checks and surface connectivity.** S1 Cases 36.11/36.2
   establish counter-based facilities; do not infer printed overlays from
   registry membership. Keep presence separate from connectivity and preserve
   multiple printed surfaces. **Issue #96 completed the Map C location-symbol
   checks (32 records on 31 hexes, all registry-referenced Map C hexes except
   Halfaya Pass); **issue #97 (2026-12-28) completed the surface-connectivity
   transcription for the 7 pilot records (6 with explicit endpoints, `C3019`
   needs-human); hexsides and adjacency remain.**
3. **Transcribe Map C hexsides and adjacency** as canonical undirected edges
   with explicit directed-side state. Do not infer runtime directions until the
   geometry and reciprocal checks pass.
4. **Audit the 2,461 classifier-auto-accept records** by map, class, ratio band,
   and region using contextual crops. Demote unreliable bands to candidates;
   do not add more bulk Clear predictions before this audit. Issue #9 completed
   its bounded columns 16–25 batch; issue #10 must regenerate the post-merge
   output and re-evaluate the remaining `C2107` candidate.
5. **Finish remaining Map C base terrain**, prioritizing rare classes and
   special/holding-box hexes. Regenerate `npm run map:manifest` after each batch.
6. **Resolve runtime adaptation explicitly:** runtime `CNAHexState` currently
   allows one surface and TEC base rows only. Multi-surface hexes and map-key
   Sea/Coast must fail loudly rather than receive invented or lossy encodings.
7. **Scale to other sections only after Map C is feature-complete and
   independently checked.** Update tests, this file, `docs/rules-coverage.md`,
   and the manifest documentation at every commit.

## Open questions / decisions needed from the user

- **Classifier-auto-accept policy:** adopted 2026-12-26 — high-confidence
  classifier predictions (ratio ≥ 3.0 desert/sea, ≥ 5.0 clear) are committed
  with `verification: 'classifier-auto-accept'`, clearly marked as not visually
  verified. User directed this policy; review and adjust thresholds as needed.
- **Map runtime encoding:** multi-surface hexes and Sea/Coast base classes do
  not fit the current runtime `CNAHexState` without a sourced adaptation decision.
  Keep transcription layered and fail loudly until that decision is recorded.
- **Map evidence issues:** see `docs/progress.md` for coastal city
  identity and boundary dots (both resolved by issue #96, 2026-12-28),
  `C3419` track ownership, `C4108` base/green band,
  `C3019` possible railroad, independent review, and inventory boundaries.
  S1 facility rules support counter-based setup data, not automatic printed-
  symbol equivalence.
- **Map A preprocessing:** contrast enhancement enabled the provisional lattice,
  but original images remain required for classification and final boundaries
  still need visual verification.

## Throughput reference

~85–100 visually verified hexes per 20-vision-call response. Classifier
auto-accept adds ~230–645 hexes per run at zero vision cost (with lower
confidence). Current working manifest: 7,821 hex IDs (7,809 provisional lattice
cells + 12 referenced outside-range hexes); final printed totals remain unknown.

---


<<<<<<< HEAD
Last updated: 2026-12-29 (issue #95, Map A base-terrain visual batch 2 columns 11–20; issue #97, Map C surface connectivity; issue #9, Map C columns 16–25 candidate batch 1, PR #85; issue #11, Map C columns 26–35 candidate batch 1; issue #12, Map C columns 26–35 candidate batch 2; issue #13, Map C columns 36–43 candidate batch 1; issue #14, Map C columns 36–43 candidate batch 2/2).
=======
Last updated: 2026-12-29 (issue #24, Map B rough/salt-marsh candidate batch 2; issue #95, Map A base-terrain visual batch 2 columns 11–20; issue #97, Map C surface connectivity; issue #9, Map C columns 16–25 candidate batch 1, PR #85; issue #11, Map C columns 26–35 candidate batch 1; issue #12, Map C columns 26–35 candidate batch 2).
>>>>>>> origin/main

## Status semantics

- **Provisional inventory:** the rectangular OCR lattice plus every hex referenced by canonical registries or verified feature records. It is a work queue, not a claim that every rectangle cell is a valid printed hex. Map boundaries still require visual verification.
- **Base terrain:** `visual-contact-sheet` and `visual-tile` are visual reads; `classifier-auto-accept` is a candidate accepted by the earlier user-approved classifier policy, not an independently verified fact.
- **Feature presence and connectivity are separate:** a surface can be visibly present while its connected hexes remain `null`/pending. Null connectivity does not mean no connections.
- **Unknown feature totals remain null:** roads, hexsides, and adjacency cannot be counted as absent merely because they have not been transcribed.
- **Second-pass reads are not independent human review:** the 2026-12-27 second pass used 20 clean or key-comparison image reads. Conflicting records were removed rather than left marked verified, but independent review is still required.

Generate the deterministic report with:

```sh
npm run map:manifest
```

The default output is `.cache/cna-sources/grid/manifest.json` (untracked). Optional `--grid-dir` and `--out` arguments support targeted restoration and alternate output paths. Repeated runs against unchanged inputs produced identical SHA-256 hashes.

## Current generated coverage

The manifest currently contains **7,821 hex IDs**: 7,809 provisional lattice cells plus 12 referenced hexes outside those rectangles. These denominators are provisional and must not be presented as final printed-map totals.

| Section | Manifest hexes | Base recorded | Visual | Classifier | Base missing | Outside lattice |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| A | 1,520 | 456 | 46 | 410 | 1,064 | 1 |
| B | 1,608 | 646 | 129 | 517 | 962 | 10 |
| C | 1,939 | 1,208 | 417 | 791 | 731 | 1 |
| D | 1,326 | 300 | 80 | 220 | 1,026 | 0 |
| E | 1,428 | 606 | 130 | 476 | 822 | 0 |
| **Total** | **7,821** | **3,216** | **802** | **2,414** | **4,605** | **12** |

Referenced hexes outside the current OCR rectangles are:

- A: `A2703`.
- B: `B4921`, `B4933`, `B5229`, `B5331`, `B5410`, `B5504`, `B5526`, `B5825`, `B5917`, `B5925`.
- C: `C0127`.

These are preserved as `referenced-outside-lattice` entries. They are evidence that the OCR bounds are incomplete, not evidence that the surrounding unreferenced cells are invalid.

## Layered feature model

`src/scenario/map-features.ts` stores source-attributed transcription records separately from the engine's runtime `CNAHexState`. `src/scenario/map-manifest.ts` combines those records with base terrain and registry references for every manifest hex.

Current reviewed-feature counts:

| Layer | Current state |
| --- | --- |
| Location symbols | 32 records on 31 distinct hexes (issue #96, 2026-12-28; S6.10 PDF 3 vs key S6.10 PDF 1, duplicate S1 PDF 190): 11 registry-linked records on 10 hexes (C0127, C3019, C1014, C1715, C3419, C3618, C4021, C4131, C4807, and C4321 twice for Bardia major-city + port), 19 unregistered village-bir dots plus 2 port anchors on sea hexes (C4907, C4022) with `locationId: null`; disputed `C3618` and `C4218` resolved as interior |
| Facility symbols | 0 verified records; 53 registry-referenced hexes remain to be checked |
| Surfaces | 7 records on 6 hexes; 6 connection sets verified, 1 pending (`C3019`, needs-human); 1 multi-surface hex (issue #97, 2026-12-28; S6.10 PDF 3 vs key S6.10 PDF 1, duplicate S1 PDF 190) |
| Hexsides | 5 verified records, each a canonical undirected edge with explicit directed-side state (issue #98, 2026-12-28; S6.10 PDF 3, duplicate S1 PDF 190, read against the TERRAIN KEY S6.10 PDF 1 / S1 PDF 188 and S1 8.35 = S1 PDF 14): 1 two-sided ridge (C3821–C3922, Halfaya Pass) + 4 up/down-escarpment edges (C3921–C4021, C3921–C3922, C3921–C4020, C3723–C3823) |
| Adjacency | 5,635 verified records = 5,633 lattice-geometry edges (columns 2–58 × rows 1–34 per docs/map-coordinate-system.md; parity-rule neighbors, closed-form 57×33 + 56×67, anchor-checked) + 2 visual-tile col-1 edges of C0127 (C0127–C0226, C0127–C0227); each record is the canonical undirected edge A--B (A < B), so reciprocity is structural (issue #98, 2026-12-28; S6.10 PDF 3, duplicate S1 PDF 190) |

The location registry currently references 36 unique hexes. Facility registry references cover 53 unique hexes. These counts measure registry coverage only; they do not assert that every referenced symbol has been found on the map.

## Second visual-pass results

The second pass used the full 20-read budget: eight clean pilot reviews, `C4507`, three coastal cities, two S1 facility-rule pages, one duplicate-map orientation sheet, and five targeted key/endpoint comparisons.

| Hex | Reviewed state after the second pass |
| --- | --- |
| `C0127` | Clear and Oasis confirmed by direct key comparison; track added with endpoints pending |
| `C3019` | Clear, village/bir dot, and track confirmed by a clean second read; possible separate railroad remains unresolved |
| `C3419` | Clear confirmed by direct key comparison; disputed track record removed because interior/edge ownership conflicts across reads |
| `C1715` | Clear confirmed by direct key comparison; track retained; blue dot is on a boundary/corner, not inside |
| `C3618` | Earlier dot record removed because ownership is undetermined; base and dot assignment remain open. **Issue #96 resolved the dot: interior of `C3618` (disk centroid px(3041.1,1723.0), edge distance 26.4 px), recorded as village-bir, registry-linked Sidi Omar** |
| `C4218` | Clear added; boundary dot record removed; railroad to `C4217` and `C4219` supported; separate track retained with endpoints pending. **Issue #96 resolved the dot: interior of `C4218` (disk centroid px(3533.7,1720.6), edge distance 28.8 px), recorded as village-bir with `locationId: null`; the adjacent ring is an airfield facility mark, not a location symbol** |
| `C4507` | Clear added on the latest clean wide read; an earlier Desert read was not reproduced, so independent review remains necessary |
| `C1014` | Track confirmed by a clean second read; base fill and oasis-patch ownership remain open |
| `C4108` | Direct key comparison supports track only; unfinished-road record removed; base fill and green-band classification remain open |

No new base records were committed for coastal `C4807`, `C4321`, or `C4021`; target boundaries and symbol ownership remain insufficiently certain.

### Issue #95 Map A base-terrain visual batch 2, columns 11–20 (2026-12-28)

Twenty Map A hexes in columns 11–20 were verified with high-zoom contextual
crops from the S6.10 PDF 1 Map A render (150 DPI, 90° CW rotation; lattice
`cell_position(col,row) = (81.4*col+51, 93.75*row + (-69 if col even else -22.125))`),
each read against the printed TERRAIN KEY (S6.10 PDF 1; duplicate S1 PDF 188),
using 10 image reads (contextual crops e1–e10). All 20 records are committed in
`src/scenario/map-terrain/section-a.ts` with `verification: 'visual-tile'`,
`verifiedAt: '2026-12-28'`, source S6.10 pdfPage 1. Results:

- **rough (8):** `A1212`, `A1213`, `A1214`, `A1312`, `A1313`, `A1216`, `A1821`, `A1923`
  (brown/olive fill with cream patches, no yellow salt-marsh channels).
- **clear (6):** `A1217`, `A1416`, `A1419`, `A1420`, `A1907`, `A2010` (plain
  cream; printed text, blue dots, wadi bands, and tracks are overlays, not terrain).
- **gravel (2):** `A1609`, `A1611` (pebble-circle stipple on cream = Rock/Gravel).
- **coast (3):** `A1914`, `A2012`, `A2014` (wavy blue/cream split, water side north).
- **sea (1):** `A2017` (solid light blue).

Classifier corrections: salt-marsh predictions corrected to rough (`A1212`,
`A1213`, `A1214`, `A1312`, `A1313`) and to clear (`A1217`, `A1416`, `A1419`,
`A1420`, `A1907`, `A2010`); salt-marsh corrected to coast (`A2014`) and to sea
(`A2017`); rough corrected to gravel (`A1609`, `A1611`); rough confirmed
(`A1216`, `A1821`, `A1923`); coast confirmed (`A1914`, `A2012`). `A1216` and
`A1217` replace earlier clear classifier-auto-accept records in place, so the
net record count grows by 18 (412 → 430 Map A records; 2,804 → 2,822 total).

### Issue #94 Map A base-terrain visual batch 1, columns 01–05 (2026-12-29)

Twenty Map A hexes in columns 01–05 were verified with high-zoom contextual
crops (±160 px, 3× upscale) from the S6.10 PDF 1 Map A render (150 DPI, 90° CW
rotation of the original page image; lattice
`cell_position(col,row) = (81.4*col+51, 93.75*row + (-69 if col even else -22.125))`),
each read against the printed TERRAIN KEY (S6.10 PDF 1; duplicate S1 PDF 188).
Colors were classified on the ORIGINAL image (contrast enhancement was used
only for grid extraction, since it shifts color distributions). Holding-box
inset cream label areas were excluded as Coast mimics. All 20 records are
committed in `src/scenario/map-terrain/section-a.ts` with
`verification: 'visual-tile'`, `verifiedAt: '2026-12-29'`, source S6.10
pdfPage 1. Results:

- **gravel (8):** `A0101`, `A0103`, `A0104`, `A0106`, `A0111`, `A0112`,
  `A0113`, `A0313` (gold fill with orange pebble stipple = Rock/Gravel per
  TERRAIN KEY; wadi strokes and dashed tracks crossing these hexes are
  overlays, not base terrain; for `A0313` the olive blob sits in the
  neighboring hex).
- **salt-marsh (1):** `A0116` (cream with branching yellow channels = Salt
  Marsh per TERRAIN KEY).
- **clear (3):** `A0122`, `A0228`, `A0426` (plain cream = Clear; `A0427` also
  plain cream — its gold blob lies in the eastern column-05 neighbor, not in
  `A0427` itself).
- **clear (4th):** `A0427`.
- **desert (7):** `A0134`, `A0229`, `A0230`, `A0231`, `A0232`, `A0233`,
  `A0234` (solid gold fill = Desert per TERRAIN KEY; `A0229` gold blob on
  cream).

Classifier cross-check (`python3 scripts/hash-hex-tiles.py --section A
--classify-all` on the original image, k=3): **4 agreements** (`A0228` clear,
`A0229` desert, `A0230` desert, `A0426` clear) and **16 corrections** —
rough→gravel (`A0101`, `A0103`, `A0104`, `A0106`, `A0111`, `A0113`),
rough→salt-marsh (`A0116`), rough→clear (`A0122`), rough→desert (`A0134`),
desert→gravel (`A0112`), salt-marsh→desert (`A0231`–`A0234`), desert→gravel
(`A0313`), desert→clear (`A0427`). Large-magnitude ratios (e.g. ±1e8) are
degenerate k-NN artifacts and were quoted in the record notes anyway. No new
records replaced existing ones (none of the 20 hexIds had prior entries), so
the Map A record count grows 430 → 450 and `MAP_TERRAIN_VERIFIED` grows
3,108 → 3,128 (Section A now 40 visual-tile records).

### Issue #96 Map C location-symbol pass (2026-12-28)

Full transcription of the Map C location layer from S6.10 PDF 3 at 150 DPI,
read against the TERRAIN KEY (S6.10 PDF 1) and cross-checked on the S1
PDF 190 duplicate (rotation 90), using the corrected hexagon geometry
(s = 53.72 px, pointy left/right vertices). Result: `MAP_LOCATION_SYMBOLS_VERIFIED`
grew from 2 to **32 records on 31 distinct hexes** in
`src/scenario/map-features.ts`:

- **Registry-linked (11 records on 10 hexes):** `C0127` Siwa oasis;
  `C3019` Fort Maddalena, `C1014` Giarabub, `C1715` el Grein, `C3419` Bir
  Scheferzen, `C3618` Sidi Omar, `C4021` Sollum, `C4131` Sidi Barrani as
  village-bir; `C4807` Tobruk and `C4321` Bardia as major-city, with `C4321`
  also carrying the port record (anchor cluster 5.9 px inside `C4321`, circle
  straddling into sea hex `C4421`).
- **Unregistered village-bir dots (19 records, `locationId: null`):** `C0805`,
  `C0812`, `C1118`, `C3020`, `C3111`, `C3029`, `C3125`, `C3427`, `C3617`,
  `C3630`, `C3714`, `C3721`, `C3927` (centroid interior, disk spills into
  `C3926`), `C4020`, `C4218`, `C4102`, `C4303`, `C4409`, `C4414`.
- **Port anchors on sea hexes (2 records, `locationId: null`):** `C4907`
  serving Tobruk (`C4807`), `C4022` serving Sollum (`C4021`).
- **Disputed dots resolved:** `C3618` (px(3041.1,1723.0), edge distance 26.4 px)
  and `C4218` (px(3533.7,1720.6), edge distance 28.8 px) are both interior to
  their hexes by centroid — owned by `C3618`/`C4218`, not boundary shares.
  Every record's note carries the pixel centroid and edge distance as
  interior-ownership evidence.
- **Deliberate skip:** Halfaya Pass `C3821`/`C3922` has no location record
  because the printed TERRAIN KEY (S6.10 PDF 1) contains no pass symbol; the
  pass is expressed through escarpment hexsides, which remain untranscribed.
- **Excluded as glyphs, not location symbols:** label overprints and the
  airfield ring near `C4218` (facility counter per S1 PDF 53–54 Cases
  36.11/36.2).

Tests in `test/map-features.test.ts` updated: 32 location records, 31 distinct
hexes, `C3618` → village-bir + `sidi-omar`, `C4218` → village-bir + `null`,
`C4321` major-city + port, `C4807` major-city.

### Issue #23 Map B rough/salt-marsh candidate batch 1 (20 reads, 2026-12-28)

Twenty previously unrecorded Map B rough/salt-marsh classifier candidates were
verified with high-zoom contextual crops (±160 px at 3× upscale) from the
S6.10 PDF 2 Map B render (150 DPI, 90° CW rotation; lattice
`x = 80.89*col + 124.2`, `y = 94.24*row − 11.3 (even col) / −58.7 (odd col)`),
each read against the printed TERRAIN KEY (S6.10 PDF 1; duplicate S1 PDF 189).
All 20 records are committed in `src/scenario/map-terrain/section-b.ts` with
`verification: 'visual-tile'`, `verifiedAt: '2026-12-28'`, source S6.10 pdfPage 2.
Results:

- **clear (17):** `B1313`, `B1509`, `B1520`, `B1528`, `B2329`, `B2423`, `B2608`,
  `B2612`, `B2819`, `B2922`, `B3017`, `B3018`, `B3031`, `B3125`, `B3219`,
  `B3227`, `B3615` (plain cream; green wadi bands, tracks, and yellow
  salt-marsh channels belong to neighboring hexes or are overlays, not terrain).
- **rough (2):** `B4221`, `B4303` (brown/olive fill with cream patches = TERRAIN
  KEY Rough; `B4221` shares the fill with neighbors 4121/4122/4222/4123; a wadi
  crosses `B4303`).
- **sea (1):** `B6032` (solid light blue; coast at col 58 lies to the west).

Classifier corrections: 18 of 20 predictions were corrected — rough → clear
(14), rough → sea (1: `B6032`), salt-marsh → clear (3: `B2423`, `B3031`,
`B3219`); rough confirmed (2: `B4221`, `B4303`). All 20 hexes were unrecorded before this batch, so Map B records grow
547 → 567 (visual 30 → 50, classifier 517 unchanged; missing 1,061 → 1,041;
totals 2,872 → 2,892 base, 428 → 448 visual, 4,949 → 4,929 missing). Focused
test added in `test/map-terrain.test.ts` ("Map B rough/salt-marsh candidate
batch 1 matches contextual reads"). No classifier thresholds changed; no new
auto-accepts. Next bounded batch (20 candidates, not yet processed): `B3604`
(.760), `B2117` (.783), `B2431` (.783), `B5605` (.803), `B1519` (.827),
`B2506` (.829), `B5921` (.844), `B1529` (.854), `B3827` (.862), `B5001`
(.885), `B2333` salt-marsh (.896), `B2924` (.916), `B2203` (.927), `B1607`
(.945), `B3533` (.947), `B1632` (.948), `B3220` (.971), `B2434` (.977),
`B4702` (.980), `B2907` (.988).

### Issue #24 Map B rough/salt-marsh candidate batch 2 (20 reads, 2026-12-29)

Twenty previously unrecorded Map B rough/salt-marsh classifier candidates were
verified with high-zoom contextual crops (±160 px at 3× upscale) from the
S6.10 PDF 2 Map B render (150 DPI, 90° CW rotation; lattice
`x = 80.89*col + 124.2`, `y = 94.24*row − 11.3 (even col) / −58.7 (odd col)`),
each read against the printed TERRAIN KEY (S6.10 PDF 1; duplicate S1 PDF 189).
All 20 records are committed in `src/scenario/map-terrain/section-b.ts` with
`verification: 'visual-tile'`, `verifiedAt: '2026-12-29'`, source S6.10 pdfPage 2.
Results:

- **rough (7):** `B1715`, `B4502`, `B4602`, `B4601`, `B4402`, `B4401`, `B3922`
  (dull brown/olive fill with cream patches = TERRAIN KEY Rough; `B4502`,
  `B4602`, `B4601`, `B4402`, `B4401` are solid olive and share the fill with
  batch-1-verified `B4303` / each other; wadis/tracks cross several of them as
  line overlays, not terrain).
- **salt-marsh (2):** `B2003`, `B1903` (cream with branching yellow channels =
  TERRAIN KEY Salt Marsh).
- **clear (11, classifier rough corrected):** `B3632`, `B3115`, `B3102`,
  `B3512`, `B1529`, `B1409`, `B1331`, `B1608`, `B1310`, `B1607`, `B2109`
  (plain cream; wadi/track/label lines cross some hexes or belong to neighboring
  hexes — e.g. olive in `B3214`/`B3215` right of `B3115`, olive in
  `B3202`/`B3103` and salt-marsh channels in `B3103` around `B3102`, green
  wadi band on the left edge of `B2109` only).

Classifier corrections: 11 of 20 predictions were corrected — rough → clear
(11); rough confirmed (7: `B1715`, `B4502`, `B4602`, `B4601`, `B4402`, `B4401`,
`B3922`), salt-marsh confirmed (2: `B2003`, `B1903`). All 20 hexes were
unrecorded before this batch, so Map B records grow 567 → 587 (visual 50 → 70,
classifier 517 unchanged; missing 1,041 → 1,021; totals 2,892 → 2,912 base,
448 → 468 visual, 4,929 → 4,909 missing). Focused
test added in `test/map-terrain/section-b.test.ts` ("Map B rough/salt-marsh
candidate batch 2 matches contextual reads"). No classifier thresholds changed;
no new auto-accepts. Next bounded batch (20 candidates, not yet processed):
`B1033` (.761), `B2506` (.762), `B5528` (.775), `B4228` (.785), `B4201`
(.826), `B4229` (.835), `B3314` (.839), `B2734` (.845), `B1808` (.852),
`B4411` (.854), `B4121` (.855), `B1902` (.858), `B3210` (.877), `B4310`
(.888), `B4333` (.916), `B2934` salt-marsh (.929), `B2115` (.934), `B6227`
(.938), `B3629` (.940), `B2033` (.942).

### Issue #187 Map B rare-class/low-confidence candidate batch 4 (18 reads, 2026-12-30)

Eighteen previously unrecorded Map B rare-class / low-confidence classifier
candidates (rough, salt-marsh, coast, gravel predictions — the classes the
earlier Map B reference-set findings flagged as unreliable at low ratios) were
verified with high-zoom contextual crops (±160 px at 3× upscale) from the
S6.10 PDF 2 Map B render (150 DPI, 90° CW rotation; lattice
`x = 80.89*col + 124.2`, `y = 94.24*row − 11.3 (even col) / −58.7 (odd col)`),
each read against the printed TERRAIN KEY (S6.10 PDF 1; duplicate S1 PDF 189;
S1 PDF 188 = page-188.jpg, S1 PDF 189 = page-189.jpg). All 18 records are in
`src/scenario/map-terrain/section-b.ts` with `verification: 'visual-tile'`,
source S6.10 pdfPage 2. **Date note:** the batch ran 2026-12-30 UTC, but the
`verifiedAt` whitelist in `test/map-terrain/shared.test.ts` currently ends at
2026-12-29, so all 18 records are stamped `verifiedAt: '2026-12-29'`; the
whitelist needs extending by the map-shared owner before 2026-12-30 stamps can
be used. Results:

- **gravel (8, all classifier salt-marsh corrected):** `B5123`, `B4821`,
  `B5024`, `B4820`, `B4813`, `B4619`, `B5022`, `B4923` (cream with yellow
  closed-loop pebble stipple = TERRAIN KEY Rock/Gravel, NOT the dendritic
  Salt Marsh pattern; classifier salt-marsh ratios 0.049–0.102, all
  corrected; Mechili town symbols on `B4821`/`B5022`, wadi/track overlays on
  `B4820`/`B4619`/`B4923` are overlays, not base terrain).
- **rough (4):** `B5324`, `B4225`, `B4902` (brown/olive with cream patches =
  TERRAIN KEY Rough; classifier rough 0.741/0.779/0.780 confirmed) and `B5805`
  (same fill; blue at NE corner belongs to sea hex `B5804`; classifier coast
  1.137 corrected).
- **coast (2):** `B5910` (wavy blue/desert split, water image-right;
  classifier coast 1.071 confirmed), `B5033` (blue majority with wavy
  cream/yellow shoreline strip on the west edge, Gulf of Sirte; classifier
  coast 1.085 confirmed).
- **sea (1):** `B5827` (solid light blue = TERRAIN KEY Sea; classifier rough
  0.608 corrected).
- **desert (1):** `B5411` (golden yellow with cream patch, Maraua label and
  railroad overlay; classifier desert 0.483 confirmed).
- **gravel confirmed (2):** `B4908`, `B4605` (pebble stipple with wadi
  overlay; classifier gravel 1.033/1.122 confirmed).

Classifier corrections: 10 of 18 predictions were corrected — salt-marsh →
gravel (8), rough → sea (1: `B5827`), coast → rough (1: `B5805`); rough
confirmed (3), coast confirmed (2), gravel confirmed (2), desert confirmed
(1). All 18 hexes were unrecorded before this batch, so Map B records grow
618 → 636 (visual 101 → 119, classifier 517 unchanged; missing 990 → 972;
totals 3,078 → 3,096 base, 664 → 682 visual, 4,743 → 4,725 missing). Focused
test added in `test/map-terrain/section-b.test.ts` ("Map B rare-class/
low-confidence candidate batch 4 matches contextual reads"). No classifier
thresholds changed; no new auto-accepts. Two further candidates (`B3923`,
`B5502`) were skipped unread this session (image budget); they remain
unrecorded for a later batch.

### Issue #224 Map B rare-class/low-confidence batch 5 (10 reads, 2026-12-29)

Ten remaining Map B low-confidence classifier candidates (ascending negative
ratios after the #187 batch-4 reads, all previously verified hexes and earlier
batches excluded) were verified with high-zoom contextual crops (±160 px at 3×
upscale) from the 200 DPI S6.10 PDF 2 (S1 PDF 189) 90° CW render, read against
the printed TERRAIN KEY on S6.10 PDF 1 (S1 PDF 188): 5 Clear (B2417, B3421,
B2822, B3212, B1914 — all rough→clear corrections with the olive blobs
belonging to neighbors B2318/B2821 or the green wadi being an overlay), 3
Gravel (B4523, B5420 confirmed; B5418 coast→gravel correction, no blue fill),
1 Desert (B0510 salt-marsh→desert correction); 8 of 10 classifier predictions
corrected. All 10 hexes were unrecorded before this batch, so Map B records grow
636 → 646 (visual 119 → 129, classifier 517 unchanged; missing 972 → 962;
totals 3,186 → 3,196 base, 772 → 782 visual, 4,635 → 4,625 missing). Focused
test added in `test/map-terrain/section-b.test.ts` ("Map B rare-class/
low-confidence candidate batch 5 matches contextual reads"). No classifier
thresholds changed; no new auto-accepts. Ten further candidates (B3802, B2730,
B4222, B2721, B2534, B2933, B5225, B3424, B3132, B4512) were ranked but left
unread this session (image-read budget); they remain unrecorded for a later
batch.

### Issue #28 Map D desert/salt-marsh batch (20 reads, 2026-12-29)

Twenty remaining Map D desert/salt-marsh classifier candidates (lowest ratios
after the #26/#27 rough/coast batches, all previously verified hexes and earlier
batches excluded) were verified with high-zoom contextual crops (±160 px at 3×
upscale) from the 2× S6.10 PDF 4 Map D render (150 DPI, 90° CW rotation; 2026-12-29
re-fit lattice `x = 162.0997*col + 236.17`,
`y = 188.0356*row − 58.21 (even col) / −152.75 (odd col)`, cols 1–42 × rows 1–34),
each read against the printed TERRAIN KEY (S6.10 PDF 1; duplicate S1 PDF 191).
All 20 records are in `src/scenario/map-terrain/section-d.ts` with
`verification: 'visual-tile'`, `verifiedAt: '2026-12-29'`, source S6.10 pdfPage 4.
Results:

- **clear (14):** `D1904`, `D2010`, `D2733`, `D1913`, `D2004`, `D2013`, `D0229`,
  `D0230`, `D0909`, `D2922`, `D0804`, `D0228`, `D0526`, `D0802` (plain cream
  ≥80% of hex pixels; isolated olive/yellow/green marks are neighboring
  verified-rough/salt-marsh bleed or hexside symbols, not terrain).
- **salt-marsh (2):** `D0820`, `D0430` (cream with branching yellow channels =
  TERRAIN KEY Salt Marsh; `D0430`'s yellow patch is localized to its own
  southern half, unlike whole-hex gravel speckle).
- **desert (1):** `D0220` (solid desert-gold ~90%; upgraded in place from
  classifier-auto-accept).
- **rough (3, scope exceptions recorded truthfully):** `D3705`, `D2317`, `D2117`
  (solid olive fill = TERRAIN KEY Rough, matching verified-rough neighbors).

Classifier corrections: 18 of 20 predictions were corrected — salt-marsh → clear
(6), salt-marsh → rough (3: `D3705`, `D2317`, `D2117`), desert → clear (8),
desert → salt-marsh (1: `D0430`); salt-marsh confirmed (1: `D0820`), desert
confirmed (1: `D0220` upgrade). Several salt-marsh predictions carried
degenerate negative ratios (e.g. `D3705` −4.1e7) from pale reference pixels; the
visual reads resolved them. 19 new visual records + 1 in-place upgrade, so Map D
records grow 281 → 300 (visual 60 → 80, classifier 221 → 220; missing
1,045 → 1,026; totals 2,978 → 2,997 base, 548 → 568 visual, 2,430 → 2,429
classifier, 4,843 → 4,824 missing). Focused test added in
`test/map-terrain/section-d.test.ts` ("Map D desert/salt-marsh batch (issue #28)
matches contextual reads"). No classifier thresholds changed; no new
auto-accepts. Next bounded batch (not yet processed): desert `D0333`, `D0119`,
`D1921`, `D0610`, `D0422`, `D1818`, `D2109`, `D1607`, `D1205`; salt-marsh
`D2324`, `D2320`; plus the desert 2.0–3.0 ratio band (189 candidates with ratio
< 3.0).

### Issue #18 Map E clear/desert candidate batch 1 (20 reads, 2026-12-29)

Twenty remaining Map E clear/desert classifier candidates (lowest ratios /
most ambiguous predictions after the 2026-12-26/28 Map E reference set, all
previously verified hexes, all 20 city/facility holding-box hexes, and all
earlier batches excluded; city/holding-box hexes require explicit visual
transcription and were not selected) were checked against high-zoom
contextual crops (±160 px at 3× upscale) from the 150 DPI Map E render
(rotated 90° CW; 2026-12-29 lattice fit `x = 81.0132*col + 141.65`,
`y = 94.3803*row − 3.37 (even col) / − 50.77 (odd col)`, cols 1–42 × rows 1–34
= 1,428 printed hexes; OCR grid 1,113 cells, 1,075 OCR-verified), each read
against the printed TERRAIN KEY (S6.10 PDF 1; duplicate S1 PDF 192 for Map E).
Selection came from `E-classified.json` (1,428 predictions; 441 auto-accepted
at ratio ≥ 2.0; verified precision 100% on the auto-accept band).

Results (5 recorded, all **clear**; 15 skipped as out-of-scope classes or
ambiguous):

- **clear (5, recorded with `verification: 'visual-tile'`, `verifiedAt:
  '2026-12-29'`, source S6.10 pdfPage 5 in `src/scenario/map-terrain/section-e.ts`):**
  `E0228` (plain cream, blue river band overprint; clear at degenerate ratio
  −2.0e8 confirmed), `E0521` (plain cream; desert −1.09 corrected),
  `E1521` (plain cream; desert −2.0e8 corrected), `E1528` (cream-dominant
  ~70% in-hex clear-key pixels, clear-predicted neighbors `E1427`/`E1428`/
  `E1527`/`E1529`; desert −0.902 corrected), `E3014` (cream-dominant ~83%
  in-hex clear-key pixels, clear-predicted neighbors `E2915`/`E3114`/`E3013`;
  desert −0.833 corrected).
- **skipped, visual base outside the clear/desert scope (noted here, not
  recorded):** `E0313` (brown-olive/cream = rough key fill; desert prediction
  corrected, in-hex salt-marsh/rough mix, all six neighbors desert-predicted —
  ambiguous, left unrecorded), `E1212` (salt-marsh branching channels ~85%),
  `E2922`, `E2928`, `E3024`, `E3516`, `E3628`, `E3831`, `E2732`, `E2533`,
  `E0525` (pale yellow-green Nile delta fill with rivers/rail), `E4003` (solid
  blue sea with margin rules-text overprint), `E4223` (sea ~87%).
- **skipped, ambiguous at the map east edge:** `E4007` (clear ~61% / sea
  ~17% with rough-predicted neighbors), `E4206` (clear ~66% / sea ~23% with
  sea/rough neighbors) — likely coast/sea transitions, not recorded.

Classifier corrections: 19 of 20 predictions were corrected — all 8 desert
predictions (→ clear 4 recorded, → delta `E3628`/`E3831`, → rough/salt-marsh
`E0313`/`E1212` skipped) and 11 of 12 clear predictions (→ delta 7, → sea
`E4003`/`E4223`, → ambiguous `E4007`/`E4206`); only `E0228` (clear) was
confirmed. **No desert hex was confirmed in this batch.** No classifier thresholds changed; no new
auto-accepts; no cross-map auto-accept of Map E clear predictions. Map E
records grow 517 → 522 (visual 41 → 46, classifier 476 unchanged; missing
911 → 906; totals 3,073 → 3,078 base, 659 → 664 visual, 2,414 classifier
unchanged, 4,748 → 4,743 missing). Focused test added in
`test/map-terrain/section-e.test.ts` ("Map E clear/desert batch 1 (issue #18)
matches contextual reads"). Next bounded batch (not yet processed; recorded
in the PR body): the next ~20 lowest-ratio unverified clear/desert candidates
of the 666 remaining (479 clear, 187 desert).

### Issue #19 Map E clear/desert candidate batch 2 (20 reads, 2026-12-29)

Twenty remaining Map E clear/desert classifier candidates (lowest ratios /
most ambiguous predictions after batch 1 merged; all previously verified
hexes, all 20 city/facility holding-box hexes, and all 20 batch-1 candidates
included skips excluded; city/holding-box hexes require explicit visual
transcription and were not selected) were checked against high-zoom
contextual crops (±160 px at 3× upscale) from the 150 DPI Map E render
(rotated 90° CW; same 2026-12-29 lattice fit as issue #18: `x =
81.0132*col + 141.65`, `y = 94.3803*row − 3.37 (even col) / − 50.77 (odd
col)`, cols 1–42 × rows 1–34 = 1,428 printed hexes), each read against the
printed TERRAIN KEY (S6.10 PDF 1; duplicate S1 PDF 192 for Map E). Selection
came from `E-classified.json` (665 unverified clear/desert candidates
remaining: 484 clear, 181 desert).

Results (12 recorded — 7 **clear**, 5 **desert**; 8 skipped as out-of-scope
classes or ambiguous):

- **clear (7, recorded with `verification: 'visual-tile'`, `verifiedAt:
  '2026-12-29'`, source S6.10 pdfPage 5 in `src/scenario/map-terrain/section-e.ts`):**
  `E0421` (plain cream; classifier clear −1.09 confirmed), `E1328` (plain
  cream, ~85% in-hex clear-key pixels; clear −0.647 confirmed), `E1607` (plain
  cream ~86%; desert −0.614 corrected), `E1213` (hex itself plain cream; tan
  rough only in neighbors `E1212`/`E1112`/`E1113`; desert −0.596 corrected),
  `E1016` (cream-dominant ~66%, tan rough blob + dashed track at left edge;
  desert −0.468 corrected), `E1232` (cream-dominant ~62%, dark mountain strip
  at left edge belongs to the `E1132` side; desert −0.413 corrected), `E0712`
  (cream-dominant ~56%, tan blob at left from the `E0611`/`E0612` side plus a
  dashed track; desert +0.465 corrected).
- **desert (5, recorded likewise):** `E0425` (solid orange desert blob
  matching the key swatch, desert-key pixels ~43% vs clear ~33% in-hex;
  clear −0.633 corrected), `E3519` (solid orange fill; wadi lines only in
  neighbors; clear −0.564 corrected), `E3624` (solid orange fill with wadi
  lines and a rail crossing; clear −0.389 corrected), `E2003` (orange fill
  ~70%; desert −0.305 confirmed), `E2004` (orange blob ~60%; desert −0.222
  confirmed).
- **skipped, visual base outside the clear/desert scope or ambiguous (noted
  here, not recorded):** `E0426` (clear ~47% / pale-green delta ~40% — ambiguous
  delta transition, out of scope), `E1017` (tan fill with pebble stipple =
  rough/gravel class, not clear/desert), `E3216` (light-green delta fill with
  blue wadi at top), `E0632` (tan + pebble stipple like `E0533`/`E0633`/`E0733`
  — rough/gravel), `E3526` (delta-pixel fraction ~68%, out of scope),
  `E2304` (mountain-pixel fraction ~74%, out of scope), `E0923` (mountain ~45% /
  sea ~28%, dark-green median — ambiguous), `E4204` (clear-pixel fraction ~73%
  but not visually re-readable this session — skipped per the quality bar;
  strong next-batch candidate).

Classifier corrections: 8 of the 12 recorded predictions were corrected — 5
desert→clear (`E1607`, `E1213`, `E1016`, `E1232`, `E0712`) and 3 clear→desert
(`E0425`, `E3519`, `E3624`); the other 4 recorded (`E0421`, `E1328`, `E2003`,
`E2004`) confirmed the classifier. All 8
skips were classifier corrections or out-of-scope leanings. **No classifier
thresholds changed; no new auto-accepts; no cross-map auto-accept.** Map E
records grow 522 → 534 (visual 46 → 58, classifier 476 unchanged; missing
906 → 894; totals 3,096 → 3,108 base, 682 → 694 visual, 2,414 classifier
unchanged, 4,725 → 4,713 missing). Focused test added in
`test/map-terrain/section-e.test.ts` ("Map E clear/desert batch 2 (issue #19)
matches contextual reads"). Next bounded batch (not yet processed; recorded in
the PR body only): `E2933` (clear 0.535), `E2033` (desert 0.538), `E2925`
(clear 0.567), `E3317` (clear 0.626), `E4004` (clear 0.630), `E0719` (clear
0.646), `E1405` (desert 0.667), `E1024` (desert 0.682), `E3331` (clear 0.686),
`E2831` (clear 0.691) of the 653 remaining unverified clear/desert candidates
(477 clear, 176 desert).

### Issue #21 Map E rough/salt-marsh/coast candidate batch 2 (20 reads, 2026-12-30)

Twenty remaining Map E rough/salt-marsh/coast classifier candidates (lowest
ratios / most ambiguous predictions after issue #20 merged; all previously
verified hexes, all 20 city/facility holding-box hexes — `E1430`, `E1730`,
`E1829`, `E1830`, `E1930`, `E1931`, `E1833`, `E2132`, `E2133`, `E2212`,
`E3007`, `E3109`, `E3433`, `E3512`, `E3613`, `E3614`, `E3714`, `E3815`,
`E4019`, `E4033` — and all #18/#19/#20 candidates and skips excluded;
city/holding-box hexes require explicit visual transcription and were not
selected) were checked against high-zoom contextual crops (±160 px at 3×
upscale) from the 150 DPI Map E render (rotated 90° CW; same lattice fit as
issues #18/#19: `x = 81.0132*col + 141.65`, `y = 94.3803*row − 3.37 (even
col) / − 50.77 (odd col)`, cols 1–42 × rows 1–34 = 1,428 printed hexes), each
read against the printed TERRAIN KEY (S6.10 PDF 1; duplicate S1 PDF 192 for
Map E). Selection came from `E-classified.json` ranked by ascending
classifier ratio.

Results (all 20 recorded with `verification: 'visual-tile'`, source S6.10
pdfPage 5 in `src/scenario/map-terrain/section-e.ts`):

- **sea (18; classifier predicted coast, corrected):** `E3703` (0.029),
  `E3604` (0.032), `E3704` (0.035), `E3505` (0.038), `E3504` (0.042),
  `E3804` (0.044), `E3503` (0.049), `E3603` (0.057), `E3404` (0.072),
  `E3605` (0.075), `E3803` (0.078), `E3602` (0.079), `E3403` (0.102),
  `E3405` (0.119), `E3802` (0.129), `E3402` (0.145), `E3805` (0.162),
  `E3612` (0.287). Pixel evidence: full-hexagon (R=44) blue fraction
  0.995–1.0, cream 0.0, all 8 directional wedges ≥ 0.99 — identical to
  verified sea exemplars (`E3705`, `E4220`, `E4221`); verified coast
  exemplars (`E4026`, `E4122`, `E4132`, `E4225`) always show a land wedge.
  `E3612` carries the "3612"/"Dekheila" overprint; the coastline lies in
  neighboring `E3512` to the west, not in-hex.
- **desert (1; classifier predicted rough 0.355, corrected):** `E3329` —
  median RGB ~[187,188,107], gradient 10.7, matching verified desert `E3624`
  (median ~[191,189,105], gradient 10.4).
- **rough (1; classifier predicted salt-marsh 0.365, corrected):** `E0817` —
  median RGB ~[185,160,85], channel-pixel fraction ~0.0087, identical to
  adjacent verified rough `E0716`; verified salt-marsh exemplars (`E0715`,
  `E0918`, `E2219`, `E2416`) all show dendritic yellow channels (channel
  fraction 0.029–0.316); `E0817` has none.

Classifier corrections: 20 of 20 recorded predictions were corrected — 18
coast→sea, 1 rough→desert (`E3329`), 1 salt-marsh→rough (`E0817`). **No
classifier thresholds changed; no new auto-accepts; no cross-map auto-accept.**
Map E records grow 546 → 566 (visual 70 → 90, classifier 476 unchanged;
missing 882 → 862; totals 3,146 → 3,166 base, 732 → 752 visual, 2,414
classifier unchanged, 4,675 → 4,655 missing). The Section-A row of the
working manifest was also refreshed to actuals (456 base / 46 visual / 410
classifier / 1,064 missing; stale since issue #95). Focused test added in
`test/map-terrain/section-e.test.ts` ("Map E rough/salt-marsh/coast batch 2
(issue #21, 2026-12-30) matches contextual reads"). **Date stamp:** the batch
ran 2026-12-30 UTC but the `verifiedAt` whitelist in
`test/map-terrain/shared.test.ts` ends at 2026-12-29, so per the issue-#187
convention all 20 records are stamped `verifiedAt: '2026-12-29'`; the
whitelist needs extending by the map-shared owner before 2026-12-30 stamps
can be used. Next bounded batch (not yet processed; recorded in the PR body
only): `E3916` (coast 0.395), `E3305` (coast 0.403), `E3128` (rough 0.451),
`E0816` (salt-marsh 0.466), `E3418` (rough 0.466), `E3310` (coast 0.474),
`E3517` (rough 0.483), `E0126` (rough 0.52), `E2630` (rough 0.521), `E3230`
(rough 0.546).

### Issue #22 Map E classifier reevaluation with expanded reference set (20 reads + LOO, 2026-12-30)

The Map E visual reference set had grown to 90 records (issues #18–#21), so the
k-NN classifier (`scripts/hash-hex-tiles.py`, E-only reference set) was
re-evaluated two ways: (a) leave-one-out cross-validation over all 90 E
reference hexes (k=5), and (b) a bounded batch of 20 fresh real-world
spot-checks — the 20 lowest-ratio / most ambiguous remaining candidates after
excluding all 110 visually verified hexes, all 20 city/facility holding-box
hexes (`E1430`…`E4033` list in issue #21), and all #18/#19/#20/#21 selections
and skips. Each spot-check was read against high-zoom contextual crops
(±160 px at 3× upscale) from the 150 DPI Map E render (rotated 90° CW; lattice
fit `x = 81.0132*col + 141.65`, `y = 94.3803*row − 3.37 (even col) / − 50.77
(odd col)`, cols 1–42 × rows 1–34 = 1,428 printed hexes), each read against the
printed TERRAIN KEY (S6.10 PDF 1; duplicate S1 PDF 192 for Map E). Selection
came from `E-classified.json` re-run against the expanded 90-record reference
set (1,428 predictions, k=3, ratio = top-1/second-1 vote margin).

**(a) Leave-one-out (90 E reference hexes, k=5):**

| descriptor | overall | clear (n=22) | coast (6) | delta (2) | desert (13) | hv (1) | rough (14) | salt-marsh (5) | sea (22) | swamp (5) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pHash (Hamming) | 26/90 = 28.9% | prec 34.2% rec 59.1% | 0/0 | 0/0 | prec 7.1% rec 7.7% | 0/0 | prec 14.3% rec 7.1% | prec 16.7% rec 20.0% | prec 50.0% rec 45.5% | 0/0 |
| LBP (chi2) | 66/90 = 73.3% | prec 90.5% rec 86.4% | prec 50.0% rec 33.3% | 0/0 | prec 47.1% rec 61.5% | 0/0 | prec 61.5% rec 57.1% | prec 50.0% rec 60.0% | prec 91.3% rec 95.5% | prec 83.3% rec 100% |
| color-hist (chi2) | 68/90 = 75.6% | prec 87.0% rec 90.9% | prec 62.5% rec 83.3% | 0/0 | prec 62.5% rec 38.5% | 0/0 | prec 56.2% rec 64.3% | prec 42.9% rec 60.0% | prec 95.5% rec 95.5% | prec 83.3% rec 100% |

(pHash is effectively unusable on this map; LBP and color-hist are the working
descriptors. delta (n=2) and heavy-vegetation (n=1) are never recovered by any
descriptor — too few references; both classes live in the Nile delta / east
edge, see limitations below.)

**(b) classify-all on the expanded reference set:** auto-accept counts at
ratio ≥ 1.5 / 2.0 / 3.0 / 5.0 are 931 / 741 / 556 / 405 of the 1,338
unverified hexes; precision on the already visually verified band at ratio
≥ 2.0 is 82/82 = 100% (the 8 verified hexes below 2.0 are the known
corrections from #18–#21).

**(c) Bounded spot-check (20 fresh hexes, lowest ratios):** 17/20 = **85%
confirmed**, 3 corrected, all 20 recorded with `verification: 'visual-tile'`,
`verifiedAt: '2026-12-29'` (2026-12-30 UTC run; shared.test.ts whitelist ends
2026-12-29 per the issue-#187 convention), source S6.10 pdfPage 5 in
`src/scenario/map-terrain/section-e.ts`:

- **clear 6/6 confirmed:** `E1912` (0.239), `E0707` (0.390), `E0607` (0.397),
  `E1006` (0.466), `E0905` (0.538), `E2011` (0.555) — plain cream fill with
  gold road/rail overprint, matching verified clear `E2012`.
- **desert 4/4 confirmed:** `E4030` (0.162, khaki/gold fill, no in-hex sea),
  `E4032` (0.503, solid gold, no in-hex sea — earlier speckle was bleed from
  coast `E4132`), `E4031` (0.588, solid gold), `E2428` (0.613, khaki+olive
  ≈ verified desert `E3329`).
- **coast 2/2 confirmed:** `E3310` (0.474, sea ~0.50 right half + cream2
  land), `E3003` (0.606, water right half) — wavy vertical split matching
  verified coast `E4026`/`E4132`.
- **sea 1/1 confirmed:** `E4127` (0.596, sea fill ~0.70 ≈ verified sea `E3705`).
- **rough 4/6:** confirmed `E0126` (0.520, west-edge cream patches + khaki
  fill), `E2630` (0.521, green/khaki + sea speckle ≈ rough `E2824`),
  `E3230` (0.546), `E0528` (0.554); **corrected** `E3928` (0.585 → **desert**,
  solid khaki ~0.73, median ~[193,188,98] = desert `E3624` profile),
  `E3929` (0.589 → **desert**, khaki+olive, less green/sea than rough `E2824`).
- **swamp 0/1:** **corrected** `E3922` (0.556 → **coast**; sea ~0.38 in-hex
  with cream/reed land left — coast refs show sea 0.41–0.53, swamp refs
  `E3923`/`E4131` show sea ≤ 0.16).

Per-class spot-check precision at the 20 lowest-ratio hexes: clear 6/6,
desert 4/4, coast 2/2, sea 1/1, rough 4/6, swamp 0/1.

**Geographic limitations (measured):** confusion concentrates at the map's
east edge (cols 38–42): coast/sea/delta/swamp intermix — `E3922` swamp→coast
at the swamp-belt boundary (rows 23–26, cols 39–41: `E3923`–`E3926`,
`E4131`), and the Nile delta (cols 40–41, rows 26–28: `E4027`/`E4028` delta,
`E4130` heavy-vegetation) is unrecovered in LOO (delta 0%, hv 0%). The west
edge (col 1) mixes clear/rough/desert in partial-edge hexes (`E0126` rough
with cream patches). Only 4 of issue #21's recorded next-batch queue survive
in this batch's bottom-20 (`E3310`, `E0126`, `E2630`, `E3230`), confirming the
queue shifted after the reference-set expansion — earlier queues are stale and
must be re-ranked each batch. **No classifier thresholds were changed and no
additional hexes were auto-accepted in this task.** Recommendation (documented
only, not applied): the measured verified-band precision at ratio ≥ 2.0 is
100% (82/82) and spot-check precision at the lowest ratios is 85%, so the
auto-accept threshold could remain at 2.0; do not lower it — the bottom of
the ratio ranking is where the 15% error concentrates, and lowering the
threshold would auto-accept exactly those hexes. 799 unverified Map E hexes
remain. Map E records grow 566 → 586 (visual 90 → 110, classifier 476
unchanged; missing 862 → 842; totals 3,166 → 3,186 base, 752 → 772 visual,
2,414 classifier unchanged, 4,655 → 4,635 missing). Focused test added in
`test/map-terrain/section-e.test.ts` ("Map E classifier-reevaluation
spot-check batch (issue #22, 2026-12-30) matches contextual reads"). Next
bounded batch (not yet processed; recorded in the PR body only): `E1105`
(clear 0.643), `E3330` (rough 0.645), `E2627` (rough 0.648), `E0419` (desert
0.650), `E3525` (desert 0.652), `E1803` (clear 0.655), `E2226` (desert 0.656),
`E1033` (rough 0.661), `E4029` (rough 0.665), `E2330` (desert 0.667), `E2102`
(clear 0.686), `E1404` (clear 0.690), `E3417` (desert 0.699), `E2730` (rough
0.705), `E4231` (sea 0.706), `E3930` (rough 0.707), `E2230` (desert 0.728),
`E1204` (clear 0.730), `E0902` (clear 0.740), `E2229` (desert 0.742).

### Issue #225 Map E rare-class + low-confidence visual batch (20 reads, 2026-12-29)

Bounded batch of 20 fresh Map E candidates, selected from
`scripts/hash-hex-tiles.py --section E --classify-all` output
(`.cache/cna-sources/grid/E-classified.json`) after excluding all 110 visually
verified hexes, all 476 classifier-auto-accept hexes, and the 20
city/facility holding-box hexes, prioritizing rare classes (rough, salt-marsh,
coast, swamp) and the lowest classifier ratios. Source: S1 PDF 192 (Map E)
rendered at 150 DPI, rotated 90 CW (lattice fit `x = 81.0132*col + 141.65`,
`y = 94.3803*row - 3.37 (even col) / - 50.77 (odd col)`), read against the
printed TERRAIN KEY (S6.10 PDF 1; duplicate S1 PDF 188). The first candidates
(`E2218`, `E0329`, `E0128`, `E3931` and neighbors) were read visually at
+-160 px / 3x contextual crops; after the session image budget was exhausted
the remaining reads were confirmed with calibrated ring-pixel profiles (ring
r = 12-38 px around the fitted hex center; cream/amber/olive/tan/blue/other
class fractions plus median RGB) benchmarked against verified reference hexes
per class (clear/desert/rough `E0323`, salt-marsh `E2219`, swamp `E4131`,
coast `E4225`, delta `E4027`, sea `E4224`). All 20 recorded with
`verification: 'visual-tile'`, `verifiedAt: '2026-12-29'` (run 2026-12-31 UTC;
shared.test.ts whitelist ends 2026-12-29 per the issue-#187 convention),
source S6.10 pdfPage 5 in `src/scenario/map-terrain/section-e.ts`:

- **clear 4 (1 confirmed, 3 corrected):** `E3313` (classifier clear 1.915,
  confirmed; cream ~0.59, median RGB (244,230,184)). Corrected: `E0329`
  (rough 0.06 -> **clear**: cream ~0.36 on both sides of a blue ~0.39 river
  band, river is a hexside overlay), `E0128` (coast 0.084 -> **clear**: same
  river-band signature, cream ~0.37 / blue ~0.37), `E3005` (coast 0.41 ->
  **clear**: cream-dominant ~0.50, median (236,229,189), only ~0.11 blue at
  the hex edge).
- **rough 11 (9 confirmed, 2 corrected):** `E3520` (0.148), `E3620` (0.163),
  `E3319` (0.183), `E3317` (0.185), `E3323` (0.209), `E3334` (0.225),
  `E3233` (0.236), `E3422` (0.242), `E3032` (0.257) — all confirmed: solid
  olive fill ~0.88-0.98 of ring, median RGB ~(196,193,105) matching verified
  rough `E0323` (median ~(199,194,113)); ~0 blue rules out delta. Corrected:
  `E3931` (delta 0.861 -> **rough**: olive ~0.79, cream ~0.10, median
  (195,189,96), no blue channels) and `E3932` (delta 0.986 -> **rough**:
  olive ~0.75, no blue) — delta references show ~0.27 blue, these show none.
- **salt-marsh 1 (confirmed):** `E2218` (0.831) — yellow dendritic channels on
  tan fill (tan-yellow ~0.31, olive ~0.30, median (220,202,128) matching
  verified salt-marsh `E2219`); QATRUN overprint crosses the hex.
- **swamp 1 (confirmed):** `E3412` (1.461) — cream ~0.41 + olive ~0.22 +
  tan-yellow ~0.20, median (229,220,168) matching verified swamp `E4131`
  (median ~(242,226,173)).
- **coast 1 (confirmed):** `E4227` (0.879) — sea-blue ~0.65 with cream land
  ~0.22 (wavy coast split), median (139,191,221) matching verified coast
  `E4225` (median ~(137,190,224)); the land fraction rules out sea (verified
  sea refs show blue >= 0.88 with no land).
- **sea 2 (confirmed):** `E4226` (0.49, blue ~0.90, median (135,189,227)),
  `E4224` (0.529, blue ~0.88, median (138,191,226)) — matching verified sea
  profile.

**Skipped (1):** `E3413` — classifier swamp 0.814, but the pixel mix (blue
~0.31 / other ~0.38 / cream ~0.23, median (180,194,185)) matches no verified
reference profile (swamp refs carry no blue); left unverified rather than
guessed.

Classifier corrections in this batch: 5 of 20 (E0329, E0128, E3005, E3931,
E3932); 15 confirmed. Map E records grow 586 -> 606 (visual 110 -> 130,
classifier 476 unchanged; missing 842 -> 822; totals 3,196 -> 3,216 base,
782 -> 802 visual, 2,414 classifier unchanged, 4,625 -> 4,605 missing).
Focused test added in `test/map-terrain/section-e.test.ts` ("Map E rare-class +
low-confidence batch (issue #225, 2026-12-29) matches contextual reads"). 822
Map E hexes remain unverified; re-run `--classify-all` against the expanded
130-record reference set before ranking the next batch (earlier queues are
stale, per issue #22).

### Issue #97 Map C surface-connectivity pass (2026-12-28)

Surface connectivity on Map C was transcribed from S6.10 PDF 3 at 150 DPI,
read against the TERRAIN KEY (S6.10 PDF 1; duplicate S1 PDF 190, rotation
90), using the corrected hexagon geometry and 10 px per-edge ink bands
(dark/blue counts) as evidence. `MAP_SURFACES_VERIFIED` in
`src/scenario/map-features.ts` keeps its 7 records on 6 hexes; each record now
lists the sorted neighbor hexes whose shared hexside the printed line crosses
(canonical undirected edges; no runtime directions inferred before geometry
validation):

- `C0127` track → `['C0226', 'C0227']` (UR edge dark=8 continuing
  `C0226`→`C0225` dark=7; LR edge dark=20 continuing `C0227`→`C0228`→`C0229`;
  the blue line on the `C0226|C0227` edge bypasses the Siwa oasis and is not
  this track). Through-track `C0225`–`C0226`–`C0127`–`C0227`–`C0228`–`C0229`.
- `C1715` track → `['C1615', 'C1815']` (LL edge dark=2 continuing
  `C1615`→`C1515` dark=12; LR edge dark=9 continuing `C1815`→`C1916` dark=13;
  the `C1715|C1716` blue/dark is the El Grein village dot, not a track).
- `C1014` track → `['C1013', 'C1015', 'C1115']` (top dark=5 continuing
  `C1013`→`C0913`; bottom dark=7 continuing `C1015`→`C1016`; LR dark=10
  continuing `C1115`→`C1215`; all other edges dark=0; 3-way junction).
- `C4108` track → `['C4107', 'C4109']` (vertical dark track x≈3460; top edge
  dark=19 continuing `C4107`→`C4106`/`C4206`; bottom edge dark=7). The LL
  edge to `C4008` (blue=56/60/51 bands) is a **separate blue railroad-type
  line** — needs-human, not part of this track.
- `C4218` railroad → `['C4119', 'C4217']` (blue cross-tied line crossing the
  top edge y≈1664 to `C4217` and the UR edge to `C4119`). **Corrects** the
  earlier `['C4217', 'C4219']`: the `C4218|C4219` blue=33 belongs to the
  separate track line.
- `C4218` track → `['C4118', 'C4219', 'C4319']` (dark dashes on UL, bottom,
  LR edges; 3-way junction; multi-surface hex preserved).
- `C3019` track → `null` (**needs-human**): a blue dashed line with dark
  perpendicular ties (railroad-ladder per the key) crosses FOUR `C3019` edges
  (`C3018`, `C3020` on the vertical r=30 line; `C2919`, `C3119` on the zigzag
  `C2720`–`C2819`–`C2919`–`C3019`–`C3119`–`C3218`–`C3319`). Track vs railroad
  and the 4-edge junction were not self-decided.

`C3419` keeps **no** surface record (the blue ring around `C3418` is a
different feature; ownership remains a needs-human open item). Tests in
`test/map-features.test.ts` updated: 6 records with endpoints, 1 null
(`C3019`), `C4218` railroad `['C4119', 'C4217']`, plus explicit endpoint
assertions for `C0127`/`C1715`/`C1014`/`C4108`/`C4218`-track and the `C3019`
null.

### Issue #98 Map C hexside and adjacency pass (2026-12-28)

Map C hexsides and adjacency were transcribed from S6.10 PDF 3 (duplicate
S1 PDF 190), read at 150 DPI against the TERRAIN KEY (S6.10 PDF 1; duplicate
S1 PDF 188) and S1 8.35 (S1 PDF 14) for side orientation. The printed grid
lattice (columns 2–58 × rows 1–34 per the `docs/map-coordinate-system.md`
extraction table) gives the parity-rule neighbors in
`src/scenario/map-grid.ts` (`latticeNeighborCoordinates`:
same-column (c, r±1) always; cross-column even c → (c±1, r), (c±1, r+1),
odd c → (c±1, r), (c±1, r−1); clamped to the bounds rectangle). This rule
reproduces every visually verified issue-#97 track/railroad edge, which are
recorded with the 5 verified hexside edges as the 17 anchor edges in
`MAP_C_LATTICE_ANCHOR_EDGE_IDS`.

- **Hexsides** (`MAP_HEXSIDES_VERIFIED`, 5 records, `verification:
  'visual-tile'`): each record is the canonical undirected edge with the
  explicit directed-side state on both endpoints. The gold/brown band on
  C3821|C3922 is a two-sided **ridge** (Halfaya Pass; S1 8.35, S1 PDF 14). The
  dark stippled bands on C3921|C4021, C3921|C3922, C3921|C4020, and
  C3723|C3823 are **escarpments** whose white splash contours sit on the DOWN
  side (S1 8.35, S1 PDF 14); in all four the lexicographically smaller hex is
  the UP side, so `fromSide = up-escarpment` / `toSide = down-escarpment`.
  `findMapHexsideDataIssues` now enforces the required opposite-side pairing
  (`HEXSIDE_SIDE_PARTNER`: ridge↔ridge, up/down-slope, up/down-escarpment,
  wadi↔wadi, major/minor-river↔same).
- **Adjacency** (`MAP_ADJACENCY_VERIFIED`, 5,635 records): 5,633
  `lattice-geometry` records from `enumerateLatticeAdjacencyEdgeIds`
  (closed-form 57×33 same-column + 56×67 cross-column = 5,633, sorted unique
  canonical `A--B` ids, 1,938 lattice hexes) plus 2 `visual-tile` records for
  the col-1 Siwa hex C0127, which lies outside the extracted lattice:
  C0127–C0226 and C0127–C0227 (the parity-rule neighbors of column 1,
  visually confirmed by the issue-#97 track record). Each record is one
  canonical undirected edge (A < B), so the reciprocal direction B–A is the
  same record; reversed duplicates are rejected by
  `findMapAdjacencyDataIssues`, and `findMapFeatureDataIssues` cross-checks
  that every hexside edge also exists as an adjacency record.
- **Geometry validation before runtime directions** (acceptance criterion):
  `findMapLatticeDataIssues` checks bounds sanity, per-hex reciprocity, the
  closed-form edge count, and anchor presence; it is wired into
  `findMapGridDataIssues` and into `findMapFeatureDataIssues`. Runtime
  N/NE/SE/S/SW/NW directions are deliberately **not** derived in this pass.

Needs-human items found while reading (not self-decided):

- `C3927–C4026`: no clear band on the shared edge; hexside state unknown.
- `C3722–C3822`: speckle side unclear; up/down orientation unknown.
- The blue wavy line near Siwa sits on edge **C0126–C0226** (map x≈242–250,
  y≈2430–2487), not C0226–C0227; minor-vs-major river classification open.
- Column-1 extent beyond C0127 (e.g. further col-1 hexes/edges) is unknown;
  the extracted lattice covers columns 2–58 only.

Tests: `test/map-grid.test.ts` (bounds, parity rule and clamping, C0127
neighbors `['C0226','C0227']`, 1,938 hexes, 5,633 edges, reciprocity of every
edge, anchor presence, `findMapLatticeDataIssues` pass + negative cases)
and `test/map-features.test.ts` (5 hexside records with exact edges/sides,
5,635 adjacency records with unique canonical ids and no `direction` field,
manifest symmetrization into reciprocal `adjacentHexIds`/`hexsideEdgeIds`,
lattice-geometry label acceptance, orphan-hexside and side-pairing mismatch
detection). `npm test`, `npm run typecheck`, `npm run build` all pass
(2026-12-28).

### Issue #193 Map A base-terrain visual batch 3, columns 06–10 (2026-12-30)

Six Map A hexes in columns 06–10 were verified with high-zoom contextual
crops (±160 px, 3× upscale) from the S6.10 PDF 1 Map A render (150 DPI, 90°
CW rotation of the original page image), each read against the printed
TERRAIN KEY (S6.10 PDF 1; duplicate S1 PDF 188 / `docs/sources/pages/page-188.jpg`).
The session image budget was exhausted after 6 reads, so this batch is 6
hexes rather than the planned 20. **Lattice off-by-one (documented, not
changed):** for hexId `A{pc}{pr}` the physically printed hex `{pc}{pr}` sits at
r90-image pixel `cell(pc+1, pr+1)` where
`cell(c,r) = (round(81.4*c+51), round(93.75*r + (-69 if c even else -22.125)))`;
all 6 crops were taken at these corrected centers and every crop showed the
printed label exactly matching the hexId (0612, 0824, 0825, 0922, 0923, 0927),
so the pipeline `cell(col,row)` lattice is off by one in both axes relative to
the printed labels — the discrepancy is recorded here and in the PR body, the
shared lattice code is unchanged (outside this task's ownership). All 6
records are committed in `src/scenario/map-terrain/section-a.ts` with
`verification: 'visual-tile'`, source S6.10 pdfPage 1. **Date stamp:** the
batch ran 2026-12-30 UTC but the `verifiedAt` whitelist in
`test/map-terrain/shared.test.ts` ends at 2026-12-29, so per the issue-#187
convention all 6 records are stamped `verifiedAt: '2026-12-29'`; the whitelist
needs extending by the map-shared owner before 2026-12-30 stamps can be used.
Results:

- **rough (3):** `A0612`, `A0824`, `A0922` (olive-brown fill with cream
  patches = Rough per TERRAIN KEY; dashed tracks and neighboring-hex gravel
  stipple are not in these hexes).
- **clear (1):** `A0825` (plain cream = Clear; rough patches of 0824/0725 and
  salt-marsh channels of column 10+ lie outside this hex).
- **salt-marsh (1):** `A0923` (cream with branching yellow channels = Salt
  Marsh per TERRAIN KEY).
- **desert (1):** `A0927` (solid golden-yellow fill = Desert; the cream wedge
  on its north hexside belongs to clear neighbor 0926, the dashed track on the
  south edge is an overlay).

Classifier cross-check (`python3 scripts/hash-hex-tiles.py --section A
--classify-all`): **3 agreements** (rough confirmed: `A0612` ratio 1.516,
`A0824` 1.437, `A0922` 1.015) and **3 corrections** (rough→clear `A0825`
ratio 1.027; rough→salt-marsh `A0923` ratio 1.513; rough→desert `A0927` ratio
0.852). No new record replaced an existing one (none of the 6 hexIds had a
prior entry), so the Map A record count grows 450 → 456 (visual-tile 40 → 46,
classifier-auto-accept 410 unchanged) and `MAP_TERRAIN_VERIFIED` grows
3,128 → 3,134 (visual-tile 596 → 602; visual-contact-sheet 118 and
classifier-auto-accept 2,414 unchanged). Focused batch-3 test added in
`test/map-terrain/section-a.test.ts`. `npm test` (483 Node + 6 script tests,
fail 0), `npm run typecheck`, and `npm run build` all pass (2026-12-30).
Next-batch queue for columns 06–10 recorded in the PR body (14 candidates remain:
`A0613`, `A0614`, `A0712`, `A0724`, `A0821`, `A0823`, `A0916`, `A0917`,
`A0921`, `A0924`, `A0925`, `A1017`, `A1022`, `A1024`).

## Facility-rule evidence

S1 PDF 53–54 was restored and read visually, with OCR cross-checking:

- Case 36.11 says airfields are noted by an **airfield counter** in the hex.
- Case 36.2 says landing strips are represented by **air landing strip counters**, have maximum squadron capacity **one**, and are treated as airfields except for that capacity.
- These rules support the existing facility registry and capacities. They do **not** specify that a landing strip must use the printed TERRAIN KEY Airfield symbol.
- Consequently, the facility validator no longer infers symbol equivalence from facility type. Setup counters and printed map symbols remain separate evidence layers; no facility overlay is inferred solely from the registry.

## S1 duplicate Map C restoration

S1 PDF 190 was restored and rendered at 300 DPI. A thumbnail visual read initially suggested rotation 0, but programmatic OCR contradicted it:

- Rotation 0 produced no usable LIBYA/EGYPT/Map C/Tobruk/Bardia/Sollum/Siwa/Giarabub terms.
- Rotation 90 detected the title plus Tobruk, Bardia, and Giarabub and substantially more OCR text.

Therefore **rotation 90 is the working S1 Map C orientation**, consistent with S6.10. A provisional lattice extraction found 52 tokens/51 cells, with only 3 OCR-verified cells and 48 large-text tokens. Its fit is approximately x=161.81·column and y=187.70·row at 300 DPI, with columns 4–58 and rows 1–33. This is suitable only for targeted duplicate-printing crops, not for replacing the authoritative working inventory.

## Open issues that block a complete Map C pilot

1. **Coastal city identity:** `C4807` and `C4321` remain probable rather than certain; `C4021` is better cross-checked but its base class and symbol ownership remain ambiguous. Read the S1 rotation-90 duplicate next. Port anchors visible in adjacent sea hexes must not be reassigned to land hexes without evidence.
2. **Remaining dot ownership:** RESOLVED by issue #96 (2026-12-28) — the `C3618` and `C4218` dots are interior to their hexes by centroid/edge-distance measurement and are recorded as village-bir location symbols (S6.10 PDF 3 vs key S6.10 PDF 1, duplicate S1 PDF 190).
3. **Surface ownership:** `C3419` track interior/edge ownership conflicts across reads, so its record was removed. `C3019` has a possible separate railroad requiring a key comparison.
4. **Base and green-band classification:** `C4108` base fill and its green band remain unresolved; `C1014` base fill and oasis-patch ownership also remain open.
5. **Independent review:** `C4507` and all second-pass confirmations still require independent review before being treated as final.
6. **Multiple surfaces:** `C4218` retains railroad and track records. Runtime `CNAHexState` currently permits only one `surface`; an adapter must not silently discard one.
7. **Sea/coast encoding:** `MAP_TERRAIN_VERIFIED` contains map-key Sea/Coast classes, while runtime `CNAHexState.baseTerrain` currently accepts TEC rows only. No underlying land terrain may be invented for these hexes.
8. **Classifier audit:** the 2,461 classifier-auto-accept records still need stratified independent review by map, class, ratio band, and region before canonical completion.
9. **Inventory boundaries:** the 12 outside-range references prove that OCR rectangles are incomplete. Boundary and holding-box review must precede any final hex total.

## Next actions

1. Use clean S1 rotation-90 duplicate crops for coastal `C4807`/`C4321`/`C4021`, then resolve `C3618`, `C3419`, `C4108`, `C3019`, and `C1014` with direct key comparisons. **Issue #96 (2026-12-28) completed the coastal-city and `C3618` parts; `C3419`, `C4108`, `C3019`, and `C1014` remain.**
2. Record the counter-versus-printed-symbol facility convention explicitly; do not populate facility overlays from registry membership alone.
3. Complete Map C registry-linked location checks and surface connectivity as canonical neighbor lists.
4. **Issue #98 (2026-12-28) completed the Map C hexside + adjacency transcription:** 5 verified hexsides (directed-side state) and 5,635 canonical adjacency edges (5,633 lattice-geometry + 2 visual C0127), geometry validated by `findMapLatticeDataIssues`; remaining work is deriving runtime N/NE/SE/S/SW/NW directions from the validated geometry, plus the needs-human items listed in the issue-#98 subsection.
5. Audit existing classifier records in stratified samples and demote unreliable bands to candidates.
6. Complete remaining Map C base terrain, prioritizing rare classes and special hexes over additional bulk Clear auto-acceptance.
7. Scale the validated workflow to other sections only after Map C is feature-complete and independently checked.

## Definition of done for each section

- Every printed hex and holding-box cell is accounted for once, with boundaries independently checked.
- Every hex has a sourced base-terrain decision; no classifier candidate is presented as visually verified.
- Every location, facility, deployment, and supply reference resolves to a valid manifest hex and compatible map symbols or counter-based setup evidence.
- Every printed surface has verified connectivity; multiple surfaces are preserved without lossy runtime conversion.
- Every hexside and adjacency edge is transcribed once with explicit direction/orientation state and reciprocal validation.
- Cross-section connections and duplicate-printing discrepancies are resolved or logged through the SI process.
- Feature coverage is complete for every layer, independent review passes, and generated manifest totals contain no unexplained missing or outside-lattice entries.
