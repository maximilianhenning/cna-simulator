from .board import is_claimable
from .models import DeferredTask, Task

PRIORITY_ORDER = {"high": 0, "normal": 1, "low": 2}


def claim_tasks(
    tasks: list[Task], closed_issue_numbers: set[int], max_workers: int
) -> tuple[list[Task], list[DeferredTask]]:
    claimed: list[Task] = []
    deferred: list[DeferredTask] = []
    for task in tasks:
        if not is_claimable(task):
            deferred.append(
                DeferredTask(
                    number=task.number,
                    reason="not ready, in flight, blocked, or needs human",
                )
            )
            continue
        open_dependencies = [
            number for number in task.dependencies if number not in closed_issue_numbers
        ]
        if open_dependencies:
            deferred.append(
                DeferredTask(
                    number=task.number,
                    reason=f"open dependencies: {open_dependencies}",
                )
            )
            continue
        claimed.append(task)
    claimed.sort(key=lambda task: (PRIORITY_ORDER.get(task.priority, 1), task.number))
    selected = claimed[:max_workers]
    deferred.extend(
        DeferredTask(number=task.number, reason="over concurrency cap")
        for task in claimed[max_workers:]
    )
    return selected, deferred
