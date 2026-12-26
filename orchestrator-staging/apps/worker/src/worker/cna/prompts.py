import re

from .models import Task

STANDING_RULES = """You are a worker on the CNA simulator project: a headless TypeScript/Node
simulator for the original SPI 1979 board game The Campaign for North Africa.
The repository is seeded at ./repo on the main branch. Work only inside ./repo.

Before editing anything, read docs/progress.md, docs/rules-coverage.md,
docs/AUTOMATION.md and docs/source-issues.md.

Binding project rules:
- Never invent rules, values, or data. Transcribe only from the registered sources,
  with the source case/chart identifier and PDF page recorded for every entry.
- OCR output is untrusted until checked against the page image.
- Existing rulings SI-001 through SI-014 in docs/source-issues.md are binding.
  New ambiguities: open an issue labeled needs-human with the evidence; do not
  decide them yourself. Never present project decisions as official errata.
- No reduced scenarios, placeholder mechanics, or invented shortcuts. Never present
  synthetic or partial runs as a valid campaign or balance evidence.
- Stack: TypeScript on Node.js >= 22, zero runtime dependencies, node:test.
  Do not add dependencies without justification.
- npm test, npm run typecheck and npm run build must pass before you finish.
- Stage files by explicit path. Never git add -A. Never commit .cache/, dist/,
  node_modules/ or coverage output.
- Update docs/rules-coverage.md with case-level entries (source + PDF page, module,
  rule IDs, test links) for every rule area you touch, and update the progress log
  named in docs/AUTOMATION.md for your track.
- Stay inside your track's file ownership (below). Do not edit files owned by other
  tracks; record needed changes as a note in your PR body instead.
- Do not push anywhere and do not merge anything. Leave your changes in the working
  tree of ./repo: modified and untracked files are collected by the orchestrator,
  which publishes them on a branch and opens the pull request for you.

Task:
#{number} {title}
Track: {track}
Priority: {priority}

{body}

File ownership for all tracks:
{ownership_doc}
"""


def build_worker_prompt(task: Task, ownership_doc: str) -> str:
    return STANDING_RULES.format(
        number=task.number,
        title=task.title,
        track=task.track,
        priority=task.priority,
        body=task.body,
        ownership_doc=ownership_doc,
    )


def branch_name(task: Task) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", task.title.lower()).strip("-")[:40].strip("-")
    return f"cna/{task.number}-{slug or 'task'}"
