# Local source cache

## Purpose

The user-supplied S1 rulebook and S2 errata URLs are recorded in [sources.md](sources.md) and `docs/source-cache-manifest.json`. A reusable local cache now exists at `.cache/cna-sources/` so later work in this sandbox can inspect the same page images and OCR output instead of repeatedly downloading and OCRing the documents.

The raw PDFs, rendered pages, and OCR transcripts are **untracked local working files**. They must not be committed: project rules permit only factual simulation data with source attribution, not scans, maps, counter artwork, OCR transcripts, or substantial rule text. The tracked manifest contains URLs, relative cache paths, sizes, hashes, image dimensions, and validation warnings—not rule text.

## Cached data

- S1: 192-page original rulebook/components PDF, SHA-256 registered in the manifest.
- S2: four-page September 1979 errata PDF, SHA-256 registered in the manifest.
- Rulebook: one PNG and one OCR text file per original PDF page, plus a combined transcript with original page markers.
- Errata: per-page Markdown and a combined transcript produced by `ocr_document`.
- New rulebook images use 200 DPI and Tesseract 5.5.0 English OCR. Twenty-one earlier completed pages retain 300 DPI images and TSV coordinate output. Existing outputs are preserved by the resumable cache scripts.
- Original PDF page 189 is **Map B**. Its OCR text is empty; the cached image is valid and must be transcribed visually. Counter/map pages 182–192 are flagged `requiresVisualTranscription` in the manifest.
- S6 (added 2026-12-25): ten split component PDFs under `.cache/cna-sources/components/`, with per-page 200 DPI PNG images, Tesseract 5.5.0 English OCR text, and a per-component `transcript.md` under `.cache/cna-sources/ocr/components/<componentId>/`. Every PDF (S6.1–S6.10) and every page's image/text hashes, sizes, and dimensions are registered under the manifest's top-level `components` key.

OCR is untrusted until checked against the page image, especially for maps, counters, dense tables, unit identifiers, parentheses, and dice ranges. A successful cache verification proves file integrity and coverage, not rules-transcription correctness.

## Verify and reuse

From the repository root:

```sh
npm run verify:sources
```

The command verifies all registered source PDFs, all 192 rulebook images and text files, all four errata pages, TSV files where present, every S6 component page image and text file, dimensions, sizes, SHA-256 hashes, page sequences, and all OCR transcripts. It reports each section separately and exits non-zero if any section fails. It prints no rule text. The manifest structure test in `test/source-cache-manifest.test.ts` runs without the local cache; full verification requires the cache.

For page inspection, use the relative image and text paths in `docs/source-cache-manifest.json`. For example, the S1 PDF page number is the `page` field, not a chunk-local page number. Chunk manifests under `.cache/cna-sources/rulebook-chunks/` preserve the mapping used during OCR. S6 component pages are listed under `components[].pages` with the component's own page numbering.

If a clean sandbox does not contain `.cache/`, the recorded URLs remain available for regeneration; no new link needs to be requested from the user. Raw cache files still must remain outside version control. Factual values used by the simulator belong in `src/scenario/` with S1/S2 page and case references and visual verification where required.

## Rebuilding the S6 component cache

Requires poppler-utils (`pdftoppm`, `pdfinfo`) and tesseract-ocr with English data. From the repository root:

```sh
# Download the ten component PDFs from the URLs in the manifest into
# .cache/cna-sources/components/, then:
node scripts/build-component-cache.mjs ocr [--budget-ms N] [--only <componentId>]
node scripts/build-component-cache.mjs merge
```

The `ocr` command is resumable: finished pages are skipped, so it can be re-run until every component reports COMPLETE. It renders each page at 200 DPI, OCRs it in the page's native orientation, and writes per-component build fragments under `.cache/cna-sources/build/`. The `merge` command registers the PDFs and page metadata into `docs/source-cache-manifest.json` (idempotent). Tesseract runs with `OMP_THREAD_LIMIT=1` because concurrent default-threaded instances starve each other on small machines.

### Known S6 scan-orientation defects (found 2026-12-25)

- **S6.7 log-sheets, pages 1–2:** each page mixes orientations — the top half is scanned upside down relative to the bottom half — so no single rotation fixes the page and the OCR text is partially garbled. Both pages are flagged `requiresVisualTranscription`. The S6.8 one-per-page variant is upright and is the preferred reading copy.
- **S6.10 maps:** pages are rotated (page 1 reads best at 90°) and page 2 produced no OCR text; all pages are flagged `requiresVisualTranscription`. Hex and location data must be transcribed visually.
- **S6.9 counters:** OCR text is partially readable, but all pages are flagged `requiresVisualTranscription` per the standing rule that counter data requires visual verification.

### Fresh-sandbox limitation (2026-12-25)

The S1/S2 **derived** OCR cache (rulebook page images/text, errata page files, both transcripts) is absent in this sandbox; only the S1/S2 source PDFs are present, hash-verified against the manifest. `npm run verify:sources` therefore reports the rulebook-pages, errata-pages, and transcript sections as FAILED while all S6 sections pass. Regenerating the S1/S2 derived cache would produce different derived-file hashes than the tracked manifest records (the original cache mixed 200/300 DPI images and TSV outputs from different tools), so it must be done as a deliberate, documented manifest re-registration — not silently overwritten.
