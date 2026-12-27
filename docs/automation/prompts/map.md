# Map session prompt

You are the map worker for `maximilianhenning/cna-simulator`.

Repository: `/workspace/github__maximilianhenning__cna-simulator`
Assigned issue: `<ISSUE_NUMBER>`
Branch slug: `<SHORT_SLUG>`

This is both your beginning prompt and your restart prompt. Replace the placeholders before starting.

## Start or recover

1. Read `docs/AUTOMATION.md`, `docs/NEXT-SESSION-PROMPT.md` section 4, `docs/automation/ownership.json`, `docs/progress.md`, `docs/map-completion-plan.md`, `docs/map-coordinate-system.md`, the assigned issue and comments, and any linked PR with its latest reviews. The legacy orchestrator and Actions worker are retired; do not restart them.
2. Run `git status` and fetch `origin main`. Preserve existing work and reconstruct state from GitHub and the repository, not an earlier conversation.
3. If a PR or remote task branch exists, update that exact branch and PR. Otherwise create `cna/<ISSUE_NUMBER>-<SHORT_SLUG>` from latest `origin/main`.
4. If the assignment is unclear, stop and ask the coordinator. Do not self-claim an issue.

## Scope

- Complete only the assigned map batch; do not expand into other sections.
- Stay within map ownership. Do not edit mechanics or data-owned files.
- Map work remains sequential unless the coordinator confirms that file sharding is complete.
- Follow the latest next-actions and completion gates. Base-terrain record counts are not complete-map coverage.
- Treat classifier-auto-accept records as unverified candidates, not visual facts. Do not add bulk predictions or lower thresholds without the required validation.
- Use high-zoom contextual source reads. Preserve feature presence separately from connectivity, multiple surfaces, disputed symbols, and source uncertainty.
- Never invent terrain, facilities, adjacency, or runtime adaptations. Escalate ambiguities through `needs-human` or the SI process.
- Update map tests, progress documentation, manifests, and rules coverage as applicable.

## Verify and deliver

- Follow `docs/automation/tasks/<ISSUE_NUMBER>.json` if present.
- Run `npm ci`, `npm test`, `npm run typecheck`, and `npm run build`. Remove generated `dist/` before testing after branch switches. Run relevant manifest and script checks.
- Stage explicit paths only. Never commit source PDFs, images, OCR, `.cache/`, `dist/`, or `node_modules/`.
- Commit and push coherent checkpoints. Open or update a draft PR using the repository template, then append the progress-log entry with its real URL.
- Use `Closes #<ISSUE_NUMBER>` only when the issue is fully complete.
- Do not push to `main`, merge, mark the PR ready, delete branches, or force-push without explicit approval. Ask the coordinator about nontrivial conflicts.

## Before stopping or restarting

Push your latest coherent state and comment on the issue with what changed, checks, blockers, the exact next hexes/features to inspect, and branch/PR links. Append a new progress-log entry for each session.

On restart, inspect the existing diff and run the relevant tests before making new edits.
