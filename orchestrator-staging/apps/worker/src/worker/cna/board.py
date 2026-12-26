import re

from .models import BoardSnapshot, Task

TRACK_PREFIX = "track/"
PRIORITY_PREFIX = "priority/"
DEPENDS_PREFIX = "depends/"
REQUIRED_STATUS = "status/ready"
EXCLUDED_LABELS = {"status/in-flight", "status/blocked", "needs-human"}
DEPENDS_BODY_PATTERN = re.compile(r"depends-on:\s*#(\d+)")


def parse_issue(raw: dict) -> Task | None:
    labels = [
        label["name"] if isinstance(label, dict) else str(label)
        for label in raw.get("labels", [])
    ]
    tracks = [
        label[len(TRACK_PREFIX):] for label in labels if label.startswith(TRACK_PREFIX)
    ]
    if not tracks:
        return None
    priorities = [
        label[len(PRIORITY_PREFIX):]
        for label in labels
        if label.startswith(PRIORITY_PREFIX)
    ]
    dependencies = {
        int(label[len(DEPENDS_PREFIX):])
        for label in labels
        if label.startswith(DEPENDS_PREFIX) and label[len(DEPENDS_PREFIX):].isdigit()
    }
    body = raw.get("body") or ""
    dependencies.update(int(match) for match in DEPENDS_BODY_PATTERN.findall(body))
    return Task(
        number=raw["number"],
        title=raw.get("title", ""),
        body=body,
        track=tracks[0],
        priority=priorities[0] if priorities else "normal",
        dependencies=sorted(dependencies),
        labels=labels,
    )


def is_claimable(task: Task) -> bool:
    if REQUIRED_STATUS not in task.labels:
        return False
    return not any(label in EXCLUDED_LABELS for label in task.labels)


def demo_snapshot() -> BoardSnapshot:
    return BoardSnapshot(
        tasks=[
            Task(
                number=901,
                title="Synthetic demo task: add a docs note",
                body="Synthetic fixture for local test runs only. Not a real task.",
                track="data",
                priority="high",
                labels=["track/data", "status/ready", "priority/high"],
            ),
            Task(
                number=902,
                title="Synthetic demo task with an open dependency",
                body="Synthetic fixture for local test runs only.",
                track="mechanics",
                dependencies=[901],
                labels=["track/mechanics", "status/ready", "depends/901"],
            ),
            Task(
                number=903,
                title="Synthetic demo task already in flight",
                body="Synthetic fixture for local test runs only.",
                track="map",
                labels=["track/map", "status/ready", "status/in-flight"],
            ),
        ],
        closed_issue_numbers=set(),
        ownership={
            "data": ["docs/"],
            "mechanics": ["src/"],
            "map": ["src/scenario/map-terrain.ts"],
        },
        ownership_doc="Synthetic ownership document for local test runs only.",
    )
