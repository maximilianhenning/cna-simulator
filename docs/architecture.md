# Architecture

## Status boundary

This document describes the infrastructure that exists now, not a completed CNA rules engine. `src/engine/*` is generic and tested with an explicitly synthetic rules module. `src/scenario/*` contains source-linked data and pure helpers. There is not yet a `RulesModule` for the official CNA campaign, so no official initial state can currently be advanced through the campaign sequence.

## Rules-module boundary

`RulesModule<S>` in `src/engine/engine.ts` defines the intended separation between pure rules and infrastructure:

- `createInitialState(seed)` constructs the official setup.
- `listLegalActions(state)` is the single legal-action source for human and AI play.
- `applyAction(state, action, context)` validates and applies one already-generated action.
- `validateState(state)` adds module-specific invariants to the base engine checks.
- `getPlayerView(state, viewer)` defines referee and player-specific views.

The engine owns action lookup, revision increments, random draws, event sealing, and atomic commits. A failed rule application does not commit partial state, RNG consumption, or events. A future CNA module must implement the complete decision space; the generic interface itself supplies no CNA mechanics.

## State and actions

`EngineState` tracks turn, Operations Stage, phase, active actor, pending decisions, revision, status, and result. Base invariants constrain campaign positions to Game-Turns 1–111 and require a consistent terminal result. CNA-specific map, unit, supply, air, naval, and victory state remains to be defined.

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

## CNA scenario fragments

Existing modules transcribe selected campaign/victory data, convoy capacity, capability costs, cohesion helpers, initiative, weather, terrain-chart rows, initial deployment/support/facilities, and three omitted Italian OA sheets. The combined sequence registry records 64 source-linked nodes, but it is data rather than an executable phase graph. These fragments do not constitute an official setup or playable scenario.

## Required canonical additions

The complete implementation still needs a data-driven official map and OA/setup, executable phase graph, all land/air/naval/logistics actions and transitions, CNA-specific invariants and views, CLI inspection/control, checkpointed autonomous policies, full-campaign reporting, and integration/replay/soak tests. Those additions must remain separate from this generic infrastructure and must not introduce canonical shortcuts or AI-only exemptions.
