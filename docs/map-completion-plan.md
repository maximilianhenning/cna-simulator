# Map completion plan — base terrain verification by section

Last updated: 2026-12-27 (after issue #94, Map A batch 1, columns 01–10).
This plan tracks the remaining base-terrain gap per map section and the batch
order for visually verifying it. Counts come from `npm run map:manifest`
(working inventory: 7,821 hex IDs = 7,809 provisional OCR-lattice cells + 12
outside-range references; not a final printed-map total) plus
`MAP_TERRAIN_VERIFIED` in `src/scenario/map-terrain/`.

## Current state (post issue #94)

| Section | Manifest | Base recorded | Visual | Classifier-auto-accept | Missing | Source page |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| A | 1,520 | 417 | 20 | 397 | 1,103 | S6.10 PDF 1 |
| B | 1,608 | 537 | 20 | 517 | 1,071 | S6.10 PDF 2 |
| C | 1,939 | 1,111 | 279 | 832 | 828 | S6.10 PDF 3 |
| D | 1,326 | 244 | 20 | 224 | 1,082 | S6.10 PDF 4 |
| E | 1,428 | 500 | 24 | 476 | 928 | S6.10 PDF 5 |
| **Total** | **7,821** | **2,809** | **363** | **2,441** | **5,012** | |

## Validated method (issue #94, Map A columns 01–10)

1. Hash-verify the pinned source PDF (`.cache/cna-sources/components/CNA_Maps.pdf`;
   S6.10, Map A = PDF 1, duplicate S1 PDF 188) and render the needed page at 200 DPI
   from the ORIGINAL image. Map A renders rotated 90° CW: image x = column, image y = row.
2. Extract the lattice from the `-contrast-stretch 2%x2%` enhanced render only
   (Map A: x = 107.9634·col + 159.3123; y = 125.7774·row + 21.0111 even col /
   −41.4342 odd col). Never classify from the contrast-enhanced image.
3. For each batch of ≤20 hexes, crop ±160 px around the cell center from the original
   render, upscale 3x, and read visually against the TERRAIN KEY printed on the same page.
   Exclude neighboring-hex patterns at crop edges and holding-box inset areas
   (cream labels mimic Coast).
4. Record each hex in that section's file (`src/scenario/map-terrain/section-*.ts`) as
   `verified({ hexId, base, verification: 'visual-tile', verifiedAt, source, notes })`
   with source `S6.10` and the section's pdfPage; replace any existing
   `classifierAccepted` record for the same hex in place (no duplicates).
5. Cross-check every hex against the classifier candidates
   (`.cache/cna-sources/grid/<X>-classified.json`) and document agreements and
   disagreements in `docs/progress.md`. Visual read is authoritative; classifier
   disagreements do not change a record by themselves.
6. Flag genuine ambiguities (e.g. a single speck that could be rock/gravel) as
   needs-human in the notes and progress log; do not decide them in the worker.

## Batch plan

- **Map A** (1,103 missing; largest gap): batches of ≤20 hexes in column order.
  Batch 1 = columns 01–10, done in issue #94 (20 hexes: 12 clear, 6 desert,
  2 salt-marsh; classifier agreed on 4/20). Next: columns 11–20, then 21–30, …
  Watch holding-box insets at x≈5600–7063 (eastern columns) — exclude cream label areas.
- **Map B** (1,071 missing): next section after Map A batches; 10 outside-lattice
  references need boundary review first.
- **Map D** (1,082 missing) and **Map E** (928 missing): follow.
- **Map C** (828 missing): most visual coverage already (279); prioritize rare
  classes and special hexes per the open-issues list in `docs/progress.md`.

## Open handoffs / flags

- `test/map-terrain.test.ts` count literals are map-track-owned and currently
  assert the pre-#94 totals (2,804 / 343 / 2,461 / 446 / 1,805 / 33). After
  issue #94 the data is 2,809 / 363 / 2,441 / 447 / 1,807 / 35 — the map track
  must update those literals; section workers must not edit that test.
- A0617 (Map A): one tiny orange dot upper-left of the label — possible rock/gravel
  speck; recorded clear, flagged needs-human (issue #94 notes).
- Classifier audit: 2,441 `classifier-auto-accept` records still need stratified
  independent review before canonical completion; issue #94 found the classifier
  over-predicts desert/salt-marsh in Map A columns 01–10 (16/20 disagreements).
