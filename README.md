# CNA Simulator

A typed TypeScript/Node project intended to become a headless simulator for the original SPI 1979 *The Campaign for North Africa: The Desert War 1940–43* overall campaign.

> **Current status: incomplete.** The official campaign is not playable. The repository contains a tested generic deterministic engine, synthetic-tested autonomous/batch infrastructure, and source-attributed CNA data/helper fragments, but not the complete map, order of battle, phase engine, land/air/logistics mechanics, CLI, canonical CNA AI policies, or full-campaign validation. No partial or synthetic run is represented as a valid campaign result or balance evidence.

## Quick start

Requirements: Node.js 22 or newer.

```sh
npm ci
npm test
npm run typecheck
npm run build
npm run scope:validate
```

`npm test` builds the project and runs the Node test suite. At the current handoff, these checks cover the generic engine, synthetic autonomous/batch runs, and the isolated scenario helpers; they do not demonstrate full-campaign correctness. When the local source cache is present, `npm run verify:sources` also verifies all cached source PDFs, page images, and OCR outputs against the tracked hash manifest.

## Automation

Work is claimed from the GitHub issue board by the **cna-orchestrator** (Mistral
Studio), which runs autonomously on a 30-minute schedule: it claims `status/ready`
issues, spawns sandboxed workers, opens PRs, runs pre-merge review, and auto-merges
on green CI. A second workflow, **cna-issuer**, reconciles GitHub issues with the
structured scope baseline daily. See [the automation and board rules](docs/AUTOMATION.md) for the full
workflow, label conventions, and ownership rules. Manual Vibe sessions can still
claim issues and open PRs using the same conventions as a fallback.

## Documentation

- [Authoritative scope baseline](docs/scope-baseline.md) and [structured scope ledger](docs/scope-baseline.json)
- [Automation, board, and ownership rules](docs/AUTOMATION.md)
- [Documentation index](docs/README.md)
- [Source registry and access limitations](docs/sources.md)
- [Rules coverage and validation gates](docs/rules-coverage.md)
- [Source ambiguities and project rulings](docs/source-issues.md)
- [Engine architecture and current boundaries](docs/architecture.md)
- [Autonomous batch metrics and limitations](docs/balance-reporting.md)
- [Map coordinate system and transcription conventions](docs/map-coordinate-system.md)
- [Progress and resume state](docs/progress.md)
- [Self-contained continuation prompt for new sessions](docs/NEXT-SESSION-PROMPT.md)

The scope baseline covers all 65 rule sections, eight validation gates, maps,
OA/setup, CLI, AI, replay, and full-campaign validation. It is detailed only where
current repository evidence supports detailed packages; unsupported future detail
remains explicitly `awaiting-source` or `awaiting-decomposition`. It is not a full
rulebook transcription. Future data PRs must update the structured inputs and
regenerate the baseline with `npm run scope:build` rather than adding prose-only
scope claims.

The user-supplied S1/S2 documents, the complete S4 addenda, and the ten split component scans (S6) from the spigames.net downloads page have a reusable local OCR cache with a tracked integrity manifest (`docs/source-cache-manifest.json`). The cache is local and does not survive sandbox wipes; `npm run cache:rebuild` restores and re-verifies everything from the tracked manifest and URLs (see [sources.md](docs/sources.md)). Canonical completion still requires visual transcription of the complete components and remains subject to the documented S5 later-errata limitation (waived by user decision SI-013 on 2026-12-25). See [Authoritative-access status](docs/sources.md#authoritative-access-status). Missing official mechanics will not be replaced with invented rules or a reduced scenario.
