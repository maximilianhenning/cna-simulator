# Project progress and resume state

Last updated: 2026-12-27 (base commit `f0a0e7e`). This file is the resume point for any
session — read it first, together with `docs/NEXT-SESSION-PROMPT.md`,
`docs/map-coordinate-system.md`, and `docs/progress.md`. Update it at every commit.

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

2,804 hexes total: **343 visually verified** + **2,461 classifier-auto-accept**
(clearly marked as not visually verified). The earlier 2,000+ goal is exceeded,
but this is base-terrain coverage only, not complete map coverage.

### Authoritative working manifest (2026-12-27)

`npm run map:manifest` deterministically generates `.cache/cna-sources/grid/manifest.json`.
The current working inventory is **7,821 hex IDs**: 7,809 provisional OCR-lattice
cells plus 12 referenced outside-range hexes. It is not a final printed-map total.

| Section | Manifest | Base recorded | Visual | Classifier | Missing | Outside lattice |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| A | 1,520 | 412 | 0 | 412 | 1,108 | 1 |
| B | 1,608 | 537 | 20 | 517 | 1,071 | 10 |
| C | 1,939 | 1,111 | 279 | 832 | 828 | 1 |
| D | 1,326 | 244 | 20 | 224 | 1,082 | 0 |
| E | 1,428 | 500 | 24 | 476 | 928 | 0 |
| **Total** | **7,821** | **2,804** | **343** | **2,461** | **5,017** | **12** |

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
  Coastal city assignments, `C3618`/`C4218` boundary dots, `C3419` track
  ownership, `C4108` base/green band, `C3019` possible railroad, multi-surface
  runtime encoding, and Sea/Coast runtime encoding remain explicit open issues.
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
   second-pass confirmations, including `C4507`.
2. **Record the counter-versus-printed-symbol facility convention and complete
   Map C location checks and surface connectivity.** S1 Cases 36.11/36.2
   establish counter-based facilities; do not infer printed overlays from
   registry membership. Keep presence separate from connectivity and preserve
   multiple printed surfaces.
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
  identity, boundary dots, `C3419` track ownership, `C4108` base/green band,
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


Last updated: 2026-12-27 (issue #9, Map C columns 16–25 candidate batch 1; PR #85).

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
| A | 1,520 | 412 | 0 | 412 | 1,108 | 1 |
| B | 1,608 | 537 | 20 | 517 | 1,071 | 10 |
| C | 1,939 | 1,111 | 279 | 832 | 828 | 1 |
| D | 1,326 | 244 | 20 | 224 | 1,082 | 0 |
| E | 1,428 | 500 | 24 | 476 | 928 | 0 |
| **Total** | **7,821** | **2,804** | **343** | **2,461** | **5,017** | **12** |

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
| Location symbols | 2 records on 2 hexes, both registry-linked; disputed `C3618` and `C4218` dot records were removed |
| Facility symbols | 0 verified records; 53 registry-referenced hexes remain to be checked |
| Surfaces | 7 records on 6 hexes; 1 connection set verified, 6 pending; 1 multi-surface hex |
| Hexsides | 0 verified records; required edge total unknown |
| Adjacency | 0 verified records; required edge total unknown |

The location registry currently references 36 unique hexes. Facility registry references cover 53 unique hexes. These counts measure registry coverage only; they do not assert that every referenced symbol has been found on the map.

## Second visual-pass results

The second pass used the full 20-read budget: eight clean pilot reviews, `C4507`, three coastal cities, two S1 facility-rule pages, one duplicate-map orientation sheet, and five targeted key/endpoint comparisons.

| Hex | Reviewed state after the second pass |
| --- | --- |
| `C0127` | Clear and Oasis confirmed by direct key comparison; track added with endpoints pending |
| `C3019` | Clear, village/bir dot, and track confirmed by a clean second read; possible separate railroad remains unresolved |
| `C3419` | Clear confirmed by direct key comparison; disputed track record removed because interior/edge ownership conflicts across reads |
| `C1715` | Clear confirmed by direct key comparison; track retained; blue dot is on a boundary/corner, not inside |
| `C3618` | Earlier dot record removed because ownership is undetermined; base and dot assignment remain open |
| `C4218` | Clear added; boundary dot record removed; railroad to `C4217` and `C4219` supported; separate track retained with endpoints pending |
| `C4507` | Clear added on the latest clean wide read; an earlier Desert read was not reproduced, so independent review remains necessary |
| `C1014` | Track confirmed by a clean second read; base fill and oasis-patch ownership remain open |
| `C4108` | Direct key comparison supports track only; unfinished-road record removed; base fill and green-band classification remain open |

No new base records were committed for coastal `C4807`, `C4321`, or `C4021`; target boundaries and symbol ownership remain insufficiently certain.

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
2. **Remaining dot ownership:** `C3618` and `C4218` dots are on boundaries or have undetermined ownership; their earlier records were removed.
3. **Surface ownership:** `C3419` track interior/edge ownership conflicts across reads, so its record was removed. `C3019` has a possible separate railroad requiring a key comparison.
4. **Base and green-band classification:** `C4108` base fill and its green band remain unresolved; `C1014` base fill and oasis-patch ownership also remain open.
5. **Independent review:** `C4507` and all second-pass confirmations still require independent review before being treated as final.
6. **Multiple surfaces:** `C4218` retains railroad and track records. Runtime `CNAHexState` currently permits only one `surface`; an adapter must not silently discard one.
7. **Sea/coast encoding:** `MAP_TERRAIN_VERIFIED` contains map-key Sea/Coast classes, while runtime `CNAHexState.baseTerrain` currently accepts TEC rows only. No underlying land terrain may be invented for these hexes.
8. **Classifier audit:** the 2,461 classifier-auto-accept records still need stratified independent review by map, class, ratio band, and region before canonical completion.
9. **Inventory boundaries:** the 12 outside-range references prove that OCR rectangles are incomplete. Boundary and holding-box review must precede any final hex total.

## Next actions

1. Use clean S1 rotation-90 duplicate crops for coastal `C4807`/`C4321`/`C4021`, then resolve `C3618`, `C3419`, `C4108`, `C3019`, and `C1014` with direct key comparisons.
2. Record the counter-versus-printed-symbol facility convention explicitly; do not populate facility overlays from registry membership alone.
3. Complete Map C registry-linked location checks and surface connectivity as canonical neighbor lists.
4. Transcribe Map C hexsides and adjacency as canonical undirected edges with explicit directed-side state; derive runtime directions only after geometry validation.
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

## Issue #94 — Map A base terrain visual verification batch 1 (columns 01–10), 2026-12-27

Track `map-section-a`. Visually verified 20 Map A hexes in columns 01–10 against the
TERRAIN KEY printed on the same page. Source for every record: **S6.10 PDF 1** (Map A;
duplicate printing S1 PDF 188), 200 DPI render of the ORIGINAL page image (orientation:
image x = column, image y = row). Each hex was read from a high-zoom contextual crop
(±160 px around the lattice cell center, 3x upscale, JPEG q90). Lattice from
`.cache/cna-sources/grid/A.json` (x = 107.9634·col + 159.3123; y = 125.7774·row +
21.0111 even col / −41.4342 odd col), extracted from the `-contrast-stretch 2%x2%`
enhanced render used for grid/OCR only; classification and visual reads used the
original image. Holding-box insets (x≈5600–7063) lie far outside columns 01–10
(x≈267–1239), so cream label areas could not contaminate these reads.

Records: 20 entries at the top of `MAP_TERRAIN_A` in
`src/scenario/map-terrain/section-a.ts` with `verification: 'visual-tile'`,
`verifiedAt: '2026-12-27'`, and a local `MAP_A_SOURCE` (`S6.10`, pdfPage 1, reference
noting the TERRAIN KEY cross-read). 15 of the 20 replace prior `classifierAccepted`
records in place (the 5 new hexes are A0130, A0715, A0812, A0912, A1017), so section A
has no duplicate hex IDs (417 records: 20 visual, 397 classifier).

| Hex | Visual base | Classifier predicted (ratio) | Verdict |
| --- | --- | --- | --- |
| A0120 | clear | clear (1.436) | agree; upgraded from classifier clear (3.2) |
| A0130 | desert | salt-marsh (1.001) | corrected; new record |
| A0220 | clear | desert | corrected; upgraded from classifier clear (5.0) |
| A0320 | clear | desert | corrected; upgraded from classifier clear (5.7) |
| A0415 | clear | desert | corrected; upgraded from classifier clear (6.8) |
| A0425 | clear | salt-marsh | corrected; upgraded from classifier clear (6.4) |
| A0520 | clear | desert | corrected; upgraded from classifier clear (5.6) |
| A0615 | clear | desert (0.369) | corrected; upgraded from classifier clear (8.0) |
| A0617 | clear | sea (0.992) | corrected; upgraded from classifier clear (3.5); see needs-human flag below |
| A0626 | desert | clear | corrected; prior classifier record desert (6.6) agreed with visual |
| A0715 | clear | salt-marsh | corrected; new record |
| A0716 | clear | clear | agree; upgraded from classifier clear (8.6) |
| A0727 | desert | clear (8.271) | corrected; upgraded from classifier desert (8.8) |
| A0812 | salt-marsh | salt-marsh (1.313) | agree; new record |
| A0828 | desert | clear (23.878) | corrected; upgraded from classifier desert (8.0) |
| A0912 | salt-marsh | salt-marsh (1.358) | agree; new record |
| A0929 | desert | clear (26.826) | corrected; upgraded from classifier desert (18.7) |
| A1017 | clear | salt-marsh | corrected; new record |
| A1019 | clear | desert (−1.16) | corrected; upgraded from classifier clear (7.2) |
| A1030 | desert | clear (17.721) | corrected; upgraded from classifier desert (22.4) |

Classifier cross-check (`.cache/cna-sources/grid/A-classified.json`): **4 agreements**
(A0120, A0716, A0812, A0912), **16 disagreements** — in columns 01–10 the classifier
over-predicts desert/salt-marsh; the visual read is authoritative for these 20 hexes.
Neighboring-hex patterns at crop edges (A0526 desert, A0619/A0620 rough, A0714 rough,
A0814 salt-marsh, A0916/A0918 veins, A0919/A1119/A1120 rough, dashed border overlay at
A0320) were excluded from each hex's own read.

**Needs-human flag:** A0617 shows one tiny orange dot upper-left of the hex label — a
possible rock/gravel speck. Recorded as clear; not decided here (SI/needs-human process).

Checks: `npm run typecheck` and `npm run build` pass. `npm test`: 323/326 pass; the 3
failures are exactly the count literals in map-track-owned `test/map-terrain.test.ts`
(total 2804→2809, visual 343→363, classifier 2461→2441, desert 446→447, clear 1805→1807,
salt-marsh 33→35) and need a map-track update — handoff, not fixed here. Section A now:
417 base records (20 visual, 397 classifier), 1,103 still missing of 1,520 manifest hexes.
See `docs/map-completion-plan.md` for the batch plan.
