# Architecture

## Status boundary

This document describes the infrastructure that exists now, not a completed CNA rules engine. `src/engine/*` and `src/ai/*` are generic and tested with explicitly synthetic rules modules. `src/scenario/*` contains source-linked data and pure helpers. A first CNA `RulesModule` exists (`src/engine/cna/`, `CnaModule`): it implements the CNA state model, an executable phase graph over the 64-node sequence, and the initiative/weather/turn-advance mechanics, with loud missing-data and unimplemented-mechanic errors for everything else. The official Section 60 setup remains blocked on named missing canonical data (`CNA_SETUP_BLOCKERS`), so no official initial state can yet be advanced through the full campaign sequence; see [mechanics-progress.md](mechanics-progress.md).

## Rules-module boundary

`RulesModule<S>` in `src/engine/engine.ts` defines the intended separation between pure rules and infrastructure:

- `createInitialState(seed)` constructs the official setup.
- `listLegalActions(state)` is the single legal-action source for human and AI play.
- `applyAction(state, action, context)` validates and applies one already-generated action.
- `validateState(state)` adds module-specific invariants to the base engine checks.
- `getPlayerView(state, viewer)` defines referee and player-specific views.

The engine owns action lookup, revision increments, random draws, event sealing, and atomic commits. A failed rule application does not commit partial state, RNG consumption, or events. A future CNA module must implement the complete decision space; the generic interface itself supplies no CNA mechanics.

## State and actions

`EngineState` tracks turn, Operations Stage, phase, active actor, pending decisions, revision, status, and result. Base invariants constrain campaign positions to Game-Turns 1–111 and require a consistent terminal result. `CNAState` (src/engine/cna/state.ts) now defines the CNA-specific cursor, initiative/weather, flag, unit, and formation state with module invariants; map, supply, air, naval, and victory state remains to be defined.

Actions contain a rule ID, type, actor, and JSON payload. Their IDs are SHA-256 hashes of canonical semantics. Legal actions are sorted by ID and may be applied only by an ID regenerated from the current state, giving human and automated callers the same validation path. Canonical JSON sorts object keys, preserves array order, rejects non-JSON values and non-finite numbers, and normalizes negative zero.

## Deterministic randomness and events

`SeededRandom` uses a SHA-256 counter construction keyed by seed and draw count, with rejection sampling for unbiased bounded integers. Its complete state is `{ seed, drawCount }`; no wall clock or ambient randomness is used.

Every applied action appends an `action.applied` event. Random draws and module-emitted rule events are recorded between that event and the resulting `state.transition` event. Events form a SHA-256 hash chain with sequence numbers and previous hashes. Rule IDs and action IDs connect events to the rules-coverage matrix and action history.

## Persistence and replay

Save format `cna-simulator-save`, version 1, contains:

- initial and current state;
- initial and current RNG state;
- the complete action and event histories;
- scenario/rules versions, seed, and state hashes.

Validation checks canonical action IDs, event-chain integrity, RNG state, hashes, base invariants, and—when a module is supplied—module identity and invariants. Loading through `loadEngine` also replays every recorded action from the official initial state and compares actions, events, final state, and final RNG state. Any mismatch raises a divergence error. Direct checkpoint restoration is available at the lower-level engine API, but canonical save loading uses replay verification.

## Generic autonomous and batch infrastructure

`src/ai/policies.ts` defines policies that select an ID from the same legal-action list used by human play. The random-legal policy deterministically hashes the game seed and current state hash into a separate policy RNG; it does not consume the rules engine's random stream. The lexical policy is a deterministic generic baseline, not a CNA heuristic. Applied actions remain in the ordinary replay history.

`src/ai/runner.ts` executes a policy until the rules module concludes or an explicit limit/stall occurs. Action limits, absent legal actions, repeated illegal selections, consecutive passes, and policy exceptions produce `unfinished`, never a win, loss, or draw. Reports include applied and illegal actions, stalls, pass counts, non-infrastructure rule-event counts, RNG draws, final state, and final state hash.

`src/ai/batch.ts` preserves per-seed reports and requires code revision, command, rules-coverage status, limitations, seeds, policies, and limits. Side wins and losses, draws, and unfinished games are distinct. Wilson 95% side-win and draw intervals use concluded games as their denominator; unfinished rate uses all seeds, and win-rate intervals are null when no game concluded. `src/ai/statistics.ts` implements and tests that interval independently. Current batch tests are synthetic infrastructure checks, not CNA self-play or balance evidence. See [balance-reporting.md](balance-reporting.md).

## CNA scenario fragments

Existing modules transcribe selected campaign/victory data, convoy capacity, capability costs, cohesion helpers, initiative, weather, terrain-chart rows, initial deployment/support/facilities, and three omitted Italian OA sheets. The combined sequence registry records 64 source-linked nodes, but it is data rather than an executable phase graph. These fragments do not constitute an official setup or playable scenario.

## Required canonical additions

The complete implementation still needs a data-driven official map and OA/setup, executable phase graph, all land/air/naval/logistics actions and transitions, CNA-specific invariants and views, CLI inspection/control, canonical side-specific CNA policies, campaign-specific victory/supply/loss metrics on top of the generic batch runner, and full-campaign integration/replay/soak tests. Those additions must remain separate from this generic infrastructure and must not introduce canonical shortcuts or AI-only exemptions.
