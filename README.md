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
```

`npm test` builds the project and runs the Node test suite. At the current handoff, these checks cover the generic engine, synthetic autonomous/batch runs, and the isolated scenario helpers; they do not demonstrate full-campaign correctness. When the local source cache is present, `npm run verify:sources` also verifies all cached source PDFs, page images, and OCR outputs against the tracked hash manifest.

## Manual coordination

Work is assigned through GitHub issues by a coordinator Vibe session and completed by rules, map, and data workers on short-lived issue branches. The legacy orchestrator and Actions worker are retired. Every session must read [the manual coordination rules](docs/AUTOMATION.md) and its assigned role prompt before starting.

## Documentation

- [Manual coordination and worker rules](docs/AUTOMATION.md)
- Session prompts: [coordinator](docs/automation/prompts/coordinator.md), [rules](docs/automation/prompts/rules.md), [map](docs/automation/prompts/map.md), [data](docs/automation/prompts/data.md)
- [Source registry and access limitations](docs/sources.md)
- [Reusable local source cache](docs/source-cache.md)
- [Rules coverage and validation gates](docs/rules-coverage.md)
- [Source ambiguities and project rulings](docs/source-issues.md)
- [Engine architecture and current boundaries](docs/architecture.md)
- [Autonomous batch metrics and limitations](docs/balance-reporting.md)
- [Map coordinate system and transcription conventions](docs/map-coordinate-system.md)
- [Map completion plan and current manifest](docs/map-completion-plan.md)
- [Progress and resume state](docs/progress.md)
- [Self-contained continuation prompt for new sessions](docs/NEXT-SESSION-PROMPT.md)

The user-supplied S1/S2 documents, the complete S4 addenda, and the ten split component scans (S6) from the spigames.net downloads page all have a reusable local OCR cache with a tracked integrity manifest. The cache is local and does not survive sandbox wipes; `npm run cache:rebuild` restores and re-verifies everything from the tracked manifest and URLs (see [source-cache.md](docs/source-cache.md#disaster-recovery-rebuilding-the-whole-cache-in-a-fresh-sandbox)). Canonical completion still requires visual transcription of the complete components and remains subject to the documented S5 later-errata limitation (waived by user decision SI-013 on 2026-12-25). See [Authoritative-access status](docs/sources.md#authoritative-access-status). Missing official mechanics will not be replaced with invented rules or a reduced scenario.
