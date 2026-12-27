# Map completion plan and current manifest

Last updated: 2026-12-27 (issue #9, Map C columns 16–25 candidate batch 1; PR #85).

## Status semantics

- **Provisional inventory:** the rectangular OCR lattice plus every hex referenced by canonical registries or verified feature records. It is a work queue, not a claim that every rectangle cell is a valid printed hex. Map boundaries still require visual verification.
- **Base terrain:** `visual-contact-sheet` and `visual-tile` are visual reads; `classifier-auto-accept` is a candidate accepted by the earlier user-approved classifier policy, not an independently verified fact.
- **Feature presence and connectivity are separate:** a surface can be visibly present while its connected hexes remain `null`/pending. Null connectivity does not mean no connections.
- **Unknown feature totals remain null:** roads, hexsides, and adjacency cannot be counted as absent merely because they have not been transcribed.
- **Second-pass reads are not independent human review:** the 2026-12-27 second pass used 20 clean or key-comparison image reads. Conflicting records were removed rather than left marked verified, but independent review is still required.

Generate the deterministic report with:

```sh
npm run map:manifest
```

The default output is `.cache/cna-sources/grid/manifest.json` (untracked). Optional `--grid-dir` and `--out` arguments support targeted restoration and alternate output paths. Repeated runs against unchanged inputs produced identical SHA-256 hashes.

## Current generated coverage

The manifest currently contains **7,821 hex IDs**: 7,809 provisional lattice cells plus 12 referenced hexes outside those rectangles. These denominators are provisional and must not be presented as final printed-map totals.

| Section | Manifest hexes | Base recorded | Visual | Classifier | Base missing | Outside lattice |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| A | 1,520 | 412 | 0 | 412 | 1,108 | 1 |
| B | 1,608 | 537 | 20 | 517 | 1,071 | 10 |
| C | 1,939 | 1,111 | 279 | 832 | 828 | 1 |
| D | 1,326 | 244 | 20 | 224 | 1,082 | 0 |
| E | 1,428 | 500 | 24 | 476 | 928 | 0 |
| **Total** | **7,821** | **2,804** | **343** | **2,461** | **5,017** | **12** |

Referenced hexes outside the current OCR rectangles are:

- A: `A2703`.
- B: `B4921`, `B4933`, `B5229`, `B5331`, `B5410`, `B5504`, `B5526`, `B5825`, `B5917`, `B5925`.
- C: `C0127`.

These are preserved as `referenced-outside-lattice` entries. They are evidence that the OCR bounds are incomplete, not evidence that the surrounding unreferenced cells are invalid.

## Layered feature model

`src/scenario/map-features.ts` stores source-attributed transcription records separately from the engine's runtime `CNAHexState`. `src/scenario/map-manifest.ts` combines those records with base terrain and registry references for every manifest hex.

Current reviewed-feature counts:

| Layer | Current state |
| --- | --- |
| Location symbols | 2 records on 2 hexes, both registry-linked; disputed `C3618` and `C4218` dot records were removed |
| Facility symbols | 0 verified records; 53 registry-referenced hexes remain to be checked |
| Surfaces | 7 records on 6 hexes; 1 connection set verified, 6 pending; 1 multi-surface hex |
| Hexsides | 0 verified records; required edge total unknown |
| Adjacency | 0 verified records; required edge total unknown |

The location registry currently references 36 unique hexes. Facility registry references cover 53 unique hexes. These counts measure registry coverage only; they do not assert that every referenced symbol has been found on the map.

## Second visual-pass results

The second pass used the full 20-read budget: eight clean pilot reviews, `C4507`, three coastal cities, two S1 facility-rule pages, one duplicate-map orientation sheet, and five targeted key/endpoint comparisons.

| Hex | Reviewed state after the second pass |
| --- | --- |
| `C0127` | Clear and Oasis confirmed by direct key comparison; track added with endpoints pending |
| `C3019` | Clear, village/bir dot, and track confirmed by a clean second read; possible separate railroad remains unresolved |
| `C3419` | Clear confirmed by direct key comparison; disputed track record removed because interior/edge ownership conflicts across reads |
| `C1715` | Clear confirmed by direct key comparison; track retained; blue dot is on a boundary/corner, not inside |
| `C3618` | Earlier dot record removed because ownership is undetermined; base and dot assignment remain open |
| `C4218` | Clear added; boundary dot record removed; railroad to `C4217` and `C4219` supported; separate track retained with endpoints pending |
| `C4507` | Clear added on the latest clean wide read; an earlier Desert read was not reproduced, so independent review remains necessary |
| `C1014` | Track confirmed by a clean second read; base fill and oasis-patch ownership remain open |
| `C4108` | Direct key comparison supports track only; unfinished-road record removed; base fill and green-band classification remain open |

No new base records were committed for coastal `C4807`, `C4321`, or `C4021`; target boundaries and symbol ownership remain insufficiently certain.

## Facility-rule evidence

S1 PDF 53–54 was restored and read visually, with OCR cross-checking:

- Case 36.11 says airfields are noted by an **airfield counter** in the hex.
- Case 36.2 says landing strips are represented by **air landing strip counters**, have maximum squadron capacity **one**, and are treated as airfields except for that capacity.
- These rules support the existing facility registry and capacities. They do **not** specify that a landing strip must use the printed TERRAIN KEY Airfield symbol.
- Consequently, the facility validator no longer infers symbol equivalence from facility type. Setup counters and printed map symbols remain separate evidence layers; no facility overlay is inferred solely from the registry.

## S1 duplicate Map C restoration

S1 PDF 190 was restored and rendered at 300 DPI. A thumbnail visual read initially suggested rotation 0, but programmatic OCR contradicted it:

- Rotation 0 produced no usable LIBYA/EGYPT/Map C/Tobruk/Bardia/Sollum/Siwa/Giarabub terms.
- Rotation 90 detected the title plus Tobruk, Bardia, and Giarabub and substantially more OCR text.

Therefore **rotation 90 is the working S1 Map C orientation**, consistent with S6.10. A provisional lattice extraction found 52 tokens/51 cells, with only 3 OCR-verified cells and 48 large-text tokens. Its fit is approximately x=161.81·column and y=187.70·row at 300 DPI, with columns 4–58 and rows 1–33. This is suitable only for targeted duplicate-printing crops, not for replacing the authoritative working inventory.

## Open issues that block a complete Map C pilot

1. **Coastal city identity:** `C4807` and `C4321` remain probable rather than certain; `C4021` is better cross-checked but its base class and symbol ownership remain ambiguous. Read the S1 rotation-90 duplicate next. Port anchors visible in adjacent sea hexes must not be reassigned to land hexes without evidence.
2. **Remaining dot ownership:** `C3618` and `C4218` dots are on boundaries or have undetermined ownership; their earlier records were removed.
3. **Surface ownership:** `C3419` track interior/edge ownership conflicts across reads, so its record was removed. `C3019` has a possible separate railroad requiring a key comparison.
4. **Base and green-band classification:** `C4108` base fill and its green band remain unresolved; `C1014` base fill and oasis-patch ownership also remain open.
5. **Independent review:** `C4507` and all second-pass confirmations still require independent review before being treated as final.
6. **Multiple surfaces:** `C4218` retains railroad and track records. Runtime `CNAHexState` currently permits only one `surface`; an adapter must not silently discard one.
7. **Sea/coast encoding:** `MAP_TERRAIN_VERIFIED` contains map-key Sea/Coast classes, while runtime `CNAHexState.baseTerrain` currently accepts TEC rows only. No underlying land terrain may be invented for these hexes.
8. **Classifier audit:** the 2,461 classifier-auto-accept records still need stratified independent review by map, class, ratio band, and region before canonical completion.
9. **Inventory boundaries:** the 12 outside-range references prove that OCR rectangles are incomplete. Boundary and holding-box review must precede any final hex total.

## Next actions

1. Use clean S1 rotation-90 duplicate crops for coastal `C4807`/`C4321`/`C4021`, then resolve `C3618`, `C3419`, `C4108`, `C3019`, and `C1014` with direct key comparisons.
2. Record the counter-versus-printed-symbol facility convention explicitly; do not populate facility overlays from registry membership alone.
3. Complete Map C registry-linked location checks and surface connectivity as canonical neighbor lists.
4. Transcribe Map C hexsides and adjacency as canonical undirected edges with explicit directed-side state; derive runtime directions only after geometry validation.
5. Audit existing classifier records in stratified samples and demote unreliable bands to candidates.
6. Complete remaining Map C base terrain, prioritizing rare classes and special hexes over additional bulk Clear auto-acceptance.
7. Scale the validated workflow to other sections only after Map C is feature-complete and independently checked.

## Definition of done for each section

- Every printed hex and holding-box cell is accounted for once, with boundaries independently checked.
- Every hex has a sourced base-terrain decision; no classifier candidate is presented as visually verified.
- Every location, facility, deployment, and supply reference resolves to a valid manifest hex and compatible map symbols or counter-based setup evidence.
- Every printed surface has verified connectivity; multiple surfaces are preserved without lossy runtime conversion.
- Every hexside and adjacency edge is transcribed once with explicit direction/orientation state and reciprocal validation.
- Cross-section connections and duplicate-printing discrepancies are resolved or logged through the SI process.
- Feature coverage is complete for every layer, independent review passes, and generated manifest totals contain no unexplained missing or outside-lattice entries.
