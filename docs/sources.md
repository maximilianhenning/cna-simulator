# CNA source registry

Accessed 2026-12-24. This project targets the original SPI *The Campaign for North Africa: The Desert War 1940–43*, not the redesigned Decision Games title *North African Campaign*.

## Authoritative-access status

- **Rechecked 2026-12-24:** searches for the original 1979 rulebook, publisher-hosted errata, and later 1980–1981 addenda located no rights-holder-hosted complete source. They did locate a previously unrecorded later-errata lead: the N1 article index lists *Strategy & Tactics* #78 (January/February 1980), page 37, “Errata / Addenda Available Updates,” by Eric Goldberg. The article text was not available through the accessible index, so its contents and applicability are unverified and no mechanics were taken from it.
- The official Decision Games P3034 page was reopened on 2026-12-24. It again describes a redesigned, streamlined successor at “design stage,” with command-and-control cards and revised air/OOB systems; it supplies no original CNA mechanics.
- S1/S2/S4 remain community-hosted sources with unverified distribution rights. Their existing factual transcriptions are retained with their limitations, but they are not an authoritative basis for silently filling the large remaining rules gaps.
- The user subsequently supplied the S1/S2 URLs directly and directed that they be OCRed and cached for continuing factual transcription. Both documents are now downloaded and OCRed in the reusable local cache described in [sources.md](sources.md); raw scans and transcripts remain untracked.
- **Historical note (superseded 2026-12-25):** an earlier revision called the S5 later-errata lead a remaining source blocker. The user waived S5 on 2026-12-25 (SI-013); see the bullet below. The community-hosting provenance limitation remains documented. The cached S1/S2 materials remove the repeated-access problem but do not establish rights-holder authorization or later-errata completeness.
- **Rechecked 2026-12-25:** the spigames.net rules-downloads page (https://www.spigames.net/rules_downloads.htm) lists a ten-file split component set for CNA, now registered as S6 below and cached locally with per-page OCR. That page contains no CNA errata links (its errata links cover other games), so the S5 lead remains unresolved.
- **S5 waived by user decision, 2026-12-25:** the user confirmed they cannot locate S5 either and directed the project to proceed without it. Recorded as project decision SI-013 in [source-issues.md](source-issues.md): the canonical baseline is S1 + S2/S4 (September 1979), and later-errata completeness is an accepted documented limitation, not official errata. The community-hosting provenance limitation remains documented.

## Primary sources

### S1 — Original 1979 component scan

- **Title:** *The Campaign for North Africa: The Desert War 1940–43*
- **Publisher / edition:** Simulations Publications, Inc. (SPI), copyright 1979; original edition
- **Design / development:** Richard Berg / Martin Goldberger
- **URL supplied for this task:** https://www.spigames.net/PDFv2/CampaignNorthAfrica.pdf
- **Host:** spigames.net, a community SPI resource; this is not represented here as rights-holder hosting
- **Format:** 192-page scanned PDF, 129 MiB; PDF creation metadata dated 2014-08-03
- **Use:** Primary rule and scenario text, charts, order of battle, counters, logs, and maps. Only factual data required for simulation may be transcribed into the repository. The PDF, page images, OCR output, and substantial rule text are not committed.
- **Verification:** Downloaded successfully and page count/bookmarks inspected. Earlier OCR covered PDF pages 1–180; the reusable local cache now covers all 192 pages with per-page images, text, original-page mapping, and SHA-256 hashes. Page 189 is Map B and has no OCR text, so it is explicitly flagged for visual transcription. Maps, counters, and dense tables still require visual verification; see [sources.md](sources.md) and `docs/source-cache-manifest.json`.
- **Access/provenance limitation:** No rights-holder authorization statement was established during research. The original SPI text is primary source material, but the community host's distribution rights are unverified. No access control was bypassed. Canonical completion requires this provenance limitation to remain documented and all transcribed values to be checked against the page images.

PDF bookmark/page map:

| PDF pages | Component |
| --- | --- |
| 1–47 | `cnaa1`: Land Game Rules of Play, including outline, rules, examples, and addenda |
| 48–95 | `cnaa2`: Air and Logistics Game Rules of Play, scenario groups 60–65, designer's notes, and bibliography |
| 96–111 | `cnab1`: Charts and Tables Common to Both Players |
| 112–143 | `cnab3`: Commonwealth charts, organization/arrival data, and production data |
| 144–179 | `cnab4`: Axis charts, organization/arrival data, aircraft data, and production data |
| 180–181 | `cnab5`, `cnab6`: Log/control sheets |
| 182–187 | `cnac`: Counter sections |
| 188–192 | `cnama`–`cnamd`, `cname`: Five map sections; exact labels and hex data require visual verification |

Important primary-text locations:

- Land sequence of play: Section 5, PDF pages 11–12.
- Capability points and cohesion: Cases 6.11–6.29, PDF pages 12–13; Case 6.3 cost summary, PDF page 96.
- Italian unit characteristics: chart 4.46b, PDF page 136 and duplicate PDF pages 169–170; OA normal-TOE explanation, PDF page 147.
- Close-assault loss disorganization and surrender: Cases 15.87–15.88, PDF page 25; S4 Case 15.88 clarification, PDF page 2.
- Full Land + Air + Logistics sequence: Section 33, PDF pages 50–51; Logistics sequence in Section 48, PDF pages 66–67; Land sequence comparison in Section 5, PDF pages 11–12.
- Scenario Group I initial setup used by the full campaign: Section 60, PDF pages 77–80.
- Full campaign rules: Section 64, PDF pages 88–89 (printed scenario pages 37–38).
- Full campaign length and start: Cases 64.2–64.3, PDF page 88.
- Full campaign victory and termination: Cases 64.71–64.76, PDF pages 88–89.
- Initiative rules and ratings: Cases 7.11–7.16, PDF page 13; chart 7.2, PDF page 97.
- Terrain Effects Chart: Case 8.37, PDF page 70, including all 27 rows and 13 note references; related breakdown, engineer, and minefield entries occur in Cases 21, 23.21 (PDF page 36), and 26.24 (PDF page 38), with the general cost chart in Case 6.3 (PDF page 96).
- Weather rules and charts: Cases 29.1–29.7, PDF pages 41–42; chart 29.61, PDF page 101; foul-weather locations, PDF page 103.
- Rommel beginning-of-Game-Turn initiative check: Section 31, PDF page 42.

### S2 — Original SPI errata, September 1979

- **Title:** *Campaign for North Africa Errata (As of September 1979)*
- **Publisher/origin:** Original SPI errata text hosted by spigames.net
- **URL:** https://www.spigames.net/db_pages/ERR_CampaignforNorthAfrica.pdf
- **Use:** Authoritative corrections and clarifications to S1. Errata identifiers refer to the original case numbers.
- **Verification:** Full text was readable; the PDF has four pages and all page images were inspected in the earlier source pass. The reusable local cache now also contains all four OCR page transcripts and the combined transcript, with hashes in `docs/source-cache-manifest.json`. Corrections must be overlaid on transcribed data and mechanics, with both base and errata references retained.
- **Limitation:** The same community-hosting provenance limitation as S1 applies. This copy is an incomplete duplicate of the September 1979 addenda: Case 4.44b refers to omitted Sirte/Cirene/Marmarica OA sheets that are not present here or in S1. The complete user-supplied S4 copy contains them; see [source-issues.md](source-issues.md).

### S3 — Current rights-holder product page

- **Title:** *North African Campaign*, product code P3034
- **Publisher:** Decision Games
- **URL:** https://shop.decisiongames.com/ProductDetails.php?ProductCode=P3034
- **Use:** Confirms the current redesigned product is a different, streamlined game with command-and-control cards and a revised air war/OOB.
- **Accessed status:** Pre-order, explicitly marked “design stage”; no original CNA ruleset supplied.
- **Decision:** Not used as a substitute for the requested original 1979 overall campaign.

### S4 — Complete original SPI addenda, September 1979

- **Title:** *Campaign for North Africa — Addenda: As of September 1979*
- **Publisher/origin:** Original SPI addenda booklet
- **Public URL supplied for this task:** https://grognard.com/scans/CNA%20Addenda%20Sep%2079.pdf
- **Retrieval:** originally supplied as a one-session user upload because the web reader could not open the public URL. **Since 2026-12-25 the public URL downloads successfully via curl** and the PDF is registered in the source cache manifest (SHA-256 `293537c9…`, 4 pages) with a full derived OCR cache, so it no longer depends on a user upload. Content was spot-checked against the prior session's descriptions (page 1 title, page 3 Sirte OA sheet, page 4 remaining addenda including Case 56.29); byte-identity with the earlier user upload cannot be proven, but the content matches. The upload and page images are not committed.
- **Use:** Complete September 1979 corrections plus the omitted OA sheets referenced by Case 4.44b. Where S2 and S4 overlap, S4 is the complete copy used for verification.
- **Verification:** OCR covered all four pages; all four rendered pages were visually inspected. Page 3 contains Sirte and Marmarica; page 4 contains Cirene and the remaining addenda. The 43 OA rows are transcribed as factual data in `src/scenario/italian-oa.ts`. Case 8.37 on PDF page 1 supplies the canonical track-cost and Major City/Swamp footnote corrections transcribed in `src/scenario/terrain.ts`. Cases 29.1 and 29.61 on PDF page 2 were separately checked for the weather-chart conflict recorded as SI-007.
- **Limitation:** Community-hosting provenance is unverified, as with S1/S2. The S5 lead below means later addenda or errata may exist; the user waived that gap on 2026-12-25 (SI-013), so it is an accepted limitation rather than a completion blocker.

### S5 — Later errata lead in *Strategy & Tactics* #78 — NOT RETRIEVED; WAIVED BY USER DECISION (SI-013)

- **Title:** “Errata / Addenda Available Updates”
- **Publisher/origin:** SPI, *Strategy & Tactics* #78, January/February 1980, page 37; author listed as Eric Goldberg
- **Discovery URL:** https://www.spigames.net/campaign_for_north_africa.htm (N1 article index)
- **Use:** Source-discovery lead only. The accessible N1 page lists the article but does not link its text, and the site's errata menu links only the September 1979 CNA errata (S2). Searches did not locate an accessible copy of this article.
- **Verification/status:** Bibliographic lead verified against N1; article contents, exact CNA corrections, and canonical applicability are **unverified**. No rule or data in the repository is sourced to S5. On 2026-12-25 the user directed the project to proceed without S5 (project decision SI-013 in [source-issues.md](source-issues.md)); it is an accepted limitation, not evidence that the article contains no applicable corrections, and not a completion blocker.

### S6 — Split component scans, spigames.net downloads page (added 2026-12-25)

- **Discovery:** https://www.spigames.net/rules_downloads.htm, section "Rules for Campaign for North Africa". The all-in-one link there is the same file as S1; the ten component links below are additional files on the same community host.
- **Verification (2026-12-25):** all ten PDFs downloaded successfully; SHA-256 hashes, byte sizes, and page counts are registered in `docs/source-cache-manifest.json`; every page was rendered at 200 DPI and OCRed (Tesseract 5.5.0, eng) into the local cache described in [sources.md](sources.md). The PDFs are image-only scans with no text layer. Page counts match the S1 component breakdown (for example, Land Rules = 47 pages = S1 PDF pages 1–47), so these files are the **same original printing divided into separate components** — duplicate-printing cross-checks, not errata-integrated editions. No mechanics have been transcribed from S6 yet.
- **Use:** substantially easier visual transcription of maps, counters, and charts than the 129 MiB combined scan, and duplicate-printing comparison for OCR ambiguities (transcription rule 5 in this document).
- **Known scan defects:** S6.7 composite log-sheet pages mix orientations within a page (top half upside down; OCR partially garbled, pages flagged for visual transcription; the S6.8 one-per-page variant is upright). S6.10 map pages are rotated and flagged for visual transcription. Details in [sources.md](sources.md#known-s6-scan-orientation-defects-found-2026-12-25).
- **Limitation:** same community-hosting provenance as S1/S2/S4; no rights-holder authorization established. S6 does not resolve the S5 later-errata gap, which the user waived on 2026-12-25 (SI-013).

| Source ID | Component | URL | Pages |
| --- | --- | --- | --- |
| S6.1 | Land Game Rules | https://www.spigames.net/PDFv10/CNA_LandGameRules.pdf | 47 |
| S6.2 | Air and Logistics Game Rules | https://www.spigames.net/PDFv10/CNA_AirGameRules.pdf | 48 |
| S6.3 | Scenario Groups | https://www.spigames.net/PDFv10/CNA_Scenarios_DupFromAirRules.pdf | 20 |
| S6.4 | Charts Common to Both Players | https://www.spigames.net/PDFv10/CNA_ChartsBothPlayers.pdf | 16 |
| S6.5 | Commonwealth Charts | https://www.spigames.net/PDFv10/CNA_ChartsCWPlayer.pdf | 32 |
| S6.6 | Axis Charts | https://www.spigames.net/PDFv10/CNA_ChartsAxisPlayer.pdf | 36 |
| S6.7 | Log and Control Sheets (composite) | https://www.spigames.net/PDFv10/CNA_Charts_LogSheets.pdf | 2 |
| S6.8 | Log Sheets, one per page | https://www.spigames.net/PDFv12/CNALogs1PersPage.pdf | 13 |
| S6.9 | Counter Sections | https://www.spigames.net/PDFv10/CNA_Counters.pdf | 6 |
| S6.10 | Map Sections | https://www.spigames.net/PDFv10/CNA_Maps.pdf | 5 |

## Secondary sources — non-authoritative

### N1 — SPI Games resource page

- **Title:** *Campaign for North Africa*
- **URL:** https://www.spigames.net/campaign_for_north_africa.htm
- **Use:** Discovery and component overview only. Dates and descriptions are not authoritative where S1/S2/S4 provide the original text. The article index supplies the S5 bibliographic lead but not its text.

### N2 — BoardGameGeek game and rules threads

- **URLs:**
  - https://boardgamegeek.com/boardgame/4815/the-campaign-for-north-africa-the-desert-war-1940
  - https://boardgamegeek.com/thread/3653400/digital-version-of-the-rules
  - https://boardgamegeek.com/thread/565953/minefields
- **Use:** Discovery and community-consensus searches only; labeled non-authoritative. Searches for SI-009 through SI-012 located no consensus on the disputed CP, patrol, and minefield entries. The minefield thread does not allow automated access, so no content or mechanic was taken from it.

### N3 — Wikipedia overview

- **Title:** *The Campaign for North Africa*
- **URL:** https://en.wikipedia.org/wiki/The_Campaign_for_North_Africa
- **Use:** Non-authoritative historical/contextual cross-check only. No rule, chart, setup, or victory value is implemented from this source.

### N4 — Reddit community discussions

- **URL:** https://www.reddit.com/r/boardgames/comments/1jcl4nb/the_campaign_for_north_africa/
- **Use:** Community-consensus searches for SI-009 through SI-012 only; labeled non-authoritative. No consensus on those CP, patrol, or minefield entries was located, and no mechanics are sourced from this discussion.

## Transcription rules

1. S1 is the base mechanical text; S2 and S4 are the September 1979 errata/addenda baseline, with S4 used as the complete addenda copy. S6 component scans are duplicate printings of S1 components for cross-checking and easier visual transcription, not independent mechanics sources. N1–N4 never override them.
2. Every data record must carry a source ID and PDF page/case or chart reference.
3. Errata/addenda take precedence over the base printing and must be represented as separate, traceable records.
4. OCR output is untrusted until checked against the page image, especially for maps, counters, parentheses, dice ranges, and multi-row tables.
5. Ambiguities must be logged. Check duplicate primary-source printings and zoomed page reads first. If the primary material remains unclear, community consensus may be used only as non-authoritative evidence; if none exists, an explicit project decision may be made under the user's standing direction. Community interpretations and project decisions must never be presented as official errata.
6. No scanned artwork, maps, counters, PDFs, OCR transcripts, or substantial copyrighted rule prose may be committed.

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

