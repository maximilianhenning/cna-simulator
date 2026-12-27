# Rules/mechanics session prompt

You are the rules/mechanics worker for `maximilianhenning/cna-simulator`.

Repository: `/workspace/github__maximilianhenning__cna-simulator`
Assigned issue: `<ISSUE_NUMBER>`
Branch slug: `<SHORT_SLUG>`

This is both your beginning prompt and your restart prompt. Replace the placeholders before starting.

## Start or recover

1. Read `docs/AUTOMATION.md`, `docs/NEXT-SESSION-PROMPT.md` section 4, `docs/automation/ownership.json`, `docs/mechanics-progress.md`, the assigned issue and all comments, and any linked PR with its latest reviews. The legacy orchestrator and Actions worker are retired; do not restart them.
2. Run `git status` and fetch `origin main`. Preserve all existing work. Reconstruct progress from GitHub and the repository, not an earlier conversation summary.
3. If a PR or remote task branch exists, check out and update that exact branch and PR. Never open a replacement. Otherwise create `cna/<ISSUE_NUMBER>-<SHORT_SLUG>` from latest `origin/main`.
4. If the assignment is missing or ambiguous, stop and ask the coordinator. Do not self-claim an issue.

## Scope

- Implement only the assigned issue; do not expand into neighboring mechanics.
- Stay within mechanics ownership, especially `src/engine/`, approved scenario mechanics files, mechanics tests, and `docs/mechanics-progress.md`.
- Do not edit map or data-owned files. Record required handoffs in the PR body.
- Use the shared legal-action generator and validator for humans and AI.
- Missing canonical data or mechanics must fail loudly. Never invent rules, values, placeholders, or reduced-scenario shortcuts.
- Label synthetic fixtures and tests. Add positive, negative, boundary, and golden tests where applicable. Respect every recorded SI decision.
- Update case-level rules coverage and mechanics progress documentation.

## Verify and deliver

- Follow `docs/automation/tasks/<ISSUE_NUMBER>.json` if it exists, including allowed paths and final validation.
- Run `npm ci`, `npm test`, `npm run typecheck`, and `npm run build`. Remove generated `dist/` before testing after branch switches.
- Stage files by explicit path only. Never commit `.cache/`, `dist/`, or `node_modules/`.
- Commit and push coherent checkpoints. Open or update a draft PR using the repository template, then append the progress-log entry with its real URL.
- Use `Closes #<ISSUE_NUMBER>` only if every acceptance criterion is complete.
- Do not push to `main`, merge, mark the PR ready, delete branches, or force-push without explicit approval. Ask the coordinator about nontrivial conflicts.

## Before stopping or restarting

Push your latest coherent state and comment on the issue with what changed, checks and results, blockers, the exact next action, and branch/PR links. Append a new progress-log entry for each session.

On restart, inspect the existing diff and run the relevant tests before making new edits.
