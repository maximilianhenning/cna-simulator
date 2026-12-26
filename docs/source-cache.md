# Local source cache

## Purpose

The user-supplied S1 rulebook and S2 errata URLs are recorded in [sources.md](sources.md) and `docs/source-cache-manifest.json`. A reusable local cache now exists at `.cache/cna-sources/` so later work in this sandbox can inspect the same page images and OCR output instead of repeatedly downloading and OCRing the documents.

The raw PDFs, rendered pages, and OCR transcripts are **untracked local working files**. They must not be committed: project rules permit only factual simulation data with source attribution, not scans, maps, counter artwork, OCR transcripts, or substantial rule text. The tracked manifest contains URLs, relative cache paths, sizes, hashes, image dimensions, and validation warnings—not rule text.

## Cached data

- S1: 192-page original rulebook/components PDF, SHA-256 registered in the manifest.
- S2: four-page September 1979 errata PDF, SHA-256 registered in the manifest.
- S4: four-page complete September 1979 addenda PDF (grognard.com), SHA-256 registered in the manifest since 2026-12-25; previously available only as a one-session user upload.
- Rulebook: one PNG and one OCR text file per original PDF page, plus a combined transcript with page markers. Regenerated 2026-12-25 at uniform 200 DPI with Tesseract 5.5.0 after a sandbox wipe (see Disaster recovery below).
- Errata: per-page OCR text and a combined transcript (regenerated 2026-12-25 with Tesseract; originally produced by `ocr_document`).
- Original PDF page 189 is **Map B**. Its OCR text is empty; the cached image is valid and must be transcribed visually. Counter/map pages 182–192 are flagged `requiresVisualTranscription` in the manifest.
- S6 (added 2026-12-25): ten split component PDFs under `.cache/cna-sources/components/`, with per-page 200 DPI PNG images, Tesseract 5.5.0 English OCR text, and a per-component `transcript.md` under `.cache/cna-sources/ocr/components/<componentId>/`. Every PDF (S6.1–S6.10) and every page's image/text hashes, sizes, and dimensions are registered under the manifest's top-level `components` key. The S4 addenda derived page set is registered the same way as component `addenda-sep-1979`.

OCR is untrusted until checked against the page image, especially for maps, counters, dense tables, unit identifiers, parentheses, and dice ranges. A successful cache verification proves file integrity and coverage, not rules-transcription correctness.

## Verify and reuse

From the repository root:

```sh
npm run verify:sources
```

The command verifies all registered source PDFs, all 192 rulebook images and text files, all four errata pages, TSV files where present, every S6 component page image and text file, dimensions, sizes, SHA-256 hashes, page sequences, and all OCR transcripts. It reports each section separately and exits non-zero if any section fails. It prints no rule text. The manifest structure test in `test/source-cache-manifest.test.ts` runs without the local cache; full verification requires the cache.

For page inspection, use the relative image and text paths in `docs/source-cache-manifest.json`. For example, the S1 PDF page number is the `page` field, not a chunk-local page number. Chunk manifests under `.cache/cna-sources/rulebook-chunks/` preserve the mapping used during OCR. S6 component pages are listed under `components[].pages` with the component's own page numbering.

If a clean sandbox does not contain `.cache/`, the recorded URLs remain available for regeneration; no new link needs to be requested from the user. Raw cache files still must remain outside version control. Factual values used by the simulator belong in `src/scenario/` with S1/S2 page and case references and visual verification where required.

## Targeted restore (normal session startup)

A fresh sandbox does **not** need the whole cache. Committed data and tests need no cache at all; source work needs only the specific PDF and page images for the current task. Fetch a single registered source — each download is SHA-256/size-verified against the pinned manifest (`S6.10` is ~49 MB; the full 13-source set is ~280 MB):

```sh
node scripts/build-component-cache.mjs fetch --only S6.10   # or: npm run cache:fetch -- --only S6.10
```

`fetch` without `--only` still restores all 13 sources; an unknown or valueless `--only` fails loudly and downloads nothing. Render only the page images you need, straight from the PDF — visual transcription needs no OCR. Worked example, Map C (S6.10 PDF page 3; requires poppler-utils, tesseract, ImageMagick, and numpy/Pillow for the Python scripts):

```sh
pdftoppm -f 3 -l 3 -r 200 -png -singlefile .cache/cna-sources/components/CNA_Maps.pdf /tmp/mapC-page3
convert /tmp/mapC-page3.png -rotate 90 /tmp/mapC_r90.png
node scripts/extract-map-grid.mjs --section C --image /tmp/mapC-page3.png --rotate 90 --out .cache/cna-sources/grid/C.json
python3 scripts/sample-hex-colors.py --section C --image /tmp/mapC_r90.png \
  --grid .cache/cna-sources/grid/C.json --out .cache/cna-sources/grid/C-colors.json
python3 scripts/make-hex-contact-sheet.py --colors .cache/cna-sources/grid/C-colors.json \
  --image /tmp/mapC_r90.png --hexes <comma-separated IDs> --out /tmp/sheet.png
```

`extract-map-grid.mjs --rotate` uses a temporary rotated image and removes it afterward, so create the persistent review image explicitly with `convert` as above; the color sampler and contact-sheet script use that image as `--image`. Run `ocr --only <componentId>` + `merge` only when OCR text/transcripts are actually needed. `npm run verify:sources` requires the full cache; a targeted session relies on the per-file SHA-256 verification that `fetch` already performs. Route noisy commands to log files (`> /tmp/fetch.log 2>&1; tail -5 /tmp/fetch.log`) to keep session context small.

### Targeted rulebook PDF chunks

The S1 page-image ranges in the manifest also define 18 reusable PDF chunk ranges. Build only the chunks overlapping the pages a task needs, then render those pages from the smaller chunk:

```sh
npm run cache:fetch -- --only S1  # required only when the original is not cached
npm run cache:chunks -- --pages 173-175
npm run cache:render -- --pages 173-175 --dpi 150 --out /tmp/cna-s1
```

`cache:chunks` uses `pdfseparate` and `pdfunite` from poppler-utils. It verifies the original S1 SHA-256 before splitting and records each chunk's SHA-256, byte size, page count, and original-to-local page mapping in `.cache/cna-sources/rulebook-chunks/manifest.json`. Existing chunks are reused only after their hash and page count are verified. `cache:render` accepts at most 150 DPI and prints the original and chunk-local page ranges so citations continue to use the original S1 PDF page numbers.

The first chunk build still requires the complete original S1 PDF. Chunks and rendered images remain untracked local files under `.cache` or `/tmp`; they must not be committed. A sandbox wipe removes them, so this is a targeted-cache mechanism, not durable distribution of the scans.

## Rebuilding the S6 component cache

Requires poppler-utils (`pdftoppm`, `pdfinfo`) and tesseract-ocr with English data. From the repository root:

```sh
# Download source PDFs from the URLs in the manifest (all, or one with --only
# <sourceId>, e.g. S6.10 for the maps), then:
node scripts/build-component-cache.mjs fetch [--only <sourceId>]
node scripts/build-component-cache.mjs ocr [--budget-ms N] [--only <componentId>]
node scripts/build-component-cache.mjs merge
```

The `ocr` command is resumable: finished pages are skipped, so it can be re-run until every component reports COMPLETE. It renders each page at 200 DPI, OCRs it in the page's native orientation, and writes per-component build fragments under `.cache/cna-sources/build/`. The `merge` command registers the PDFs and page metadata into `docs/source-cache-manifest.json` (idempotent). Tesseract runs with `OMP_THREAD_LIMIT=1` because concurrent default-threaded instances starve each other on small machines.

### Known S6 scan-orientation defects (found 2026-12-25)

- **S6.7 log-sheets, pages 1–2:** each page mixes orientations — the top half is scanned upside down relative to the bottom half — so no single rotation fixes the page and the OCR text is partially garbled. Both pages are flagged `requiresVisualTranscription`. The S6.8 one-per-page variant is upright and is the preferred reading copy.
- **S6.10 maps:** pages are rotated (page 1 reads best at 90°) and page 2 produced no OCR text; all pages are flagged `requiresVisualTranscription`. Hex and location data must be transcribed visually.
- **S6.9 counters:** OCR text is partially readable, but all pages are flagged `requiresVisualTranscription` per the standing rule that counter data requires visual verification.

### Disaster recovery: rebuilding the whole cache in a fresh sandbox

This full rebuild is the disaster-recovery and occasional integrity-audit path, **not** a per-session startup requirement — see "Targeted restore" above for normal sessions. The `.cache/` tree is local and untracked, so it does **not** survive sandbox wipes (this happened between sessions on 2026-12-25). Everything needed to rebuild it is tracked in git: the manifest records every source URL and SHA-256, and the build script is tracked. From the repository root, with poppler-utils, tesseract-ocr (eng), and curl installed:

```sh
npm run cache:rebuild
```

This runs, in order: `cache:fetch` (downloads all 13 registered source PDFs and verifies each SHA-256 against the manifest — about 280 MB), `cache:ocr` (renders and OCRs every S4/S6 component page; resumable, re-run if interrupted), `cache:merge` (registers page metadata), `cache:rebuild-derived` (regenerates the 192 rulebook pages and 4 errata pages at uniform 200 DPI; resumable, use `--budget-ms`/`--workers` flags via the underlying script for long runs), and `verify:sources`. A full rebuild takes roughly 15–30 minutes depending on hardware.

Two durability rules:

- **Source PDF SHA-256 values are pinned and must never change.** `cache:fetch` fails loudly if a download does not match the manifest. If a source URL ever serves different bytes, that is a source-change event to investigate and document, not to silently accept.
- **Derived-file hashes (page images, OCR text, transcripts) are environment-dependent.** Rebuilding with different renderer/OCR versions can produce different bytes, and `cache:merge`/`rebuild-derived` re-register them in the manifest, which then shows as a git diff. Review and commit or discard that diff deliberately; never edit source PDF hashes to make a diff go away. The 2026-12-25 full rebuild re-registered all derived hashes this way (recorded in the manifest warnings and `ocr.*.lastRebuilt`); the original mixed 200/300 DPI images, TSV coordinate outputs, and `ocr_document` errata markdown were not reproduced. Source PDF hashes, page numbering, and all transcribed factual data in `src/scenario/` are unaffected.
