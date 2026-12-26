import asyncio
from datetime import timedelta

import pytest
from mistralai.workflows.testing import create_test_worker

from worker.workflows.orchestrator import (
    CnaOrchestratorWorkflow,
    create_task_branch,
    fetch_board,
    fetch_pr_status,
    mark_claimed,
    merge_pr,
    open_task_pr,
    publish_files,
    run_agent,
)

WORKFLOW_EXECUTION_TIMEOUT = timedelta(seconds=10)

ACTIVITIES = [
    fetch_board,
    mark_claimed,
    run_agent,
    create_task_branch,
    publish_files,
    open_task_pr,
    fetch_pr_status,
    merge_pr,
]


@pytest.mark.asyncio
async def test_demo_fixture_claims_only_ready_task(temporal_env) -> None:
    async with create_test_worker(
        temporal_env,
        workflows=[CnaOrchestratorWorkflow],
        activities=ACTIVITIES,
    ):
        handle = await temporal_env.client.start_workflow(
            "cna-orchestrator",
            {"fixture": "demo", "dry_run": True},
            id="test-cna-orchestrator-demo",
            task_queue="test-task-queue",
            execution_timeout=WORKFLOW_EXECUTION_TIMEOUT,
        )
        result = await asyncio.wait_for(handle.result(), timeout=15)

    assert result["claimed"] == [901]
    assert {entry["number"] for entry in result["deferred"]} == {902, 903}
    assert result["results"] == []
    assert result["merges"] == []
    assert any("dry run" in note for note in result["notes"])
    assert any("synthetic" in note for note in result["notes"])


@pytest.mark.asyncio
async def test_empty_board_claims_nothing(temporal_env) -> None:
    async with create_test_worker(
        temporal_env,
        workflows=[CnaOrchestratorWorkflow],
        activities=ACTIVITIES,
    ):
        handle = await temporal_env.client.start_workflow(
            "cna-orchestrator",
            {"fixture": "demo", "dry_run": True, "max_workers": 0},
            id="test-cna-orchestrator-empty",
            task_queue="test-task-queue",
            execution_timeout=WORKFLOW_EXECUTION_TIMEOUT,
        )
        result = await asyncio.wait_for(handle.result(), timeout=15)

    assert result["claimed"] == []
    assert result["results"] == []
