# Project progress and resume state

Last updated: 2026-12-26 (commit `cde11da`). This file is the resume point for any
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
  `scripts/make-hex-contact-sheet.py` (verification sheets, supports `--hexes`).
- Extracted grid JSONs (untracked, regenerable): `.cache/cna-sources/grid/{A..E}.json`
  and `C-colors.json` (full-lattice color classes for Map C, 1,938 cells).

## Verified terrain dataset (`MAP_TERRAIN_VERIFIED`)

150 hexes on Map C, all visually verified against the TERRAIN KEY:

- Desert 86, Clear 37, Salt Marsh 9, Rough 7, Coast 5, Sea 6.
- Column 02 complete (rows 01–34): Desert 01–23, Clear 24–27, Salt Marsh 28–30,
  Clear 31, Salt Marsh 32–33, Clear 34.
- Column 03 complete (rows 01–34): Desert 01–22, Clear 23–31, Salt Marsh 32–33,
  Clear 34.
- Column 04 complete (rows 01–34): Desert 01–21, Clear 22, Rough 23, Clear 24,
  Salt Marsh 25, Rough 26–27, Clear 28–29, Rough 30, Clear 31–34.
- Column 05 complete (rows 01–34): Desert 01–20, Clear 21–24, Salt Marsh 25,
  Clear 26–34. Contextual reads corrected initial sheet misreads at C0507–C0509,
  C0526, C0532, and C0534; C0525 matches the verified C0425 Salt Marsh pattern.
- Coastal samples verified: Rough C0423/C0426/C0430/C0632/C0633/C0809;
  Coast C3924/C3925/C4122/C4130/C4133; Sea C4023–C4026/C4123/C4124.
- Not yet transcribed: all city/holding-box hexes (Tobruk C4807, Bardia C4321,
  Sollum C4021, …), all linear features (roads, rail, tracks, wadis, escarpments),
  and everything on Maps A, B, D, E.

## Next actions (in order)

1. **Generate and read Map C column 06 sheets** (C0601–C0634), split into four
   groups as for column 04. If `/tmp` or `.cache` was wiped, restore only what Map C
   work needs — full copy-paste commands in `docs/source-cache.md` → "Targeted
   restore": `fetch --only S6.10`, render PDF page 3 with `pdftoppm`, create the
   persistent rotated image with `convert`, re-run `extract-map-grid.mjs --section C
   --rotate 90` and `sample-hex-colors.py`, then generate sheets with
   `make-hex-contact-sheet.py --hexes <list> --half-w 75 --half-h 85`.
2. Resolve any ambiguous hexes with high-zoom contextual crops (±160 px, 3×
   upscale, showing grid lines and the printed number) — never record terrain
   from tight label-centered crops alone.
3. Add verified hexes to `src/scenario/map-terrain.ts`, update
   `test/map-terrain.test.ts` counts/anchors, update this file and
   `docs/map-coordinate-system.md`, commit and push.
4. Continue with Map C columns 07, 08, … toward the Tobruk coast (columns
   44–52), then Maps D and E (D needs `--scale 2`), then Map B, then Map A
   (scan preprocessing required — open problem, see below).

## Open questions / decisions needed from the user

- **Verification policy:** keep 100% visual verification of non-sea hexes, or
  adopt sampled verification for high-precision classes (desert was 12/12,
  sea ~99% blue)? Sampled verification could cut vision calls 3–5×.
- **Map A preprocessing:** the scan yields almost no OCR-readable grid labels;
  options are contrast enhancement, adaptive thresholding, or fully manual
  transcription. No decision needed yet — defer until Maps B–E are further along.

## Throughput reference

~85–100 verified hexes per 20-vision-call response at current workflow.
Total map hexes ≈ 7,800 (A ~1,551; B 1,598; C 1,938; D 1,326; E 1,428; ranges
from OCR fits, A/B possibly underestimated). Remaining ≈ 7,650 using that
approximate total → roughly 80–100 `continue` messages at current rate; fewer
with bigger sheets or an approved sampled-verification policy.
