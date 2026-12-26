from pydantic import BaseModel


class Task(BaseModel):
    number: int
    title: str
    body: str = ""
    track: str
    priority: str = "normal"
    dependencies: list[int] = []
    labels: list[str] = []


class BoardSnapshot(BaseModel):
    tasks: list[Task]
    closed_issue_numbers: set[int]
    ownership: dict[str, list[str]]
    ownership_doc: str = ""


class DeferredTask(BaseModel):
    number: int
    reason: str


class WorkerChanges(BaseModel):
    files: dict[str, str]
    deleted: list[str] = []
    summary: str = ""


class WorkerResult(BaseModel):
    task_number: int
    branch: str
    pr_number: int | None = None
    pr_url: str | None = None
    summary: str = ""


class PrView(BaseModel):
    number: int
    state: str
    merged: bool
    head_sha: str
    checks_passing: bool
    checks_pending: bool
    labels: list[str]
    files: list[str]


class MergeDecision(BaseModel):
    approved: bool
    reason: str


class MergeOutcome(BaseModel):
    pr_number: int
    merged: bool
    reason: str


class OrchestratorInput(BaseModel):
    dry_run: bool = True
    fixture: str | None = None
    max_workers: int = 2
    max_wait_minutes: int = 45


class OrchestratorOutput(BaseModel):
    claimed: list[int]
    deferred: list[DeferredTask]
    results: list[WorkerResult] = []
    merges: list[MergeOutcome] = []
    notes: list[str] = []
