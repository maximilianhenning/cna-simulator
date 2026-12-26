import asyncio
import os
from datetime import timedelta

import mistralai.workflows as workflows
from mistralai.workflows import workflow

from worker.cna.board import demo_snapshot
from worker.cna.claiming import claim_tasks
from worker.cna.models import (
    BoardSnapshot,
    MergeOutcome,
    OrchestratorInput,
    OrchestratorOutput,
    PrView,
    Task,
    WorkerChanges,
    WorkerResult,
)
from worker.cna.policy import evaluate_merge
from worker.cna.prompts import branch_name, build_worker_prompt


@workflows.activity()
async def fetch_board(fixture: str | None) -> BoardSnapshot:
    if fixture == "demo":
        return demo_snapshot()
    if fixture is not None:
        raise ValueError(f"unknown fixture: {fixture}")
    from worker.cna.github import GitHubClient

    client = GitHubClient.from_env()
    tasks = await client.list_open_tasks()
    closed = await client.list_closed_issue_numbers()
    ownership, doc = await client.fetch_ownership()
    return BoardSnapshot(
        tasks=tasks, closed_issue_numbers=closed, ownership=ownership, ownership_doc=doc
    )


@workflows.activity()
async def mark_claimed(task_numbers: list[int]) -> None:
    from worker.cna.github import GitHubClient

    client = GitHubClient.from_env()
    for number in task_numbers:
        await client.add_label(number, "status/in-flight")
        await client.comment_issue(
            number, "Claimed by cna-orchestrator. Worker session started."
        )


@workflows.activity(retry_policy_max_attempts=1)
async def run_agent(task: Task, prompt: str) -> WorkerChanges:
    from worker.cna.github import GitHubClient
    from worker.cna.runner import SandboxAgentRunner

    runner = SandboxAgentRunner(
        GitHubClient.from_env(), model=os.environ.get("CNA_WORKER_MODEL", "mistral-large-4")
    )
    return await runner.run(task, prompt)


@workflows.activity()
async def create_task_branch(task: Task) -> str:
    from worker.cna.github import GitHubClient

    client = GitHubClient.from_env()
    branch = branch_name(task)
    await client.create_branch(branch, await client.head_sha("main"))
    return branch


@workflows.activity()
async def publish_files(task: Task, branch: str, changes: WorkerChanges) -> None:
    from worker.cna.github import GitHubClient

    client = GitHubClient.from_env()
    for path, content in changes.files.items():
        await client.put_file(branch, path, content, f"task #{task.number}: update {path}")
    for path in changes.deleted:
        await client.delete_file(branch, path, f"task #{task.number}: delete {path}")


@workflows.activity()
async def open_task_pr(task: Task, branch: str, changes: WorkerChanges) -> WorkerResult:
    from worker.cna.github import GitHubClient

    client = GitHubClient.from_env()
    existing = await client.find_open_pr(branch)
    if existing is not None:
        return WorkerResult(
            task_number=task.number,
            branch=branch,
            pr_number=existing["number"],
            pr_url=existing["html_url"],
            summary=changes.summary,
        )
    pr = await client.create_pr(
        branch,
        f"Task #{task.number}: {task.title}",
        f"Closes #{task.number}\n\n{changes.summary}",
    )
    return WorkerResult(
        task_number=task.number,
        branch=branch,
        pr_number=pr["number"],
        pr_url=pr["html_url"],
        summary=changes.summary,
    )


@workflows.activity()
async def fetch_pr_status(pr_number: int) -> PrView:
    from worker.cna.github import GitHubClient

    return await GitHubClient.from_env().get_pr_view(pr_number)


@workflows.activity(retry_policy_max_attempts=1)
async def merge_pr(pr_number: int, expected_head_sha: str) -> MergeOutcome:
    from worker.cna.github import GitHubClient

    return await GitHubClient.from_env().merge_pr(pr_number, expected_head_sha)


@workflows.workflow.define(name="cna-orchestrator")
class CnaOrchestratorWorkflow:
    @workflows.workflow.entrypoint
    async def run(self, input: OrchestratorInput) -> OrchestratorOutput:
        snapshot = await fetch_board(input.fixture)
        claimed, deferred = claim_tasks(
            snapshot.tasks, snapshot.closed_issue_numbers, input.max_workers
        )
        output = OrchestratorOutput(
            claimed=[task.number for task in claimed], deferred=deferred
        )
        if input.dry_run or input.fixture is not None:
            output.notes.append(
                "dry run: no labels, sandboxes, branches, or merges were touched"
            )
            if input.fixture == "demo":
                output.notes.append("synthetic demo fixture; not real repository data")
            return output
        await mark_claimed([task.number for task in claimed])

        async def process(task: Task) -> tuple[WorkerResult, MergeOutcome]:
            prompt = build_worker_prompt(task, snapshot.ownership_doc)
            changes = await run_agent(task, prompt)
            branch = await create_task_branch(task)
            await publish_files(task, branch, changes)
            result = await open_task_pr(task, branch, changes)
            if result.pr_number is None:
                return result, MergeOutcome(
                    pr_number=0, merged=False, reason="no pull request"
                )
            deadline = workflow.now() + timedelta(minutes=input.max_wait_minutes)
            while True:
                view = await fetch_pr_status(result.pr_number)
                decision = evaluate_merge(view, task.track, snapshot.ownership)
                if decision.approved:
                    outcome = await merge_pr(result.pr_number, view.head_sha)
                    return result, outcome
                if decision.reason == "checks pending" and workflow.now() < deadline:
                    await workflow.sleep(timedelta(seconds=30))
                    continue
                return result, MergeOutcome(
                    pr_number=result.pr_number, merged=False, reason=decision.reason
                )

        pairs = await asyncio.gather(*[process(task) for task in claimed])
        output.results = [result for result, _ in pairs]
        output.merges = [outcome for _, outcome in pairs]
        return output
