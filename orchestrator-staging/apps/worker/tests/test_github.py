import base64

import httpx
import pytest

from worker.cna.github import GitHubClient, GitHubError

REPO = "maximilianhenning/cna-simulator"


def make_client(handler) -> GitHubClient:
    return GitHubClient("test-token", repo=REPO, transport=httpx.MockTransport(handler))


@pytest.mark.asyncio
async def test_list_open_tasks_parses_and_filters() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        assert request.headers["Authorization"] == "Bearer test-token"
        return httpx.Response(
            200,
            json=[
                {"number": 1, "title": "a", "labels": [{"name": "track/data"}, {"name": "status/ready"}]},
                {"number": 2, "title": "b", "labels": []},
            ],
        )

    tasks = await make_client(handler).list_open_tasks()
    assert [task.number for task in tasks] == [1]


@pytest.mark.asyncio
async def test_get_pr_view_aggregates_check_runs() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        path = request.url.path
        if path.endswith("/pulls/10"):
            return httpx.Response(
                200,
                json={
                    "state": "open",
                    "merged_at": None,
                    "head": {"sha": "abc"},
                    "labels": [{"name": "track/data"}],
                },
            )
        if path.endswith("/pulls/10/files"):
            return httpx.Response(200, json=[{"filename": "docs/AUTOMATION.md"}])
        if path.endswith("/commits/abc/check-runs"):
            return httpx.Response(
                200,
                json={
                    "check_runs": [
                        {"status": "completed", "conclusion": "success"},
                        {"status": "in_progress", "conclusion": None},
                    ]
                },
            )
        raise AssertionError(path)

    view = await make_client(handler).get_pr_view(10)
    assert view.checks_pending
    assert not view.checks_passing
    assert view.files == ["docs/AUTOMATION.md"]
    assert view.labels == ["track/data"]


@pytest.mark.asyncio
async def test_get_pr_view_passing_when_all_checks_green() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        path = request.url.path
        if path.endswith("/pulls/10"):
            return httpx.Response(
                200, json={"state": "open", "merged_at": None, "head": {"sha": "abc"}, "labels": []}
            )
        if path.endswith("/pulls/10/files"):
            return httpx.Response(200, json=[])
        return httpx.Response(
            200, json={"check_runs": [{"status": "completed", "conclusion": "success"}]}
        )

    view = await make_client(handler).get_pr_view(10)
    assert view.checks_passing
    assert not view.checks_pending


@pytest.mark.asyncio
async def test_create_branch_ignores_already_exists() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(422, json={"message": "Reference already exists"})

    await make_client(handler).create_branch("cna/1-task", "abc")


@pytest.mark.asyncio
async def test_create_branch_reraises_other_errors() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(500, text="boom")

    with pytest.raises(GitHubError):
        await make_client(handler).create_branch("cna/1-task", "abc")


@pytest.mark.asyncio
async def test_put_file_includes_sha_for_existing_file() -> None:
    seen = {}

    def handler(request: httpx.Request) -> httpx.Response:
        path = request.url.path
        if request.method == "GET":
            return httpx.Response(200, json={"sha": "filesha"})
        seen["payload"] = __import__("json").loads(request.content)
        return httpx.Response(200, json={})

    await make_client(handler).put_file("cna/1-task", "docs/x.md", "hello", "update docs/x.md")
    assert seen["payload"]["sha"] == "filesha"
    assert base64.b64decode(seen["payload"]["content"]).decode() == "hello"
    assert seen["payload"]["branch"] == "cna/1-task"


@pytest.mark.asyncio
async def test_put_file_without_sha_for_new_file() -> None:
    seen = {}

    def handler(request: httpx.Request) -> httpx.Response:
        if request.method == "GET":
            return httpx.Response(404, json={"message": "Not Found"})
        seen["payload"] = __import__("json").loads(request.content)
        return httpx.Response(200, json={})

    await make_client(handler).put_file("cna/1-task", "docs/new.md", "hello", "add docs/new.md")
    assert "sha" not in seen["payload"]


@pytest.mark.asyncio
async def test_merge_pr_is_idempotent_when_already_merged() -> None:
    calls = []

    def handler(request: httpx.Request) -> httpx.Response:
        calls.append(request.method)
        return httpx.Response(200, json={"merged_at": "2026-12-26T00:00:00Z"})

    outcome = await make_client(handler).merge_pr(10, "abc")
    assert outcome.merged
    assert outcome.reason == "already merged"
    assert calls == ["GET"]
