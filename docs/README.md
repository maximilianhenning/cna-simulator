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
| [`automation/ownership.json`](automation/ownership.json) | Machine-readable file ownership map | Shared |
| [`automation/roles.md`](automation/roles.md) | Legacy manual-worker role prompts (superseded by the orchestrator) | Shared |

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
| [`automation/tasks/<issue>.json`](automation/tasks/) | Legacy per-issue task policies (no longer read by the orchestrator) |
| [`automation/progress-log.md`](automation/progress-log.md) | Coordinator/setup log entries only |
