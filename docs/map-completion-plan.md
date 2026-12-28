# Map completion plan (base terrain)

Status: 2026-12-28, after issue #94 (Map A columns 01–10 visual batch 1).
Working inventory **7,821 hex IDs** (7,809 provisional OCR-lattice cells + 12
referenced outside-range hexes) — provisional denominators, not final printed-map
totals. Base-terrain coverage: **2,824 recorded** (363 visual + 2,461
classifier-auto-accept), **4,997 missing**.

| Section | Manifest | Base recorded | Visual | Classifier | Missing | Outside lattice |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| A | 1,520 | 432 | 20 | 412 | 1,088 | 1 |
| B | 1,608 | 537 | 20 | 517 | 1,071 | 10 |
| C | 1,939 | 1,111 | 279 | 832 | 828 | 1 |
| D | 1,326 | 244 | 20 | 224 | 1,082 | 0 |
| E | 1,428 | 500 | 24 | 476 | 928 | 0 |
| **Total** | **7,821** | **2,824** | **363** | **2,461** | **4,997** | **12** |

## Map A (largest gap: 1,088 missing in columns 01–56)

Continue visual-tile verification in batches of ≤20 hexes per issue, columns in
ascending order:

1. **Done — batch 1 (issue #94, 2026-12-28):** columns 01–10, 20 reads
   (2 classifier agreements, 18 disagreements; visual reads take precedence).
2. **Next — batch 2:** columns 11–20, targeting classifier rough/salt-marsh
   candidates plus a spread of desert/clear candidates (the classifier
   over-predicts salt-marsh on Map A, so salt-marsh predictions should be
   read first, then a sample of the dominant classes).
3. Subsequent batches: columns 21–30, 31–40, 41–50, 51–56, each ≤20 reads.

Per-batch procedure (proven in issue #94):

- Source: S6.10 PDF 1 (Map A; duplicate S1 PDF 188), read visually against the
  printed TERRAIN KEY on the same page.
- Render the page once at ≤150 DPI (`pdftoppm`); Map A was rendered rotated 90° CW.
- Grid extraction uses `-contrast-stretch 2%x2%` (Map A lattice x≈108, y≈126);
  **classification/visual reads always use the ORIGINAL image** — contrast
  enhancement shifts color distributions.
- Crops: high-zoom contextual tiles, ±160 px around the hex center, 3× upscale,
  downscaled to ≤600 px max side for reading.
- Exclude holding-box insets: cream label areas mimic Coast patterns.
- Classify against the key: Clear = plain cream; Salt Marsh = cream + yellow
  branching channels; Desert = solid golden yellow; Rock/Gravel (base id
  `gravel`) = cream + yellow/orange pebble stipple; Rough = brown/olive + cream
  patches; Mountain = brown/olive + gray-tan silhouette. Green wavy band = Wadi
  (overlay, not base terrain); dashed black = Track; blue dot = city/village.
- Cross-check every read against `.cache/cna-sources/grid/A-classified.json`
  (regenerate if stale) and record agreement/disagreement in the entry notes.
- Record in `src/scenario/map-terrain/section-a.ts` with
  `verification: 'visual-tile'`, `verifiedAt`, and source `S6.10` PDF page 1;
  update `test/map-terrain.test.ts` counts and add a batch test; update
  `docs/progress.md` tables + dated subsection.

## Other sections

- Map B (1,071 missing), Map D (1,082), Map E (928), Map C (828) follow the
  same batch pattern after Map A, prioritized by missing count. Map C already
  has a working classifier pipeline (`C-classified.json`) and 279 visual reads;
  reuse its batch procedure (see the 2026-12-27 subsections in
  `docs/progress.md`).
- Sections B–E need their `grid/<section>.json` lattices extracted before
  `npm run map:manifest` can print their per-section lines (currently only
  `A.json` exists; the script stops at section B).

## Standing rules

- No invented terrain: every record carries source + PDF page; OCR output is
  untrusted until visually checked; new ambiguities go to `needs-human`.
- Classifier-auto-accept rows remain marked as not visually verified.
- Never present provisional lattice denominators as final printed-map totals.
