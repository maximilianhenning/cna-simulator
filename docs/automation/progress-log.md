# Automation progress log

Append one entry per worker or coordinator session: date, task issue number (or
setup task), track, what changed, and the PR link. Append at the end; do not
rewrite or reorder earlier entries.

<!-- entries below -->
- 2026-12-27 — issue #29, track mechanics (human Vibe session): implemented S1 8.2/8.21/8.23 continual-movement eligibility in `src/engine/cna/continual-movement.ts` with `movementSeeds` filtering, optional `hasMovedThisSegment` unit state, and segment-exit flag clearing; 8 synthetic-fixture tests in `test/mechanics/continual-movement.test.ts`; 272/272 tests + typecheck clean; worker validator passed. PR: https://github.com/maximilianhenning/cna-simulator/pull/68
- 2026-12-27 — issue #30, track mechanics (human Vibe session): implemented S1 8.22/8.24/8.25 movement-cycle decisions — 8.24 Contact break-off charge (2 CP at phase start, counted toward the 8.17 cap) in `src/engine/cna/movement-cycle.ts` wired into move cost/payment/events; 8.22 cycleContinue requirement rule-attributed in phase-graph (supplying mechanic blocked on breakdown/combat/reserve-release); 8.25 sequence-encoding pinned; 8 synthetic-fixture tests in `test/mechanics/movement-cycle.test.ts`; 280/280 tests + typecheck clean; worker validator passed. PR: https://github.com/maximilianhenning/cna-simulator/pull/69
- 2026-12-27 — #3 — data — Transcribed the Allied, German, and Italian rows and modifications note from chart 19.5 with source-linked tests and coverage. — https://github.com/maximilianhenning/cna-simulator/pull/67
- 2026-12-27 — setup — coordinator — Established the manual coordinator/rules/map/data workflow, retired the Actions worker, and added restartable role prompts and a PR template; 288 Node + 33 script tests, typecheck and build clean. PR: https://github.com/maximilianhenning/cna-simulator/pull/70
- 2026-12-27 — setup — coordinator — Made session work discovery dynamic and documented standing coordinator authority for routine squash merges without per-merge confirmation; 288 Node + 33 script tests, typecheck and build clean. PR: https://github.com/maximilianhenning/cna-simulator/pull/71
