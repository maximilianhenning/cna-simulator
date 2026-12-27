# Map completion plan and current manifest

Last updated: 2026-12-27 (commits `a76a4b5` and `95f2d68`).

## Status semantics

- **Provisional inventory:** the rectangular OCR lattice plus every hex referenced by canonical registries or verified feature records. It is a work queue, not a claim that every rectangle cell is a valid printed hex. Map boundaries still require visual verification.
- **Base terrain:** `visual-contact-sheet` and `visual-tile` are visual reads; `classifier-auto-accept` is a candidate accepted by the earlier user-approved classifier policy, not an independently verified fact.
- **Feature presence and connectivity are separate:** a surface can be visibly present while its connected hexes remain `null`/pending. Null connectivity does not mean no connections.
- **Unknown feature totals remain null:** roads, hexsides, and adjacency cannot be counted as absent merely because they have not been transcribed.
- **Single-reader reads are not independent verification:** the Map C records added on 2026-12-27 still require independent review before the section is called complete.

Generate the deterministic report with:

```sh
npm run map:manifest
```

The default output is `.cache/cna-sources/grid/manifest.json` (untracked). Optional `--grid-dir` and `--out` arguments support targeted restoration and alternate output paths. Repeated runs against unchanged inputs produced identical SHA-256 hashes on 2026-12-27.

## Current generated coverage

The manifest currently contains **7,821 hex IDs**: 7,809 provisional lattice cells plus 12 referenced hexes outside those rectangles. These denominators are provisional and must not be presented as final printed-map totals.

| Section | Manifest hexes | Base recorded | Visual | Classifier | Base missing | Outside lattice |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| A | 1,520 | 412 | 0 | 412 | 1,108 | 1 |
| B | 1,608 | 537 | 20 | 517 | 1,071 | 10 |
| C | 1,939 | 1,095 | 233 | 862 | 844 | 1 |
| D | 1,326 | 244 | 20 | 224 | 1,082 | 0 |
| E | 1,428 | 500 | 24 | 476 | 928 | 0 |
| **Total** | **7,821** | **2,788** | **297** | **2,491** | **5,033** | **12** |

Referenced hexes outside the current OCR rectangles are:

- A: `A2703`.
- B: `B4921`, `B4933`, `B5229`, `B5331`, `B5410`, `B5504`, `B5526`, `B5825`, `B5917`, `B5925`.
- C: `C0127`.

These are preserved as `referenced-outside-lattice` entries. They are evidence that the OCR bounds are incomplete, not evidence that the surrounding unreferenced cells are invalid.

## Layered feature model

`src/scenario/map-features.ts` stores source-attributed transcription records separately from the engine's runtime `CNAHexState`. `src/scenario/map-manifest.ts` combines those records with base terrain and registry references for every manifest hex.

Current verified-feature counts:

| Layer | Current state |
| --- | --- |
| Location symbols | 4 records on 4 hexes: 3 registry-linked hexes and 1 unregistered symbol |
| Facility symbols | 0 verified records; 53 registry-referenced hexes remain to be checked |
| Surfaces | 8 records on 6 hexes; 1 connection set verified, 7 pending; 2 hexes have multiple printed surface types |
| Hexsides | 0 verified records; required edge total unknown |
| Adjacency | 0 verified records; required edge total unknown |

The location registry currently references 36 unique hexes. Facility registry references cover 53 unique hexes. These counts measure registry coverage only; they do not assert that every referenced symbol has been found on the map.

## Map C pilot records added on 2026-12-27

All entries below are single-reader `visual-tile` reads from 400 DPI contextual crops, not independent double reads.

| Hex | Base terrain | Location symbol | Surface records |
| --- | --- | --- | --- |
| `C0127` | Clear | Siwa oasis | None recorded; line type remains unresolved |
| `C3019` | Clear | Fort Maddalena village/bir dot | Track, connectivity pending |
| `C3419` | Clear | None recorded | Track, connectivity pending |
| `C1715` | Clear, upgraded from classifier | None recorded; boundary dot unresolved | Track, connectivity pending |
| `C3618` | Not recorded | Sidi Omar village/bir dot | None recorded |
| `C4218` | Not recorded | Unregistered village/bir dot | Railroad to `C4217`/`C4219`; separate track pending |
| `C1014` | Not recorded | None recorded | Track, connectivity pending |
| `C4108` | Not recorded | None recorded; boundary dot unresolved | Unfinished road and track, both connectivity pending |

## Open issues that block a complete Map C pilot

1. **Coastal city identity:** current crops do not unambiguously assign every city/port symbol and base fill to `C4807`, `C4321`, or `C4021`. No new base records were committed for those hexes. Re-read with duplicate printings and less obstructive annotations.
2. **Conflicting base read:** `C4507` received conflicting Clear and Desert reads. It remains unrecorded pending an independent read.
3. **Airfield symbols:** the S1 facility registry assigns airfields to `C3019` and `C4507`, but the current crops provide no positive printed airfield-symbol match. This is unresolved evidence, not proof that the registry is wrong or that the facility is absent.
4. **Landing-strip symbology:** the printed key has an Airfield symbol but no separate Landing Strip entry. Facility-registry-to-map-symbol linkage needs a source-based convention before facility overlays are populated.
5. **Multiple surfaces:** `C4218` and `C4108` each have two printed surface records. Runtime `CNAHexState` currently permits only one `surface`; an adapter must not silently discard one.
6. **Sea/coast encoding:** `MAP_TERRAIN_VERIFIED` contains map-key Sea/Coast classes, while runtime `CNAHexState.baseTerrain` currently accepts TEC rows only. No underlying land terrain may be invented for these hexes. Engine adaptation requires an explicit sourced encoding decision and loud failure until then.
7. **Classifier audit:** the 2,491 classifier-auto-accept records still need stratified independent review by map, class, ratio band, and region before canonical completion.
8. **Inventory boundaries:** the 12 outside-range references prove that OCR rectangles are incomplete. Boundary and holding-box review must precede any final hex total.

## Next actions

1. Independently review the eight pilot hexes above, then resolve `C4507`, the three coastal city hexes, and the airfield/landing-strip symbol convention using S6.10 and S1 duplicate printings.
2. Complete Map C registry-linked location and facility symbol checks, then finish surface connectivity as canonical neighbor lists.
3. Transcribe Map C hexsides and adjacency as canonical undirected edges with explicit directed-side state; derive runtime directions only after the geometry is validated.
4. Audit existing classifier records in stratified samples and demote unreliable bands to candidates.
5. Complete remaining Map C base terrain, prioritizing rare classes and special hexes over additional bulk Clear auto-acceptance.
6. Scale the validated workflow to the other sections only after Map C is feature-complete and independently checked.

## Definition of done for each section

- Every printed hex and holding-box cell is accounted for once, with boundaries independently checked.
- Every hex has a sourced base-terrain decision; no classifier candidate is presented as visually verified.
- Every location, facility, deployment, and supply reference resolves to a valid manifest hex and compatible map symbols.
- Every printed surface has verified connectivity; multiple surfaces are preserved without lossy runtime conversion.
- Every hexside and adjacency edge is transcribed once with explicit direction/orientation state and reciprocal validation.
- Cross-section connections and duplicate-printing discrepancies are resolved or logged through the SI process.
- Feature coverage is complete for every layer, independent review passes, and generated manifest totals contain no unexplained missing or outside-lattice entries.
