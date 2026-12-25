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

OCR is untrusted until checked against the page image, especially for maps, counters, dense tables, unit identifiers, parentheses, and dice ranges. A successful cache verification proves file integrity and coverage, not rules-transcription correctness.

## Verify and reuse

From the repository root:

```sh
npm run verify:sources
```

The command verifies both source PDFs, all 192 rulebook images and text files, all four errata pages, TSV files where present, dimensions, sizes, SHA-256 hashes, page sequences, and both combined transcripts. It prints no rule text. The manifest structure test in `test/source-cache-manifest.test.ts` runs without the local cache; full verification requires the cache.

For page inspection, use the relative image and text paths in `docs/source-cache-manifest.json`. For example, the S1 PDF page number is the `page` field, not a chunk-local page number. Chunk manifests under `.cache/cna-sources/rulebook-chunks/` preserve the mapping used during OCR.

If a clean sandbox does not contain `.cache/`, the recorded URLs remain available for regeneration; no new link needs to be requested from the user. Raw cache files still must remain outside version control. Factual values used by the simulator belong in `src/scenario/` with S1/S2 page and case references and visual verification where required.
