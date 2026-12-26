#!/usr/bin/env bash
# Seeds the cna-simulator task board: labels and starter issues. Idempotent.
# Run locally with gh authenticated: bash scripts/seed_task_board.sh
set -euo pipefail

REPO="${CNA_REPO:-maximilianhenning/cna-simulator}"

LABELS=(
  "track/map:0E8A16"
  "track/data:0E8A16"
  "track/mechanics:0E8A16"
  "track/cli:0E8A16"
  "track/ai:0E8A16"
  "status/ready:1D76DB"
  "status/in-flight:FBCA04"
  "status/blocked:D93F0B"
  "needs-human:B60205"
  "priority/high:D93F0B"
  "priority/normal:0E8A16"
  "priority/low:C5DEF5"
)

existing_labels=$(gh api "repos/$REPO/labels?per_page=100" --jq '.[].name')
for entry in "${LABELS[@]}"; do
  name="${entry%%:*}"
  color="${entry##*:}"
  if grep -qxF "$name" <<<"$existing_labels"; then
    echo "label exists: $name"
  else
    gh api "repos/$REPO/labels" --method POST -f name="$name" -f color="$color" --silent
    echo "created label: $name"
  fi
done

create_issue() {
  local title="$1" body="$2"
  shift 2
  if gh issue list --repo "$REPO" --state all --search "$title" --json title --jq '.[].title' | grep -qxF "$title"; then
    echo "issue exists: $title"
    return
  fi
  local body_file
  body_file=$(mktemp)
  printf '%s\n' "$body" >"$body_file"
  gh issue create --repo "$REPO" --title "$title" --body-file "$body_file" "$@"
  rm -f "$body_file"
}

create_issue \
  "Transcribe S1 combat CRT charts (barrage, anti-armor, close assault)" \
  "Source: S1 PDF 97 ff. (combat charts), cross-checked against S6 duplicate printings where present.

Acceptance criteria:
- New data module under src/scenario/charts/ with every chart row transcribed, each row carrying its source case/chart identifier and PDF page.
- Visual verification against the page images for every die range, column shift, and identifier (OCR is untrusted).
- Tests in test/charts/ covering every row plus boundary values; official examples as golden tests.
- Case-level entries in docs/rules-coverage.md; entry in docs/automation/progress-log.md.
- Read docs/AUTOMATION.md before starting; stay inside track/data ownership." \
  --label "track/data" --label "status/ready" --label "priority/high"

create_issue \
  "M0: CNA state model and RulesModule skeleton" \
  "Mechanics milestone M0 from the automation plan.

Acceptance criteria:
- CNAState extends EngineState plus unit/formation/hex-occupancy types in new modules under src/scenario/mechanics/ or src/engine/.
- RulesModule interface shape implemented; createInitialState assembles only what current canonical data supports and throws a loud missing-data error naming exactly what is absent (never invented values).
- validateState invariants for the defined state; referee and player views.
- Synthetic fixtures labeled synthetic; case-level entries in docs/rules-coverage.md; docs/mechanics-progress.md updated.
- Read docs/AUTOMATION.md before starting; stay inside track/mechanics ownership." \
  --label "track/mechanics" --label "status/ready" --label "priority/high"

create_issue \
  "Map C: visual verification of column 06+ terrain hexes" \
  "Continue the map-terrain dataset per docs/progress.md next actions: rough and salt-marsh first (weakest classifier classes), then column 06+ and the Tobruk coast (columns 44-52). Use .cache/cna-sources/grid/C-classified.json to prioritize low-confidence hexes.

Acceptance criteria:
- High-zoom contextual crops (±160px, 3x upscale); never record terrain from tight label-centered crops alone.
- New hexes added to src/scenario/map-terrain.ts with verification method and source per record; test/map-terrain.test.ts counts/anchors updated.
- docs/progress.md and docs/map-coordinate-system.md updated; entry in docs/automation/progress-log.md.
- Note: runs sequentially (max_workers 1 for map) until map-terrain.ts is sharded per docs/AUTOMATION.md." \
  --label "track/map" --label "status/ready" --label "priority/normal"

echo "Task board seed complete."
