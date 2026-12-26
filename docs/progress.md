# Project progress and resume state

Last updated: 2026-12-26 (commit `4bbb615`). This file is the resume point for any
session — read it first, together with `docs/NEXT-SESSION-PROMPT.md` and
`docs/map-coordinate-system.md`. Update it at every commit.

## Vision budget protocol

- `analyze_image` is capped at ~20 calls per assistant response; only a new user
  message resets it. Work in batches: read prepared contact sheets, resolve
  ambiguous hexes with high-zoom contextual crops, commit, update this file, stop.
- Session context is also capped by the platform: keep it small. Route noisy command
  output to log files (`> /tmp/x.log 2>&1; tail -5 /tmp/x.log`), do not re-read all
  docs at session start, and restore only the cache inputs the current batch needs
  (see "Targeted restore" in `docs/source-cache.md`) — never a full
  `npm run cache:rebuild` as session startup.
- End sessions deliberately after a batch (commit, push, update this file) instead of
  running until the platform limit kills the session mid-batch; a fresh session
  resumes from here.
- To resume: user sends `continue`. Start from "Next actions" below.

## Current state

- Tests: 174/174 passing; typecheck clean; targeted S6.10 PDF SHA-256 verification
  passed during restore (full `verify:sources` requires the complete cache).
- Canonical data modules: `map-grid.ts` (hex IDs, section registry, numbering
  semantics), `locations.ts` (31-row Summary of Important Locations), `terrain-key.ts`
  (32-entry TERRAIN KEY), `map-terrain.ts` (verified hex terrain, see below).
- Tooling (tracked): `scripts/extract-map-grid.mjs` (lattice extraction),
  `scripts/sample-hex-colors.py` (full-lattice color classification),
  `scripts/make-hex-contact-sheet.py` (verification sheets, supports `--hexes`),
  `scripts/hash-hex-tiles.py` (k-NN classifier: LOO cross-validation and
  `--classify-all` full-map mode with holding-box exclusion).
- Extracted grid JSONs (untracked, regenerable): `.cache/cna-sources/grid/{A..E}.json`
  and `C-colors.json` (full-lattice color classes for Map C, 1,938 cells),
  `C-classified.json` (full-map classifier output with per-hex predictions).

## Verified terrain dataset (`MAP_TERRAIN_VERIFIED`)

214 hexes on Map C, all visually verified against the TERRAIN KEY via
high-zoom contextual crops (±160px, 3× upscale):

- Desert 94, Clear 50, Salt Marsh 21, Rough 20, Coast 14, Sea 15.
- Columns 02–05 complete (rows 01–34 each). Column 06 in progress.
- Rough hexes span columns 04–45 (diverse geographic coverage added during
  classifier pilot). Salt-marsh spans columns 02–23. Coast spans columns
  39–54. Sea spans columns 40–44.
- Not yet transcribed: all city/holding-box hexes (Tobruk C4807, Bardia C4321,
  Sollum C4021, …), all linear features (roads, rail, tracks, wadis, escarpments),
  and everything on Maps A, B, D, E.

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

1. **Auto-accept high-confidence classifier predictions** (ratio ≥ 3.0 for
   desert/sea, ratio ≥ 5.0 for clear) as `classifier-auto-accept` verification
   type. ~230–645 hexes depending on threshold. See "Classifier-auto-accept
   policy" in docs/map-coordinate-system.md.
2. **Continue visual verification** of remaining hexes, prioritizing:
   rough (weakest class), salt-marsh/coast boundary areas, and column 06+.
3. Resolve any ambiguous hexes with high-zoom contextual crops (±160 px, 3×
   upscale, showing grid lines and the printed number) — never record terrain
   from tight label-centered crops alone.
4. Add verified hexes to `src/scenario/map-terrain.ts`, update
   `test/map-terrain.test.ts` counts/anchors, update this file and
   `docs/map-coordinate-system.md`, commit and push.
5. Continue toward the Tobruk coast (columns 44–52), then Maps D and E
   (D needs `--scale 2`), then Map B, then Map A (scan preprocessing required).

## Open questions / decisions needed from the user

- **Classifier-auto-accept policy:** adopted 2026-12-26 — high-confidence
  classifier predictions (ratio ≥ 3.0 desert/sea, ≥ 5.0 clear) are committed
  with `verification: 'classifier-auto-accept'`, clearly marked as not visually
  verified. User directed this policy; review and adjust thresholds as needed.
- **Map A preprocessing:** the scan yields almost no OCR-readable grid labels;
  options are contrast enhancement, adaptive thresholding, or fully manual
  transcription. No decision needed yet — defer until Maps B–E are further along.

## Throughput reference

~85–100 visually verified hexes per 20-vision-call response. Classifier
auto-accept adds ~230–645 hexes per run at zero vision cost (with lower
confidence). Total map hexes ≈ 7,800 (A ~1,551; B 1,598; C 1,938; D 1,326;
E 1,428; ranges from OCR fits, A/B possibly underestimated).
