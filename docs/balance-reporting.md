# Autonomous batch reporting

## Status boundary

The reporting code in `src/ai/*` is generic infrastructure tested with synthetic rules modules. It has not run the official CNA campaign, and no current result is evidence about CNA balance. A canonical report requires a complete CNA `RulesModule`, canonical side-specific policies, complete rules coverage, and full-campaign validation.

## Outcomes and limits

Each per-seed run is either `concluded` or `unfinished`:

- `concluded` means the rules module produced a valid terminal result. The winner is Axis, Commonwealth, or draw.
- `unfinished` means no terminal result was reached. Reasons are `action-limit`, `no-legal-actions`, `illegal-action-limit`, `pass-limit`, or `policy-error`.
- An action limit, policy stall, missing legal action, or repeated pass is never converted into a draw, victory, or successful full-game validation.
- Illegal-action attempts, policy stalls, consecutive passes, applied actions, random draws, and non-infrastructure rule-event counts remain visible even when a policy recovers and the game later concludes.

Engine rule-application failures are not swallowed as policy limitations. Policy selection uses the same legal-action IDs and application path as human play.

## Sample denominators and uncertainty

Batch reports contain all seeds and all per-seed final states. Counts are reported separately as side wins, side losses, draws, and unfinished games.

- Axis and Commonwealth win rates and draw rate use **concluded games only** as their denominator.
- Unfinished rate uses **all seeds** as its denominator.
- Intervals are two-sided Wilson score intervals at 95% confidence. They describe sampling uncertainty for the recorded policy/sample, not rules correctness or policy strength.
- Win-rate intervals are `null` when no game concluded; this is preferable to displaying a misleading 0% or 100% rate.
- Small samples and weak or repetitive policies must not be used to claim that the official game is balanced or unbalanced.

## Provenance and reproducibility

Every batch report requires:

- scenario and rules versions;
- code revision and the command used;
- rules-coverage status and explicit limitations;
- unique seeds, policy IDs, and action/pass/illegal-selection limits;
- per-seed outcomes, final states, action counts, and final state hashes;
- aggregate actions, illegal attempts, stalls, random draws, maximum turn, and maximum actions in one run.

The random-legal policy is deterministic from the game seed and current state hash and uses a policy-specific random stream separate from the engine's rules RNG. The lexical policy is only a generic deterministic baseline, not a CNA heuristic. Replaying a save verifies the recorded rules actions, events, state, and engine RNG; reproducing autonomous choices additionally requires the same policy implementation, seed, and code revision.

## Required canonical CNA additions

A full-campaign balance report must additionally include campaign length in turns and actions, victory-point progression, losses by side and unit category, supply failures and other significant rule events, final-state summaries, and complete rules coverage. It must distinguish engine correctness from policy strength and report repeated passing, invalid actions, avoidance of major systems, and other policy limitations. No official rule or value may be changed to improve balance; experimental variants must be separately named, disabled by default, and labeled non-canonical.
