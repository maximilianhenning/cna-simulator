# Documentation index

Quick reference for all project documentation. Read this first, then only the
docs relevant to your current task.

## Autonomous workflow

The project runs on the **cna-orchestrator** (Mistral Studio) — a scheduled
autonomous system that claims issues, spawns sandboxed agents, and auto-merges
PRs. See [`AUTOMATION.md`](AUTOMATION.md) for the full description, schedules,
safety properties, and the manual fallback model. Orchestrator source code lives
in `maximilianhenning/cna-simulator-orchestrator`.

## Start here

| Doc | Purpose | Owner |
|-----|---------|-------|
| [`AUTOMATION.md`](AUTOMATION.md) | Coordination contract: roles, task board, labels, merge authority, engineering rules | Shared |
| [`scope-baseline.md`](scope-baseline.md) | Generated human report for the authoritative project scope | Scope |
| [`scope-baseline.json`](scope-baseline.json) | Structured packages, dependencies, sources, status, and completion evidence | Scope |
| [`scope-overrides.json`](scope-overrides.json) | Curated mappings and evidence-backed package overrides | Scope |
| [`automation/ownership.json`](automation/ownership.json) | Machine-readable file ownership map | Shared |
| [`automation/roles.md`](automation/roles.md) | Legacy manual-worker role prompts (superseded by the orchestrator) | Shared |

The baseline covers all 65 rule sections, eight validation gates, maps, OA/setup,
CLI, AI, replay, and full-campaign validation. Detail is evidence-backed rather
than invented: unsupported future work remains `awaiting-source` or
`awaiting-decomposition`. The JSON and its tracked inputs are authoritative; the
Markdown report is generated and must not be hand-edited. Run `npm run scope:build`
after structured data changes and `npm run scope:validate` to verify both outputs.

## Progress and resume state

| Doc | Purpose | Owner |
|-----|---------|-------|
| [`progress.md`](progress.md) | Map terrain progress, classifier findings, next actions, open questions | Map |
| [`mechanics-progress.md`](mechanics-progress.md) | Mechanics implementation log and current state | Mechanics |
| [`automation/progress-log-map.md`](automation/progress-log-map.md) | Append-only map track session log | Map |
| [`automation/progress-log-data.md`](automation/progress-log-data.md) | Append-only data track session log | Data |
| [`automation/progress-log-mechanics.md`](automation/progress-log-mechanics.md) | Append-only mechanics track session log | Mechanics |
| [`automation/progress-log.md`](automation/progress-log.md) | Coordinator/setup entries only (not for track workers) | Shared |

## Technical reference

| Doc | Purpose | Owner |
|-----|---------|-------|
| [`architecture.md`](architecture.md) | Engine architecture and design boundaries | Mechanics |
| [`map-coordinate-system.md`](map-coordinate-system.md) | Hex grid geometry, classifier methodology, pilot findings | Map |
| [`rules-coverage.md`](rules-coverage.md) | Case-level rules coverage matrix (binding) | Shared |
| [`balance-reporting.md`](balance-reporting.md) | Batch metrics and statistical caveats | Mechanics |

## Sources

| Doc | Purpose | Owner |
|-----|---------|-------|
| [`sources.md`](sources.md) | Source registry, access status, cache management | Data |
| [`source-issues.md`](source-issues.md) | SI-xxx ambiguity log and project rulings (binding) | Shared |
| [`source-cache-manifest.json`](source-cache-manifest.json) | Pinned SHA-256 hashes for all cached sources | Data |

## Session continuity

| Doc | Purpose | Owner |
|-----|---------|-------|
| [`NEXT-SESSION-PROMPT.md`](NEXT-SESSION-PROMPT.md) | Binding engineering rules (section 4) and project context for fresh sessions | Shared |

## Machine-readable automation

| Path | Purpose |
|------|---------|
| [`automation/ownership.json`](automation/ownership.json) | File ownership by track |
| [`scope-baseline.json`](scope-baseline.json) | Authoritative structured scope packages and evidence |
| [`scope-overrides.json`](scope-overrides.json) | Curated scope mappings and package overrides |
| [`scope-legacy-issues.json`](scope-legacy-issues.json) | Public issue snapshot used for deterministic legacy reconciliation |
| [`automation/progress-log.md`](automation/progress-log.md) | Coordinator/setup log entries only |
