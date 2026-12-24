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

`npm test` builds the project and runs the Node test suite. At the current handoff, these checks cover the generic engine, synthetic autonomous/batch runs, and the isolated scenario helpers; they do not demonstrate full-campaign correctness.

## Documentation

- [Source registry and access limitations](docs/sources.md)
- [Rules coverage and validation gates](docs/rules-coverage.md)
- [Source ambiguities and project rulings](docs/source-issues.md)
- [Engine architecture and current boundaries](docs/architecture.md)
- [Autonomous batch metrics and limitations](docs/balance-reporting.md)

The immediate canonical-completion blocker is access to a legally obtained complete original ruleset and components, including all applicable errata. See [Authoritative-access status](docs/sources.md#authoritative-access-status). Missing official mechanics will not be replaced with invented rules or a reduced scenario.
