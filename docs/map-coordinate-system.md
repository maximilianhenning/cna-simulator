# CNA map coordinate system (decoded and verified 2026-12-25)

This document records how CNA hex IDs work, the evidence trail, and the map/image
orientation conventions used when transcribing from the cached scans. It exists so
that future sessions do not have to re-derive the grid geometry from scratch.

## Hex ID format

A hex ID is a map-section letter (`A`–`E`) followed by four digits, e.g. `A4827`
(Benghazi), `C4807` (Tobruk), `E3433` (off-map airfield near Ismailia).

- **Digits 1–2 (first pair): the north–south coordinate. It increases NORTHWARD.**
- **Digits 3–4 (second pair): the east–west coordinate. It increases EASTWARD.**
- Numbering is **map-relative**: each map section restarts its own grid, and sections
  connect at their edges. The same four digits can exist on several maps
  (`A2629`, `B2629`, `C2629`, `D2629`, `E2629` all exist).
- Map sections run west to east: **A (Tripoli/Tripolitania) → B → C (Tobruk/Bardia) →
  D → E (Cairo/Ismailia/Suez)**.

Implementation: `src/scenario/map-grid.ts` (`parseHexId`, `formatHexId`,
`HEX_NUMBERING`, `MAP_SECTION_SOURCES`). `MapSection`/`MAP_SECTIONS` are owned by
`src/scenario/weather.ts` and reused.

## Evidence trail

1. **S1 PDF 71, Section 37 air-distance Example 2** (visually verified): the route
   Agedabia→Ismailia is given as "East 33 hexes to B2629 + 33 hexes to C2629 + 33
   hexes to D2629 + 33 hexes to E2629 + ... E3425 + 8 hexes to E3433 + 9 hexes east to
   Ismailia. Total 149 hexes." The identical four digits on five consecutive maps,
   33 hexes apart per leg, prove map-relative numbering with sections connecting at
   edges; the E2629→E3425 leg (first pair +8, second pair −4, described as
   northwest) and E3425→E3433 (second pair +8, east) fix which pair is which.
2. **S1 PDF 73, Summary of Important Locations** (transcribed in
   `src/scenario/locations.ts`): hex IDs cross-checked against geography. On Map C,
   first pairs decrease monotonically with latitude (Tobruk 48 at 32.08°N, Bardia 43
   at 31.76°N, Sidi Barrani 41 at 31.61°N, Sollum 40 at 31.52°N) and second pairs
   increase monotonically with longitude (Tobruk 07 at 23.98°E, Bardia/Sollum 21 at
   ~25.2°E, Sidi Barrani 31 at 25.9°E).
3. **Printed grid labels** (S6.10 Map C, full-resolution OCR with positions): 909
   four-digit tokens form regular rows; the second pair maps cleanly to image-y bands
   (row 01 at y≈23–91, row 02 at y≈147–216, … row 34 at y≈4164, ≈125 px per row at
   200 DPI) and the first pair increases with image-x (≈107 px per column). Map A
   grid patches show the same layout with alternate-column vertical offset
   (flat-top hexes).
4. **Orientation**: in the 90°-clockwise-rotated scan view, north points image-right
   and east points image-down. Confirmed three ways: the Map C compass rose; the
   Mediterranean sea pixels (99.2% on the image-right half of Map C, programmatically
   measured); and the grid-label directions above. Sea hexes carry the highest first
   pairs (e.g. 5005, 5105 off Tobruk), matching "first pair increases northward".

## Map section registry (verified identities)

| Section | S1 PDF page | S6.10 (`CNA_Maps.pdf`) page | Verification |
| --- | --- | --- | --- |
| A | 188 | 1 | "Map A" label, Tripoli/Tripolitania (both printings) |
| B | 189 | 2 | "Map B" label, Derna Holding Box (S6.10); S1 page 189 recorded as Map B in docs/sources.md |
| C | 190 | 3 | Tobruk/Bardia grid labels (S6.10) |
| D | 191 | 4 | "Map D" label (S6.10) |
| E | 192 | 5 | "Map E" label, Ismailia (both printings) |

## Transcription conventions for future sessions

- Rotate cached map page images **90° clockwise** before reading; in that view north
  is right and east is down. To read a conventional north-up map, rotate a further
  90° counterclockwise.
- Hex numbers are printed in the hexes; margin tables (Summary of Important
  Locations, weather track, holding-box charts, off-map movement charts) also contain
  four-digit hex IDs — do not mistake margin table tokens for grid labels when
  sampling OCR positions.
- OCR of small grid labels is unreliable (Map A yielded ~27 tokens, Map C 909);
  always verify transcribed values against the page image visually.
- The `analyze_image` tool normalizes image orientation; never use it for
  rotation/mirroring judgments. Use pixel measurements and OCR position data.

## Known scope notes

- The Summary of Important Locations (S1 PDF 73) is **not** an exhaustive gazetteer:
  el Alamein (E2805, S1 PDF 85, Scenario Group IV) does not appear in it, and many
  airfields/deployment hexes from Cases 60.31/60.5 are also absent. Do not treat the
  table as complete map content.
- Full per-hex transcription of all five maps remains outstanding (Phase 1
  bulk work). As of 2026-12-27 the deterministic working manifest contains 7,821
  provisional hex IDs and 2,804 base-terrain records (343 visual, 2,461 classifier
  candidates), plus a second-pass layered Map C feature pilot. Current coverage, open
  evidence issues, and completion gates are in [progress.md](progress.md).

## Grid-label extraction tool (added 2026-12-25)

`scripts/extract-map-grid.mjs` semi-automates grid skeleton extraction from the
cached map scans. It OCRs a map image (Tesseract sparse-text TSV), robustly fits the
decoded lattice, and writes annotated per-cell JSON to `.cache/cna-sources/grid/<section>.json`
(untracked working data):

```sh
node scripts/extract-map-grid.mjs --section C \
  --image .cache/cna-sources/ocr/components/maps/images/page-0003.png \
  --rotate 90 [--scale 2] --out .cache/cna-sources/grid/C.json
```

Method and safeguards:

- **x lattice**: robust median-based fit of image-x against the first pair
  (≈108 px/column at 200 DPI, ≈216 px at 2× scale).
- **y lattice**: flat-top hexes offset alternate columns vertically by half a row, so
  the fit uses per-parity intercepts; the row slope is grid-searched around
  1.05–1.25 × the x slope (flat-top geometry predicts ≈1.155; measured ≈1.16 on
  Maps C/E), scored by tight (25 px) inlier count then median residual.
- **Margin-table rejection**: map margins are printed on the same lattice, so
  position alone cannot separate margin references from grid labels. The tool
  annotates every cell with `labelVerifiedByOcr` (printed value == lattice position
  and grid-label text height ≤ 20 px × scale) and `needsVisualCheck`; mismatches,
  large-text tokens, duplicates, and off-lattice tokens are listed separately.
- **City hexes** (Tobruk, Bardia, Sollum, Sidi Barrani, …) carry name labels/holding
  boxes instead of numbers, so they are absent from OCR extraction; their positions
  are still predictable from the fitted lattice for visual verification.

Results on 2026-12-25 (S6.10 scans, 90° clockwise rotation):

| Map | Scale | Cells detected | OCR-verified | Fit median residual | Notes |
| --- | --- | --- | --- | --- | --- |
| A | 1× | 21 | 0 | 1.9 px | scan yields almost no readable grid labels; visual transcription required |
| B | 1× | 24 | 20 | 1.8 px | sparse but clean |
| C | 1× | 909 | 883 | 2.5 px | columns 2–58, rows 1–34 |
| D | 2× | 735 | 697 | 2.54 px | 2× upscale required for readable labels; 2026-12-29 re-fit (issue #28), lattice cols 1–42 × rows 1–34 = 1,428 printed hexes |
| E | 1× | 560 | 540 | 2.1 px | columns 1–42, rows 1–34 |

All four readable maps show **rows 1–34** (east–west extent ≈34 hexes), independently
confirming the S1 PDF 71 air-distance example's 33-hex legs between same-numbered
hexes on adjacent maps. Extracted JSON includes predicted pixel positions for every
cell, enabling targeted image crops for the remaining visual terrain transcription.

## Terrain Key (transcribed 2026-12-25, `src/scenario/terrain-key.ts`)

The map's printed **TERRAIN KEY** is on Map A (S6.10 PDF 1 at approximately
x 5300–7063, y 1500–3400 in the 90°-clockwise view; duplicate printing on S1 PDF 188
confirmed present with the same entries). All 32 entries are transcribed in
`src/scenario/terrain-key.ts` with symbol descriptions and links to TEC terrain IDs.
Headline mappings:

- **Clear** = plain cream hex (covers most of the map); **Desert** = golden yellow
  with darker orange patches (soft sand, TEC breakdown 24) — the two are easily
  confused and must not be merged.
- **Rock/Gravel** = cream with pebble-circle stipple (TEC "Gravel"); **Rough** =
  brown/olive with cream patches; **Mountain** = brown/olive with gray-tan silhouette.
- **Sea** = solid light blue; **Coast** = wavy split blue/cream (water side is
  image-right = north); **Port** = blue with circled anchor; **Major City** = cream
  with blue-gray blocks; **Village/Bir** = single blue dot; **Oasis** = blue palms
  over a water patch.
- Lines: Road = double solid black; Unfinished Road = double dashed black; Track =
  single thick dashed black; Railroad = blue with cross-ties.
- Edges: Ridge = brown/gold band; Escarpment = dark stippled band; Slope = brown
  dotted band; Wadi = green wavy band; Major/Minor River = wide/narrow blue wavy.
- Facilities: Airfield = blue triangle; Flying Boat Basin = anchor + triangle;
  Flying Boat Alighting Area = anchor + crossed strokes; Training Area = three
  infantry figures; Off Map Airbases = two joined rectangles.

The margin next to the key also carries a full printed copy of the Terrain Effects
Chart (Case 8.37) with CP costs, breakdown values, combat adjustments, and stacking
limits — a duplicate printing useful for cross-checking `src/scenario/terrain.ts`.

## Color-sampling feasibility (2026-12-25, findings for future sessions)

- Sampling dominant colors at extracted lattice positions works mechanically, but
  the extracted cells are **biased toward labeled land hexes**: sea hexes and city
  hexes (Tobruk C4807, Bardia C4321, …) carry name labels instead of numbers and are
  absent from the extraction, so a naive per-cell color census returns ~99.8% cream
  (Clear) — a sampling bias, not a map property.
- Lattice points are label positions, not guaranteed hex centers; an overlay check
  showed most markers inside the correct hex but a few near edges (e.g. 4107, 4007,
  4609). Color sampling should use small interior patches and treat edge cases as
  ambiguous.
- Clear vs Rock/Gravel vs Salt Marsh share cream base colors and are distinguished
  by **pattern** (plain vs pebble stipple vs branching yellow channels), not color
  alone; Desert vs Clear is a color/pattern distinction (golden + orange patches vs
  plain cream). Reliable per-hex terrain classification therefore needs pattern
  analysis or visual reading, not just color histograms.
- Recommended pipeline for the bulk work: enumerate the full lattice per map from
  the fitted model (including unlabeled sea/city cells), crop each hex interior,
  classify broad color classes programmatically, then visually verify every
  non-Clear hex and all linear features (roads, rail, tracks, wadis, escarpments)
  against the Terrain Key above.

## Visual verification workflow and pilot results (2026-12-25)

Tools (tracked, reproducible):

- `scripts/sample-hex-colors.py` — enumerates the FULL lattice from a grid JSON
  (including unlabeled sea/city cells), samples an interior patch per cell, and
  classifies broad color classes (sea, coast-mixed, desert-golden, rough-brown,
  vegetation, clear-cream, dark-urban, mixed). Python + Pillow/numpy are used
  because the Node stack has no image library and new dependencies are prohibited.
- `scripts/make-hex-contact-sheet.py` — builds labeled contact sheets of
  hex-interior crops per class for visual verification (review aids only, never
  committed).

Map C full-lattice classification (1,938 cells): clear-cream 1,346; sea 183;
desert-golden 175; rough-brown 97; mixed 96; coast-mixed 41. Anchor checks behaved
sensibly (sea hexes 91–99.8% blue; city hexes Tobruk/Bardia/Sollum correctly flag
as mixed).

Visual verification of contact sheets measured classifier precision:

| Class | Sample | Confirmed | Notes |
| --- | --- | --- | --- |
| desert-golden | 12 | 12 | C0201–C0212 all confirmed Desert (Libyan Sand Sea edge) |
| sea | 8 | 6 | C4022/C4027 are actually Coast (boundary contamination) |
| coast-mixed | 8 | 5 | C4324/C4524 actually Sea; C4723 actually Clear |
| rough-brown | 12 | 6–9 | C0808 actually Clear; C0814/C0904 actually Desert; Mountain not distinguishable from crops |
| clear-cream | 8 | 4 | C0228/C0230 actually Salt Marsh; C0233 actually Desert; C0231 uncertain |

Consequence: programmatic classes are a **triage aid, not canonical data**. Only
visually confirmed hexes are committed, in `src/scenario/map-terrain.ts`
(`MAP_TERRAIN_VERIFIED`, 150 pilot hexes on Map C: 86 desert, 37 clear, 9 salt-marsh,
7 rough, 5 coast, 6 sea), each with verification method, date, and source. City
hexes (Tobruk C4807, Bardia C4321, Sollum C4021) remain untranscribed pending
holding-box reading. Classifier corrections observed during verification
(C4022/C4027 sea→coast, C4324/C4524 coast→sea, C4723 coast→clear, C0808
rough→clear, C0814/C0904 rough→desert, C0233 clear→desert, C0228/C0230
clear→salt-marsh) are recorded here so future sessions can improve the
classifier thresholds rather than repeat the mistakes.

### Verification method lesson (2026-12-25)

Tight contact-sheet crops centered on label positions produced several wrong or
conflicting reads (C0232 read as Desert, C0233 read as both Desert and Salt Marsh,
C0231 uncertain). Re-reading the same hexes as **high-zoom contextual crops**
(±160 px around the predicted position, 3× upscale, showing grid lines and the
printed number) resolved all three: C0231 = Clear (channels belong to neighbors),
C0232 = Salt Marsh, C0233 = Salt Marsh. **Workflow rule: confirm every non-Clear
or conflicting hex with a contextual crop that shows the printed number and the
hex boundaries; never record terrain from a tight label-centered crop alone.**
The verified eastward transects on Map C now read: column 02 = Desert rows
01–23, Clear 24–27, Salt Marsh 28–30, Clear 31, Salt Marsh 32–33, Clear 34;
column 03 = Desert rows 01–22, Clear 23–31, Salt Marsh 32–33, Clear 34;
column 04 = Desert 01–21, Clear 22, Rough 23, Clear 24, Salt Marsh 25,
Rough 26–27, Clear 28–29, Rough 30, Clear 31–34. Five column-03 hexes
initially read as ambiguous from contact sheets (C0323, C0324, C0328, C0330,
C0331) were all confirmed Clear by high-zoom contextual crops — neighboring
terrain had bled into the tight crops. Column-04 contextual reads likewise
resolved C0421 as Desert, C0425 as Salt Marsh, and C0427 as Rough, while
C0422, C0424, C0428, C0429, C0431, C0432, and C0433 are Clear; apparent
golden or channel patches in those Clear hexes were edge/neighbor contamination.
Column 05 = Desert 01–20, Clear 21–24, Salt Marsh 25, Clear 26–34. Contextual
reads corrected the initial sheet reads of C0507–C0509 from Rough to Desert,
confirmed C0525 as Salt Marsh by comparison with C0425, and confirmed C0526,
C0532, and C0534 as Clear rather than Salt Marsh/Rough; the apparent textures
in those Clear hexes belong to neighboring hexes or cross only their edges.

## Classifier pilot (2026-12-26, `scripts/hash-hex-tiles.py`)

A k-NN classifier using color-histogram and LBP texture descriptors was piloted
to reduce the visual-verification burden. Key findings across four iterations
(reference set grew 116 → 214 verified hexes):

- **LOO accuracy is not a reliable predictor of real-world precision.** Early
  iterations showed 98% LOO accuracy but only ~76% real-world spot-check
  precision, because the reference set was geographically clustered (Map C
  columns 02–06). As geographic diversity increased, LOO dropped to ~88% but
  real-world precision rose to ~92%.
- **Per-class reliability (color hist, k=3, at 214-hex reference):**

  | Class | LOO precision | Spot-check | Auto-accept? |
  |---|---|---|---|
  | sea | 100% | 95% | Yes, ratio ≥ 3.0 |
  | desert | 96% | 95% | Yes, ratio ≥ 3.0 |
  | clear | 88% | 85% | Yes, ratio ≥ 5.0 only |
  | rough | 73% | — | No, needs more data |
  | coast | 87% | 33% | No — holding-box insets mimic coast |
  | salt-marsh | 70% | 73% | No — clear/salt-marsh boundary too subtle |

- **Holding-box exclusion is essential.** Sea hexes with cream holding-box
  label insets ("Tobruk Holding Box", "Bardia") create false blue/cream splits
  that mimic Coast patterns. `HOLDING_BOX_HEXES` in the script lists known
  affected hexes; these must always be visually transcribed.
- **Contact-sheet crops are unreliable for verification.** Multiple hexes
  (C0818, C0916, C0721) received conflicting readings across pilot versions
  from contact-sheet crops. High-zoom contextual crops (±160px, 3× upscale)
  resolved all conflicts. The existing workflow rule applies with extra force:
  never record terrain from tight crops alone.
- **The classifier is well-calibrated for triage.** At ratio ≥ 2.0 it rarely
  predicts hard classes (1 salt-marsh, 0 coast among 1,037 auto-accepted),
  appropriately deferring to visual verification. It also caught at least one
  error in existing data (C4003, predicted desert, actually rough).

### Classifier-auto-accept policy (added 2026-12-26)

Hexes with `verification: 'classifier-auto-accept'` in `map-terrain.ts` are
**not visually verified**. They are high-confidence classifier predictions
(ratio ≥ 5.0 for clear, ratio ≥ 3.0 for desert/sea) accepted to accelerate
data collection. They carry the classifier's confidence ratio in their notes.
These records should be treated as lower-confidence than visually verified
records and are candidates for future visual confirmation. The standing rule
that canonical game mechanics must be visually verified against source scans
is not affected — this policy applies only to base terrain fill classification.

## Contextual candidate audit — Map C columns 06–15, batch 1 (2026-12-27)

Issue #7 selected the 20 lowest-ratio remaining unverified rough/salt-marsh
predictions, excluding earlier visual reads. Source reads used S6.10 PDF 3 crops
at ±160 px with 3× upscale and the printed TERRAIN KEY on S6.10 PDF 1. The three
Desert results were confirmed with second, wider contextual reads.

| Classifier prediction | Visual result | Hex IDs |
| --- | --- | --- |
| Salt Marsh | Clear | `C1027`, `C0827`, `C1411`, `C1222`, `C0729`, `C0815`, `C1412`, `C1322`, `C0725`, `C1127`, `C0802`, `C0933`, `C1022`, `C1125`, `C0915` |
| Rough | Clear | `C1205`, `C0610` |
| Rough | Desert | `C1108`, `C1521`, `C1105` |

No selected hex was confirmed as Rough or Salt Marsh. Fourteen classifier-auto-
accept Clear records were upgraded to `visual-tile`; six previously unrecorded
hexes were added with the same verification method and source. This is a bounded
candidate audit, not complete-map coverage or independent review. The exact
provisional next queue and post-merge regeneration requirement are recorded in
[progress.md](progress.md).

## Contextual candidate audit — Map C columns 06–15, batch 2 (2026-12-27)

Issue #8 regenerated the classifier from merged commit `45fad3c` before selecting
candidates. Of 36 rough/salt-marsh predictions in the band, 24 were already
visually verified and `C0808` had a documented earlier read, leaving 11 eligible
hexes. All 11 were read; the at-most-20 batch was not expanded.

| Classifier prediction | Visual result | Hex IDs |
| --- | --- | --- |
| Salt Marsh | Clear | `C0932`, `C0631` |
| Rough | Clear | `C0934`, `C1326`, `C0831`, `C0928`, `C0732`, `C1423`, `C1019` |
| Rough | Desert | `C1321` |
| Salt Marsh | Salt Marsh | `C1313` |

Source reads used S6.10 PDF 3 crops at ±160 px with 3× upscale and the printed
TERRAIN KEY on S6.10 PDF 1. `C1313`, `C1321`, `C1019`, and `C0631` were confirmed
with second, wider contextual reads. Eight classifier-auto-accept Clear records
were upgraded to `visual-tile`; three previously unrecorded hexes were added.
A post-batch rerank identified `C1314` for the single-hex follow-up recorded
below. This remains a bounded audit, not complete-map coverage or independent
review.

## C1314 single-hex verification (2026-12-27)

Issue #82 regenerated the classifier from merged commit `f7d2e9d` and confirmed
that `C1314` remained eligible: Salt Marsh prediction, ratio 1.095, unrecorded,
unverified, and not holding-box-excluded. Two S6.10 PDF 3 contextual crops at 3×
upscale (±160 px, then wider) and the PDF 1 TERRAIN KEY confirmed **Clear**.
The Salt Marsh channels are inside neighboring `C1313`; `C1314` has a plain cream
interior. Only `C1314` was added as `visual-tile` with its PDF 3 source. No other
hex, classifier threshold, or auto-accept record changed.

## Contextual candidate audit — Map C columns 16–25, batch 1 (2026-12-27)

Issue #9 regenerated the classifier from merged commit `f0a0e7e`. Of 19
rough/salt-marsh predictions in the band, 7 were already visually verified,
leaving 12 eligible hexes. All 12 were read under the at-most-20 cap.

| Classifier prediction | Visual result | Hex IDs |
| --- | --- | --- |
| Salt Marsh | Clear | `C2216`, `C1904`, `C2420`, `C2522`, `C1818`, `C2015` |
| Rough | Clear | `C1623`, `C2510`, `C2329`, `C2211` |
| Rough | Desert | `C1622` |
| Salt Marsh | Rough | `C2213` |

Source reads used S6.10 PDF 3 crops at ±160 px with 3× upscale and the printed
TERRAIN KEY on S6.10 PDF 1. `C2213`, `C1622`, `C1623`, `C2015`, and `C1904` were
confirmed with second, wider contextual reads. Eight classifier-auto-accept Clear
records were upgraded to `visual-tile`; four previously unrecorded hexes were
added. A post-batch rerank leaves `C2107` as the next bounded follow-up for issue
#10; regenerate the post-merge output before reading it. This remains a bounded
audit, not complete-map coverage or independent review.

## Contextual candidate audit — Map C columns 26–35, batch 1 (2026-12-28)

Issue #11 selected the 20 lowest-ratio remaining unverified rough/salt-marsh
predictions in columns 26–35 (excluding already visually verified hexes and
the earlier columns 06–25 batches), under the at-most-20 cap. Each candidate
was read from S6.10 PDF 3 contextual crops at ±160 px and 3× upscale against the
printed TERRAIN KEY on S6.10 PDF 1.

| Classifier prediction | Visual result | Hex IDs |
| --- | --- | --- |
| Salt Marsh | Clear | `C2824`, `C3512`, `C2809` |
| Rough | Clear | `C3524`, `C3516`, `C3517`, `C3034`, `C3505`, `C3318`, `C3404`, `C3421`, `C2616`, `C3102` |
| Rough | Rough | `C3216`, `C2606`, `C3406`, `C3507`, `C3107`, `C3205`, `C3306` |

No salt-marsh hex was confirmed in this batch. Ten classifier-auto-accept Clear
records were upgraded in place and ten previously unrecorded hexes were added,
all with `verification: 'visual-tile'`, `verifiedAt: '2026-12-28'`, and the
S6.10 PDF 3 source; no new auto-accept records or threshold changes were made.
`C2606` and `C3107` were resolved as Rough, not mountain: their dark olive
interiors match the verified dark rough hex profile (`C0809`, `C1821`) with
low symbol-texture spread, unlike the mountain key symbol. A post-batch rerank
leaves the next bounded batch (batch 2/2) as `C3005`, `C2604`, `C3412`,
`C2733`, `C3527`, `C3312`, `C2732`; regenerate the post-merge classifier output
before reading them. This remains a bounded audit, not complete-map coverage or
independent review.

## Contextual candidate audit — Map C columns 26–35, batch 2 (2026-12-28)

Issue #12 selected the 17 lowest-ratio remaining unverified rough/salt-marsh
predictions in columns 26–35 (excluding already visually verified hexes and the
earlier columns 06–35 batch-1 selections), under the at-most-20 cap. Each
candidate was read from S6.10 PDF 3 contextual crops at ±160 px and 3× upscale
against the printed TERRAIN KEY on S6.10 PDF 1; `C3527` and `C2905` were
additionally resolved with wider 720 px contextual crops.

| Classifier prediction | Visual result | Hex IDs |
| --- | --- | --- |
| Rough | Salt Marsh | `C2732` |
| Rough | Rough | `C2724`, `C3105` |
| Rough | Clear | `C2715`, `C2722`, `C2908`, `C2928`, `C2821` |
| Rough | Desert | `C3024`, `C2822`, `C2922`, `C3527`, `C2905`, `C3005` |
| Salt Marsh | Clear | `C2617`, `C3212`, `C2733` |

One salt-marsh hex was confirmed (`C2732`). Five classifier-auto-accept Clear
records were upgraded in place (`C2617`, `C2715`, `C2821`, `C3212`, `C2928`) and
twelve previously unrecorded hexes were added, all with
`verification: 'visual-tile'`, `verifiedAt: '2026-12-28'`, and the S6.10 PDF 3
source; no new auto-accept records or threshold changes were made. `C3527` was
resolved as Desert, not Coast: the blue-gray wedge at its upper-left edge is
sea spilling in from `C3526`, but the land fill is golden rather than the cream
land of the Coast key symbol (same resolution as the `E3125` precedent). `C2905`
is Desert with a light-green wadi band crossing only its top edge as an overlay
(`E3125` precedent). `C3024` is Desert carrying an "El Ham…" label; `C2722` is
Clear (the rail belongs to `C2721`); `C2733` is Clear (the channels belong to
`C2732`); `C3105` is Rough (the green delta band belongs to `C3104`). A
post-batch rerank leaves no remaining rough/salt-marsh candidates in columns
26–35, completing batch 2/2 for this column range. This remains a bounded audit,
not complete-map coverage or independent review.

## Contextual candidate audit — Map C columns 36–43, batch 2 (2026-12-29)

Issue #14 selected the 20 lowest-ratio remaining unverified rough/salt-marsh
predictions in columns 36–43 (excluding already visually verified hexes and all
earlier batches, including the issue #13 columns 36–43 batch 1 selections), under
the at-most-20 cap. Each candidate was read from S6.10 PDF 3 contextual crops at
±160 px and 3× upscale against the printed TERRAIN KEY on S6.10 PDF 1, with
per-hex pixel statistics confirming each fill against the key colors (desert
solid gold, rough olive mottle, clear cream, salt-marsh cream with yellow
dendritic channels, wadi green overlay).

| Classifier prediction | Visual result | Hex IDs |
| --- | --- | --- |
| Rough | Rough | `C3908`, `C3702`, `C3729`, `C3627`, `C3907`, `C3731` |
| Salt Marsh | Rough | `C4320` |
| Rough | Clear | `C4111`, `C3607`, `C3934`, `C3808`, `C4008`, `C3812`, `C4311`, `C4207`, `C4112`, `C3824`, `C4108`, `C4211` |
| Salt Marsh | Clear | `C3805` |

No salt-marsh hex was confirmed in this batch. Three classifier-auto-accept
Clear records were upgraded in place (`C3805`, `C3934`, `C3812`) and seventeen
previously unrecorded hexes were added, all with
`verification: 'visual-tile'`, `verifiedAt: '2026-12-29'`, and the S6.10 PDF 3
source; no new auto-accept records or threshold changes were made. 14 of the 20
classifier predictions were corrected. `C4320` was resolved as Rough, not Salt
Marsh: its band fill (median RGB ≈ (189,162,81)) matches the verified-rough
olive family (`C4107`, `C3908`) with dark specks and cream above/below, not the
salt-marsh key symbol (cream with yellow dendritic channels). Five Clear hexes
(`C3808`, `C3607`, `C4008`, `C4207`, `C4108`) carry a green wadi overlay on a
cream base; the overlay does not change the base terrain (same resolution as
the `E3125` precedent). A post-batch rerank leaves the next bounded batch of 12
remaining candidates in columns 36–43 as `C3623`, `C4004`, `C3903`, `C4305`,
`C4006`, `C3707`, `C3610`, `C3728`, `C4106`, `C3802`, `C3713`, `C3801`
(recorded in the PR body; regenerate the post-merge classifier output before
reading them). This remains a bounded audit, not complete-map coverage or
independent review.

## Contextual candidate audit — Map B rough/salt-marsh batch 1 (2026-12-28)

Issue #23 selected the 20 lowest-ratio remaining unverified rough/salt-marsh
predictions on Map B after the Map E reference work, excluding all previously
visually verified hexes and earlier batches, under the at-most-20 cap. Each
candidate was read from S6.10 PDF 2 contextual crops at ±160 px and 3× upscale
(working frame: Map B page rendered at 150 DPI, rotated 90° CW; lattice
`x = 80.89*col + 124.2`, `y = 94.24*row − 11.3` even col / `−58.7` odd col)
against the printed TERRAIN KEY on S6.10 PDF 1 (duplicate S1 PDF 189); `B6032`
and `B4303` were additionally resolved with wider ±340 px / color-block reads.

| Classifier prediction | Visual result | Hex IDs |
| --- | --- | --- |
| Rough | Clear | `B1313`, `B1509`, `B1520`, `B1528`, `B2329`, `B2608`, `B2612`, `B2819`, `B2922`, `B3017`, `B3018`, `B3125`, `B3227`, `B3615` |
| Salt Marsh | Clear | `B2423`, `B3031`, `B3219` |
| Rough | Rough | `B4221`, `B4303` |
| Rough | Sea | `B6032` |

All 20 hexes were previously unrecorded, so all 20 were added with
`verification: 'visual-tile'`, `verifiedAt: '2026-12-28'`, and the S6.10 PDF 2
source in `src/scenario/map-terrain/section-b.ts`; no classifier-auto-accept
records were added or upgraded and no thresholds changed. Edge contamination
was the dominant false-positive mode: green wadi bands, tracks, and yellow
salt-marsh channels belong to neighboring hexes (`B3126`, `B3318`/`B3418`,
`B2720`/`B2820`) or are overlays on plain cream. `B4221` shares its brown/olive
Rough fill with neighbors 4121/4122/4222/4123; `B6032` sits in solid light-blue
sea west of the col-58 coast under the Map B title/compass area. 18 of 20
classifier predictions were corrected. This remains a bounded audit, not
complete-map coverage or independent review; 270 unrecorded rough/salt-marsh
candidates remain on Map B, with the next bounded 20-candidate queue recorded in
[progress.md](progress.md).

## Contextual candidate audit — Map B rough/salt-marsh batch 2 (2026-12-29)

Issue #24 selected the 20 lowest-ratio remaining unverified rough/salt-marsh
predictions on Map B after batch 1 merged, excluding all previously visually
verified hexes and batch 1, under the at-most-20 cap. Each candidate was read
from S6.10 PDF 2 contextual crops at ±160 px and 3× upscale (working frame: Map
B page rendered at 150 DPI, rotated 90° CW; lattice
`x = 80.89*col + 124.2`, `y = 94.24*row − 11.3` even col / `−58.7` odd col)
against the printed TERRAIN KEY on S6.10 PDF 1 (duplicate S1 PDF 189).

| Classifier prediction | Visual result | Hex IDs |
| --- | --- | --- |
| Rough | Clear | `B3632`, `B3115`, `B3102`, `B3512`, `B1529`, `B1409`, `B1331`, `B1608`, `B1310`, `B1607`, `B2109` |
| Rough | Rough | `B1715`, `B4502`, `B4602`, `B4601`, `B4402`, `B4401`, `B3922` |
| Salt Marsh | Salt Marsh | `B2003`, `B1903` |

All 20 hexes were previously unrecorded, so all 20 were added with
`verification: 'visual-tile'`, `verifiedAt: '2026-12-29'`, and the S6.10 PDF 2
source in `src/scenario/map-terrain/section-b.ts`; no classifier-auto-accept
records were added or upgraded and no thresholds changed. Edge contamination and
line overlays remained the dominant false-positive mode: plain-cream hexes
carrying wadi/track/label lines (`B3632`, `B3512`, `B1409`, `B1608`, `B1310`,
`B1607`, `B2109`) or bordered by olive/salt-marsh neighbors (`B3115` next to
`B3214`/`B3215`, `B3102` next to `B3202`/`B3103`) were corrected to Clear,
while the seven dull brown/olive hexes match the TERRAIN KEY Rough swatch
(`B4502`/`B4602`/`B4601`/`B4402`/`B4401` solid olive sharing the fill with
batch-1 `B4303`; `B1715`/`B3922` olive with cream patches) and `B2003`/`B1903`
show the branching yellow Salt Marsh channels. 11 of 20 classifier predictions
were corrected (all rough → clear). This remains a bounded audit, not
complete-map coverage or independent review; 250 unrecorded rough/salt-marsh
candidates remain on Map B, with the next bounded 20-candidate queue recorded in
[progress.md](progress.md).

## Contextual candidate audit — Map D desert/salt-marsh batch (issue #28, 2026-12-29)

Issue #28 selected up to 20 lowest-ratio remaining unverified **desert and
salt-marsh** predictions on Map D after the #26/#27 rough/coast batches,
excluding all previously visually verified hexes and earlier batches, under the
at-most-20 cap. Each candidate was read from S6.10 PDF 4 contextual crops at
±160 px and 3× upscale (working frame: Map D page rendered at 150 DPI, rotated
90° CW, 2× upscale; 2026-12-29 re-fit lattice
`x = 162.0997*col + 236.17`, `y = 188.0356*row − 58.21` even col / `−152.75` odd
col, cols 1–42 × rows 1–34 = 1,428 printed hexes) against the printed TERRAIN
KEY on S6.10 PDF 1 (duplicate S1 PDF 191).

| Classifier prediction | Visual result | Hex IDs |
| --- | --- | --- |
| Salt Marsh | Clear | `D1904`, `D2010`, `D2733`, `D1913`, `D2004`, `D2013` |
| Salt Marsh | Rough | `D3705`, `D2317`, `D2117` |
| Salt Marsh | Salt Marsh | `D0820` |
| Desert | Clear | `D0229`, `D0230`, `D0909`, `D2922`, `D0804`, `D0228`, `D0526`, `D0802` |
| Desert | Salt Marsh | `D0430` |
| Desert | Desert (in-place upgrade) | `D0220` |

19 hexes were previously unrecorded and were added with
`verification: 'visual-tile'`, `verifiedAt: '2026-12-29'`, and the S6.10 PDF 4
source in `src/scenario/map-terrain/section-d.ts`; `D0220` was upgraded in place
from classifier-auto-accept to visual-tile. No thresholds changed and no new
auto-accepts were added. Class tallies: 14 clear, 2 salt-marsh (`D0820`,
`D0430`), 1 desert (`D0220`), 3 rough (`D3705`, `D2317`, `D2117` — recorded
truthfully although outside the desert/salt-marsh class scope of this task).
18 of 20 classifier predictions were corrected; several salt-marsh predictions
carried degenerate negative ratios (e.g. `D3705` at −4.1e7) caused by pale
reference pixels, and the visual reads resolved them. Pixel calibration anchors
from previously verified hexes: rough = olive mottle ~21–59% of hex pixels;
salt-marsh = cream with branching yellow channels ~20–53% yellow plus desert-gold
specks with olive ≤10%; clear = plain cream ≥80% with only border/label ink.
Edge contamination remained the dominant false-positive mode: isolated
olive/yellow/green marks in otherwise cream hexes belong to neighboring
verified rough/salt-marsh hexes or are hexside symbols, not terrain. This remains
a bounded audit, not complete-map coverage or independent review; the next
bounded queue (desert `D0333`, `D0119`, `D1921`, `D0610`, `D0422`, `D1818`,
`D2109`, `D1607`, `D1205`; salt-marsh `D2324`, `D2320`; plus the desert 2.0–3.0
ratio band, 189 candidates below ratio 3.0) is recorded in the PR body and
[progress.md](progress.md).

## Contextual candidate audit — Map C columns 47–49 Tobruk coast, issue #16 (2026-12-29)

Issue #16 selected the 20 lowest-ratio / most ambiguous remaining unverified
**coast/sea and adjacent non-sea** candidates in Map C columns 47–49, excluding
all previously visually verified hexes, all earlier batches, and the issue-#15
columns 44–46 batch, under the at-most-20 cap. Each candidate was read from
S6.10 PDF 3 contextual crops at ±160 px and 3× upscale (working frame: Map C page
rendered at 150 DPI, rotated 90° CW; lattice `x = 81.0*col + 75`,
`y = 94.0*row + 12` even col / `+ 59` odd col, from
`.cache/cna-sources/grid/C.json`) against the printed TERRAIN KEY on S6.10 PDF 1
(duplicate S1 PDF 190). Holding-box and chart/weather inset hexes were
transcribed explicitly from the contextual crops rather than auto-accepted.

| Classifier prediction | Visual result | Hex IDs |
| --- | --- | --- |
| Coast | Sea | `C4722`, `C4725`, `C4726`, `C4727` (`C4725`/`C4726`/`C4727` carry the Tobruk Holding Box cream inset over sea — overlay, base is sea) |
| Sea | Sea (confirmed) | `C4728`, `C4729` (Holding Box insets), `C4731` (MAP C / WEATHER box inset), `C4732`, `C4828` (chart-table `[37.42]` inset), `C4829`, `C4920`, `C4921` (ratio −0.196), `C4929` |
| Coast | Clear | `C4904`, `C4905` (gray escarpment band is an overlay on clear land) |
| Rough | Rough (confirmed) | `C4703`, `C4707`, `C4709`, `C4712`, `C4713` (ratio −0.182) |

All 20 hexes were previously unrecorded and were added with
`verification: 'visual-tile'`, `verifiedAt: '2026-12-29'`, and the S6.10 PDF 3
source in `src/scenario/map-terrain/section-c.ts`; no thresholds changed and no
new auto-accepts were added. 6 of the 20 classifier predictions were corrected
(4 coast → sea: `C4722`, `C4725`, `C4726`, `C4727`; 2 coast → clear: `C4904`,
`C4905`). Visual evidence notes: sea hexes are solid deep blue with no
holding-box fill dominating the hex center (cream insets occupy only a corner
sliver); rough hexes show the dense dark stipple mottle matching the Rough key
symbol (dark-dot fraction 0.10–0.17 vs clear 0.06–0.09); clear hexes are plain
cream ≥80% with only the gray escarpment band crossing. Edge contamination from
neighboring Holding Box / chart insets was resolved with the ±160 px context,
not tight label-centered crops. This remains a bounded audit, not complete-map
coverage or independent review; the next bounded queue of 59 remaining
candidates in columns 47–49 is recorded in the PR body and
[progress.md](progress.md).

## Contextual candidate audit — Map C columns 50–52 Tobruk coast, issue #17 (2026-12-29)

Issue #17 selected the 20 lowest-ratio / most ambiguous remaining unverified
**coast/sea and adjacent non-sea** candidates in Map C columns 50–52, excluding
all previously visually verified hexes, all earlier batches, and the issue-#16
columns 47–49 batch, under the at-most-20 cap. Each candidate was read from
S6.10 PDF 3 contextual crops at ±160 px and 3× upscale (working frame: Map C
page rendered at 150 DPI, rotated 90° CW; lattice `x = 81.0*col + 140.6`,
`y = 94.0*row + 31.0` even col / `94.0*row − 16.0` odd col) against the
printed TERRAIN KEY on S6.10 PDF 1 (duplicate S1 PDF 190), with per-hex
exact-hexagon pixel fractions (strict sea = `b−r > 40 and b > 180`).
Holding-box / chart-table inset hexes were transcribed explicitly from the
contextual crops rather than auto-accepted.

Row-scan evidence for columns 50–52 (x 4138–4458): open sea north of y~890;
land strip y 896–1018 (sea fraction 0.006); sea band y 1018–2031 carrying the
printed chart tables (strict sea confirmed in the table gaps at the same scan
rows, e.g. y 1290–1320 fraction 0.347 and y 2010–2034 fraction 0.491); land
strip y 2034–2743 carrying the big printed Tobruk holding-box table (solid sea
only west of x 3928 in the box rows — max sea x 4124 at y 2742 — and visible
land east of the table x 5060–5135 is plain cream with no coastline); strait
sea band y 2744–2755 full width; land strip y 2760–3095 with a desert gold
block y 2848–2976 x 4170–5160; open sea from y 3096.

| Classifier prediction | Visual result | Hex IDs |
| --- | --- | --- |
| Sea | Sea (confirmed, printed chart-table rows over the y 1018–2031 sea band — overlays) | `C5011` (0.97), `C5012` (0.79), `C5016` (0.93), `C5019` (0.84), `C5112` (1.00, sea 1.00), `C5211` (0.92); open sea `C5233` (0.47; sea fraction 0.937, sea spans y 3095–3179) |
| Clear | Sea (corrected) | `C5217` (0.90) — pale chart-cell blue (b−r ~26) is printed table shading; strict sea at the same scan rows |
| Sea / Clear | Coast (corrected) | `C5122` (sea 0.77; sea band y 2016–2028 crosses the hex top, sea 0.111), `C5029` (clear 0.58; strait y 2743–2778 crosses, sea 0.179), `C5229` (clear 0.55; strait y 2743–2754 crosses, sea 0.150) |
| Clear | Clear (confirmed) | `C5210` (0.82; north land strip, no sea inside the hex), `C5130` (0.68; south land strip), `C5028` (0.81; table text over cream 0.646) |
| Coast / Sea | Clear (corrected) | `C5224` (coast 1.00), `C5226` (coast 1.02), `C5227` (coast 1.02), `C5026` (sea 0.99), `C5027` (coast 1.01), `C5228` (sea 0.98) — all inside the printed Tobruk holding-box table over the y 2034–2743 land strip; visible land east of the table is plain cream, so the insets are overlays over clear land, not coast |

All 20 hexes were previously unrecorded and were added with
`verification: 'visual-tile'`, `verifiedAt: '2026-12-29'`, and the S6.10 PDF 3
source in `src/scenario/map-terrain/section-c.ts`; no thresholds changed and no
new auto-accepts were added. 10 of the 20 classifier predictions were corrected
(1 clear → sea: `C5217`; 3 sea/clear → coast: `C5122`, `C5029`, `C5229`; 6
coast/sea → clear: `C5224`, `C5226`, `C5227`, `C5026`, `C5027`, `C5228`).
Visual evidence notes: the loose `~` class in ASCII crops also matches pale
chart-cell blue (b−r 20–40), so sea was confirmed only with the strict threshold
`b−r > 40 and b > 180`; coast hexes show a full-width sea band crossing the hex
between land strips. Edge contamination from the neighboring table insets
was resolved with the ±160 px context, not tight label-centered crops. This
remains a bounded audit, not complete-map coverage or independent review; the
next bounded queue of 78 remaining candidates in columns 50–52 is recorded in
the PR body and [progress.md](progress.md).

## Contextual candidate audit — Map E clear/desert batch 1, issue #18 (2026-12-29)

Issue #18 selected up to 20 lowest-ratio / most ambiguous remaining unverified
**clear and desert** predictions on Map E (the first Map E batch after the Map C
work), excluding all previously visually verified hexes, all 20
city/facility holding-box hexes (`E1430`, `E1730`, `E1829`, `E1830`, `E1930`,
`E1931`, `E1833`, `E2132`, `E2133`, `E2212`, `E3007`, `E3109`, `E3433`,
`E3512`, `E3613`, `E3614`, `E3714`, `E3815`, `E4019`, `E4033` — these require
explicit visual transcription, not classifier auto-acceptance), and all earlier
batches, under the at-most-20 cap. Each candidate was read from S6.10 PDF 5
contextual crops at ±160 px and 3× upscale (working frame: Map E page rendered
at 150 DPI, rotated 90° CW, 5293×3347 px; 2026-12-29 lattice fit
`x = 81.0132*col + 141.65`, `y = 94.3803*row − 3.37 (even col) / − 50.77 (odd col)`,
cols 1–42 × rows 1–34 = 1,428 printed hexes, median residuals 1.29 px in x and
1.73 px in y; OCR grid 1,113 cells / 1,075 OCR-verified) against the printed
TERRAIN KEY on S6.10 PDF 1 (duplicate S1 PDF 192 for Map E). Candidates came
from `E-classified.json` (1,428 k-NN predictions; 441 auto-accepted at ratio
≥ 2.0 with 100% verified precision on that band; ratio −1.999e8 is a
min-distance-0 division artifact marking the lowest/ambiguous end).

| Classifier prediction (ratio) | Visual result | Hex IDs |
| --- | --- | --- |
| Clear (−2.0e8) | Clear — recorded | `E0228` (cream, blue river band overprint) |
| Clear (−2.0e8, −2.411, −1.259, −1.218) | Delta — skipped | `E2922`, `E2928`, `E3024`, `E3516`, `E2732`, `E2533`, `E0525` (pale yellow-green Nile delta fill, rivers/rail) |
| Clear (−1.312, −1.295, −1.208, −0.76) | Sea / ambiguous coast — skipped | `E4003` (solid blue + margin text), `E4223` (sea ~87%), `E4007`/`E4206` (clear/sea mix at east edge) |
| Desert (−2.0e8, −1.09…−0.833) | Clear — recorded | `E1521`, `E0521`, `E1528`, `E3014` (plain cream / cream-dominant in-hex fill, clear-predicted neighbors) |
| Desert (−2.0e8, −0.882) | Rough / salt-marsh — skipped | `E0313` (brown-olive key fill; all 6 neighbors desert-predicted — ambiguous, unrecorded), `E1212` (branching yellow channels) |
| Desert (−2.0e8) | Delta — skipped | `E3628`, `E3831` |

5 hexes were added with `verification: 'visual-tile'`, `verifiedAt: '2026-12-29'`,
and the S6.10 PDF 5 source in `src/scenario/map-terrain/section-e.ts` — all
**clear**: `E0228`, `E0521`, `E1521`, `E1528`, `E3014`. No desert hex was
confirmed: all 8 selected desert predictions were corrected by the visual reads.
19 of 20 classifier predictions were corrected overall; only `E0228` (clear)
was confirmed. Pixel calibration anchors (clear prototype RGB ≈ 253/239/187,
in-hex clear fractions): `E3014` 0.83, `E1528` 0.70, `E4206` 0.66 + sea
0.23, `E4007` 0.61 + sea 0.17, `E0521` 0.62, `E1521` 0.89. No thresholds
changed and no new auto-accepts were added; no Map E clear prediction was
auto-accepted from cross-map transfer. This remains a bounded audit, not
complete-map coverage or independent review; the next bounded queue (the next
~20 lowest-ratio unverified clear/desert candidates of the 666 remaining —
479 clear, 187 desert) is recorded in the PR body and
[progress.md](progress.md).

## Contextual candidate audit — Map E clear/desert batch 2, issue #19 (2026-12-29)

Issue #19 selected the next 20 lowest-ratio / most ambiguous remaining
unverified **clear and desert** predictions on Map E after batch 1 (issue #18)
merged, excluding all previously visually verified hexes (including all 5
batch-1 records), all 20 city/facility holding-box hexes (`E1430`, `E1730`,
`E1829`, `E1830`, `E1930`, `E1931`, `E1833`, `E2132`, `E2133`, `E2212`, `E3007`,
`E3109`, `E3433`, `E3512`, `E3613`, `E3614`, `E3714`, `E3815`, `E4019`,
`E4033` — explicit visual transcription required, not classifier
auto-acceptance), and all 20 batch-1 candidates including its skips, under
the at-most-20 cap. Each candidate was read from S6.10 PDF 5 contextual
crops at ±160 px and 3× upscale (same working frame as issue #18: Map E page
rendered at 150 DPI, rotated 90° CW, 5293×3347 px; 2026-12-29 lattice fit
`x = 81.0132*col + 141.65`, `y = 94.3803*row − 3.37 (even col) / − 50.77 (odd col)`,
cols 1–42 × rows 1–34 = 1,428 printed hexes) against the printed TERRAIN KEY
on S6.10 PDF 1 (duplicate S1 PDF 192 for Map E). Candidates came from
`E-classified.json` (665 unverified clear/desert candidates remaining after
batch 1: 484 clear, 181 desert).

| Classifier prediction (ratio) | Visual result | Hex IDs |
| --- | --- | --- |
| Clear (−1.09, −0.647) | Clear — recorded | `E0421` (plain cream), `E1328` (plain cream, ~85% in-hex clear-key pixels) |
| Desert (−0.614, −0.596, −0.468, −0.413, +0.465) | Clear — recorded (corrected) | `E1607` (~86% cream), `E1213` (tan rough only in neighbors `E1212`/`E1112`/`E1113`), `E1016` (~66% cream, tan blob + dashed track at left edge), `E1232` (~62% cream, mountain strip belongs to `E1132` side), `E0712` (~56% cream, tan blob from `E0611`/`E0612` side) |
| Clear (−0.633, −0.564, −0.389) | Desert — recorded (corrected) | `E0425` (orange blob, desert-key ~43% vs clear ~33% in-hex), `E3519` (solid orange fill), `E3624` (solid orange, wadi + rail cross) |
| Desert (−0.305, −0.222) | Desert — recorded | `E2003` (orange ~70%), `E2004` (orange ~60%) |
| Clear (−0.597, −0.559, −0.345, +0.476, +0.517, +0.526) | Delta / rough-gravel / mountain / not re-readable — skipped | `E0426` (clear ~47% + delta ~40%, ambiguous), `E3216` (light-green delta + blue wadi), `E0632` (tan + pebble stipple, rough/gravel), `E3526` (delta ~68%), `E0923` (mountain ~45% / sea ~28%, ambiguous), `E4204` (clear ~73% but not visually re-readable this session — skipped per quality bar, next-batch candidate) |
| Clear (−0.594) | Rough/gravel — skipped | `E1017` (tan fill + pebble stipple) |
| Clear (+0.516) | Mountain — skipped | `E2304` (mountain-key ~74%) |

12 hexes were added with `verification: 'visual-tile'`, `verifiedAt:
'2026-12-29'`, and the S6.10 PDF 5 source in
`src/scenario/map-terrain/section-e.ts` — **7 clear**: `E0421`, `E1328`,
`E1607`, `E1213`, `E1016`, `E1232`, `E0712`; **5 desert**: `E0425`, `E3519`,
`E3624`, `E2003`, `E2004`. Pixel calibration anchors (clear prototype RGB ≈
254/239/189, desert prototype ≈ 222/177/28 solid orange, in-hex fractions):
`E1328` clear 0.85, `E1607` clear 0.86, `E1016` clear 0.66, `E1232` clear 0.62,
`E0712` clear 0.56, `E0425` desert 0.43 / clear 0.33, `E2003` desert ~0.70,
`E2004` desert ~0.60. 8 of the 12 recorded predictions were classifier
corrections (5 desert→clear, 3 clear→desert); 4 confirmed the classifier
(`E0421`, `E1328`, `E2003`, `E2004`). No thresholds changed and no new
auto-accepts were added; no Map E clear prediction was auto-accepted from
cross-map transfer. This remains a bounded audit, not complete-map coverage or
independent review; the next bounded queue (`E2933` clear 0.535, `E2033`
desert 0.538, `E2925` clear 0.567, `E3317` clear 0.626, `E4004` clear 0.630,
`E0719` clear 0.646, `E1405` desert 0.667, `E1024` desert 0.682, `E3331` clear
0.686, `E2831` clear 0.691, of the 653 remaining — 477 clear, 176 desert) is
recorded in the PR body and [progress.md](progress.md).

## Contextual candidate audit — Map E rough/salt-marsh/coast batch 1, issue #20 (2026-12-29)

Issue #20 selected up to 20 lowest-ratio / most ambiguous remaining unverified
**rough, salt-marsh, and coast** predictions on Map E after the #18/#19
clear/desert batches, excluding all previously visually verified hexes, all 20
city/facility holding-box hexes (`E1430`, `E1730`, `E1829`, `E1830`, `E1930`,
`E1931`, `E1833`, `E2132`, `E2133`, `E2212`, `E3007`, `E3109`, `E3433`,
`E3512`, `E3613`, `E3614`, `E3714`, `E3815`, `E4019`, `E4033` — these require
explicit visual transcription, not classifier auto-acceptance), and all
#18/#19 candidates including their skips, under the at-most-20 cap. Eight of the
20 selected candidates already carried `classifier-auto-accept` records in
`section-e.ts` (`E3407`, `E3509`, `E0233`, `E0506`, `E0704`, `E2014`, `E4111`,
`E1820`); because `findMapTerrainDataIssues()` rejects duplicate hex IDs, a
visual-tile record cannot supersede a classifier record in the current data
model, so those eight were dropped from the batch rather than duplicated. Each of
the 20 candidates was read from S6.10 PDF 5 contextual crops at ±160 px and 3×
upscale (same working frame as issues #18/#19: Map E page rendered at 150 DPI,
rotated 90° CW, 5293×3347 px; 2026-12-29 lattice fit
`x = 81.0132*col + 141.65`, `y = 94.3803*row − 3.37 (even col) / − 50.77 (odd col)`,
cols 1–42 × rows 1–34 = 1,428 printed hexes) against the printed TERRAIN KEY on
S6.10 PDF 1 (duplicate S1 PDF 192 for Map E). Candidates came from
`E-classified.json` (155 unverified rough/salt-marsh/coast candidates remaining
after the #18/#19 batches: 98 rough, 33 salt-marsh, 24 coast).

| Classifier prediction (ratio) | Visual result | Hex IDs |
| --- | --- | --- |
| Rough (0.658, 0.668) | Rough — recorded | `E3625` (olive-brown khaki fill, blue river channels, no golden desert; matches verified `E2824`), `E3518` (olive-brown mass with blue river channel; matches rough cluster `E0722`/`E0323`/`E2824`) |
| Salt-marsh (−1.478, −0.876, −0.387, +0.339, +0.583) | Rough — recorded (corrected) | `E0716` (brown/olive ~98% in-hex), `E0815` (~95%), `E1022` (~98%), `E0921` (~96%), `E0614` (~95%) — no branching yellow salt-marsh channels in-hex |
| Rough (+0.264) | Salt-marsh — recorded (corrected) | `E2417` (pale tan-cream median RGB ~[224,209,128] with branching yellow channels, Wadi Natrun area; matches verified `E2219`/`E2416`) |
| Rough (−1.5e8 degenerate) | Clear / desert — recorded (corrected) | `E1313` (plain cream ~65% in-hex; rough only at neighboring edge → clear), `E1715` (solid golden-yellow fill, desert-key ~51% in-hex, median RGB ~[229,185,43] → desert) |
| Coast (−1.5e8 degenerate) | Clear — recorded (corrected) | `E2012` (plain cream ~80% in-hex, no blue/cream coastal split) |
| Rough (−1.971) | Sea — recorded (corrected) | `E4220` (solid light blue ~97% in-hex) |
| Rough / salt-marsh / coast (various) | Already classifier-recorded — dropped, not duplicated | `E3407`, `E3509` (rough → sea auto-accepts), `E0233` (salt-marsh → clear), `E0506`, `E0704`, `E1820` (rough → clear), `E2014`, `E4111` (coast → clear) |

12 hexes were added with `verification: 'visual-tile'`, `verifiedAt:
'2026-12-29'`, and the S6.10 PDF 5 source in
`src/scenario/map-terrain/section-e.ts` — **7 rough**: `E3625`, `E3518`,
`E0716`, `E0815`, `E1022`, `E0921`, `E0614` (the last five are salt-marsh→rough
corrections; the first two confirmed the classifier); **1 salt-marsh**:
`E2417` (rough→salt-marsh correction); **1 desert**: `E1715`; **2 clear**:
`E1313`, `E2012`; **1 sea**: `E4220`. Pixel calibration anchors
(rough prototype olive ≈ 172–194/140–190/42–121; salt-marsh ≈ 222–229/206–211/125–128;
desert golden ≈ 221–229/174–185/20–43; clear cream ≈ 252/238/185; sea blue ≈
130–141/182–192/215–226, in-hex fractions): `E0716` rough 0.98, `E0815` rough
0.95, `E1022` rough 0.98, `E0921` rough 0.96, `E0614` rough 0.95, `E2417`
salt-marsh signature, `E1715` desert 0.51, `E1313` clear 0.65, `E2012` clear
0.80, `E4220` sea 0.97, `E3625`/`E3518` rough signature with river channels. 10
of the 12 recorded predictions were classifier corrections (5 salt-marsh→rough,
1 rough→salt-marsh, 1 rough→desert, 2 degenerate-ratio rough/coast→clear, 1
rough→sea); only `E3625` and `E3518` (both rough) confirmed the classifier. No
thresholds changed and no new auto-accepts were added; no Map E rare-class
prediction was auto-accepted from cross-map transfer. This remains a bounded
audit, not complete-map coverage or independent review; the next bounded queue
(the next ~20 lowest-ratio unverified rough/salt-marsh/coast candidates of the
135 remaining — 87 rough, 27 salt-marsh, 21 coast: `E0922` 0.739, `E2203`
0.770, `E0734` 0.816, `E3626` 0.913, `E3710` 0.917, `E0821` 0.957, `E3630`
0.983, `E0907` 1.0, `E1617` 1.0, `E1717` 1.0, `E1813` 1.0, `E1814` 1.0,
`E1816` 1.0, `E1912` 1.0, `E2011` 1.0, `E2032` 1.0, `E2102` 1.0, `E2112` 1.0,
`E2113` 1.0, `E2302` 1.0) is recorded in the PR body and
[progress.md](progress.md).

## Contextual candidate audit — Map E rough/salt-marsh/coast batch 2, issue #21 (2026-12-30)

Issue #21 selected the next bounded batch of up to 20 lowest-ratio / most
ambiguous remaining unverified **rough, salt-marsh, and coast** predictions on
Map E after issue #20 merged, excluding all previously visually verified hexes,
all 20 city/facility holding-box hexes (`E1430`, `E1730`, `E1829`, `E1830`,
`E1930`, `E1931`, `E1833`, `E2132`, `E2133`, `E2212`, `E3007`, `E3109`,
`E3433`, `E3512`, `E3613`, `E3614`, `E3714`, `E3815`, `E4019`, `E4033` — these
require explicit visual transcription, not classifier auto-acceptance), and
all #18/#19/#20 candidates including their skips, under the at-most-20 cap.
Each of the 20 candidates was read from S6.10 PDF 5 contextual crops at ±160 px
and 3× upscale (same working frame as issues #18/#19/#20: Map E page rendered
at 150 DPI, rotated 90° CW, 5293×3347 px; lattice fit
`x = 81.0132*col + 141.65`, `y = 94.3803*row − 3.37 (even col) / − 50.77 (odd col)`,
cols 1–42 × rows 1–34 = 1,428 printed hexes) against the printed TERRAIN KEY on
S6.10 PDF 1 (duplicate S1 PDF 192 for Map E). Candidates came from
`E-classified.json` ranked by ascending classifier ratio.

| Classifier prediction (ratio) | Visual result | Hex IDs |
| --- | --- | --- |
| Coast (0.029, 0.032, 0.035, 0.038, 0.042, 0.044, 0.049, 0.057, 0.072, 0.075, 0.078, 0.079, 0.102, 0.119, 0.129, 0.145, 0.162, 0.287) | Sea — recorded (corrected) | `E3703`, `E3604`, `E3704`, `E3505`, `E3504`, `E3804`, `E3503`, `E3603`, `E3404`, `E3605`, `E3803`, `E3602`, `E3403`, `E3405`, `E3802`, `E3402`, `E3805`, `E3612` — full-hexagon (R=44) blue fraction 0.995–1.0, cream 0.0, all 8 directional wedges ≥ 0.99, identical to verified sea exemplars `E3705`/`E4220`/`E4221`; verified coast exemplars `E4026`/`E4122`/`E4132`/`E4225` always show a land wedge. `E3612` carries the "3612"/"Dekheila" overprint; the coastline lies in neighboring `E3512` to the west, not in-hex |
| Rough (0.355) | Desert — recorded (corrected) | `E3329` — median RGB ~[187,188,107], gradient 10.7, matching verified desert `E3624` (median ~[191,189,105], gradient 10.4) |
| Salt-marsh (0.365) | Rough — recorded (corrected) | `E0817` — median RGB ~[185,160,85], channel-pixel fraction ~0.0087, identical to adjacent verified rough `E0716`; verified salt-marsh exemplars `E0715`/`E0918`/`E2219`/`E2416` all show dendritic yellow channels (channel fraction 0.029–0.316), `E0817` has none |

20 hexes were added with `verification: 'visual-tile'`, `verifiedAt:
'2026-12-29'`, and the S6.10 PDF 5 source in
`src/scenario/map-terrain/section-e.ts` — **18 sea**: `E3703`, `E3604`, `E3704`,
`E3505`, `E3504`, `E3804`, `E3503`, `E3603`, `E3404`, `E3605`, `E3803`, `E3602`,
`E3403`, `E3405`, `E3802`, `E3402`, `E3805`, `E3612`; **1 desert**: `E3329`;
**1 rough**: `E0817`. All 20 recorded predictions were classifier corrections
(18 coast→sea, 1 rough→desert, 1 salt-marsh→rough). **Date stamp:** the batch
ran 2026-12-30 UTC but the `verifiedAt` whitelist in
`test/map-terrain/shared.test.ts` ends at 2026-12-29, so per the issue-#187
convention all 20 records are stamped `verifiedAt: '2026-12-29'`. No
thresholds changed and no new auto-accepts were added; no Map E rare-class
prediction was auto-accepted from cross-map transfer. This remains a bounded
audit, not complete-map coverage or independent review; the next bounded queue
(`E3916` coast 0.395, `E3305` coast 0.403, `E3128` rough 0.451, `E0816`
salt-marsh 0.466, `E3418` rough 0.466, `E3310` coast 0.474, `E3517` rough 0.483,
`E0126` rough 0.52, `E2630` rough 0.521, `E3230` rough 0.546) is recorded in
the PR body and [progress.md](progress.md).

## Classifier reevaluation — Map E expanded reference set, issue #22 (2026-12-30)

With the Map E visual reference set grown to 90 records (issues #18–#21), the
k-NN classifier (`scripts/hash-hex-tiles.py`, E-only references) was
re-evaluated by leave-one-out cross-validation (k=5, all 90 E references) and
by a bounded batch of 20 fresh spot-checks (the 20 lowest-ratio remaining
candidates after excluding all visually verified hexes, all 20 holding-box
hexes, and all #18–#21 selections/skips), each read from S6.10 PDF 5
contextual crops at ±160 px and 3× upscale (same working frame as
issues #18–#21: 150 DPI, rotated 90° CW, 5293×3347 px; lattice fit
`x = 81.0132*col + 141.65`, `y = 94.3803*row − 3.37 (even col) / − 50.77 (odd col)`,
cols 1–42 × rows 1–34 = 1,428 printed hexes) against the TERRAIN KEY on
S6.10 PDF 1 (duplicate S1 PDF 192).

**LOO per-class table (90 E references, k=5):**

| descriptor | overall | clear (22) | coast (6) | delta (2) | desert (13) | hv (1) | rough (14) | salt-marsh (5) | sea (22) | swamp (5) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pHash (Hamming) | 28.9% | prec 34.2 / rec 59.1 | 0 / 0 | 0 / 0 | prec 7.1 / rec 7.7 | 0 / 0 | prec 14.3 / rec 7.1 | prec 16.7 / rec 20.0 | prec 50.0 / rec 45.5 | 0 / 0 |
| LBP (chi2) | 73.3% | prec 90.5 / rec 86.4 | prec 50.0 / rec 33.3 | 0 / 0 | prec 47.1 / rec 61.5 | 0 / 0 | prec 61.5 / rec 57.1 | prec 50.0 / rec 60.0 | prec 91.3 / rec 95.5 | prec 83.3 / rec 100 |
| color-hist (chi2) | 75.6% | prec 87.0 / rec 90.9 | prec 62.5 / rec 83.3 | 0 / 0 | prec 62.5 / rec 38.5 | 0 / 0 | prec 56.2 / rec 64.3 | prec 42.9 / rec 60.0 | prec 95.5 / rec 95.5 | prec 83.3 / rec 100 |

(units: % precision / % recall). pHash is unusable on Map E; LBP and color-hist
are the working descriptors. delta (n=2) and heavy-vegetation (n=1) are never
recovered in LOO — both classes sit in the Nile delta / east edge.

**classify-all on the expanded set:** auto-accept counts at ratio ≥ 1.5 / 2.0 /
3.0 / 5.0 are 931 / 741 / 556 / 405 of 1,338 unverified hexes; verified-band
precision at ratio ≥ 2.0 is 82/82 = 100%.

**Spot-check (20 lowest-ratio fresh hexes): 17/20 = 85% confirmed, 3
corrected** (per-class: clear 6/6, desert 4/4, coast 2/2, sea 1/1, rough 4/6,
swamp 0/1). Corrections: `E3922` swamp→coast (sea ~0.38 in-hex, coast refs
0.41–0.53 vs swamp refs ≤ 0.16), `E3928` rough→desert (solid khaki ~0.73,
median ~[193,188,98] = desert `E3624`), `E3929` rough→desert (khaki+olive).
All 20 recorded with `verification: 'visual-tile'`, `verifiedAt: '2026-12-29'`
(2026-12-30 UTC run; whitelist convention per issue #187), S6.10 PDF 5, in
`src/scenario/map-terrain/section-e.ts`.

**Geographic limitations:** confusion concentrates at the east edge
(cols 38–42) where coast/sea/delta/swamp intermix (swamp belt rows 23–26
cols 39–41 `E3923`–`E3926`/`E4131` vs coast boundary; Nile delta cols 40–41
rows 26–28 `E4027`/`E4028`/`E4130` unrecovered in LOO), and at the west edge
(col 1) where partial-edge hexes mix clear/rough/desert. Only 4 of issue #21's
next-batch queue survive in the new bottom-20 — prior queues are stale and
must be re-ranked after every reference-set expansion. **No thresholds changed;
no new auto-accepts.** Recommendation (documented only, not applied): keep the
auto-accept threshold at ratio ≥ 2.0 (verified-band precision 100%); do not
lower it, because the 15% spot-check error concentrates exactly at the lowest
ratios. Next bounded queue is recorded in the issue #22 PR body and
[progress.md](progress.md).
