import base64
import json
import os

import httpx

from .board import parse_issue
from .models import MergeOutcome, PrView, Task

API_ORIGIN = "https://api.github.com"
DEFAULT_REPO = "maximilianhenning/cna-simulator"
SUCCESS_CONCLUSIONS = {"success", "neutral", "skipped"}


class GitHubError(RuntimeError):
    def __init__(self, status: int, message: str) -> None:
        super().__init__(f"github api {status}: {message}")
        self.status = status


class GitHubClient:
    def __init__(
        self,
        token: str,
        repo: str = DEFAULT_REPO,
        transport: httpx.AsyncBaseTransport | None = None,
    ) -> None:
        self.repo = repo
        self.http = httpx.AsyncClient(
            base_url=API_ORIGIN,
            headers={
                "Authorization": f"Bearer {token}",
                "Accept": "application/vnd.github+json",
                "X-GitHub-Api-Version": "2022-11-28",
            },
            transport=transport,
            follow_redirects=True,
            timeout=60,
        )

    @classmethod
    def from_env(cls) -> "GitHubClient":
        return cls(
            token=os.environ["CNA_GITHUB_TOKEN"],
            repo=os.environ.get("CNA_REPO", DEFAULT_REPO),
        )

    async def _request(self, method: str, path: str, **kwargs) -> httpx.Response:
        response = await self.http.request(method, path, **kwargs)
        if response.status_code >= 400:
            raise GitHubError(response.status_code, response.text[:500])
        return response

    async def list_open_tasks(self) -> list[Task]:
        response = await self._request(
            "GET", f"/repos/{self.repo}/issues", params={"state": "open", "per_page": 100}
        )
        tasks = (parse_issue(raw) for raw in response.json())
        return [task for task in tasks if task is not None]

    async def list_closed_issue_numbers(self) -> set[int]:
        response = await self._request(
            "GET", f"/repos/{self.repo}/issues", params={"state": "closed", "per_page": 100}
        )
        return {raw["number"] for raw in response.json()}

    async def add_label(self, issue_number: int, label: str) -> None:
        await self._request(
            "POST",
            f"/repos/{self.repo}/issues/{issue_number}/labels",
            json={"labels": [label]},
        )

    async def comment_issue(self, issue_number: int, body: str) -> None:
        await self._request(
            "POST", f"/repos/{self.repo}/issues/{issue_number}/comments", json={"body": body}
        )

    async def get_text_file(self, path: str, ref: str = "main") -> str:
        response = await self._request(
            "GET", f"/repos/{self.repo}/contents/{path}", params={"ref": ref}
        )
        return base64.b64decode(response.json()["content"]).decode()

    async def fetch_ownership(self) -> tuple[dict[str, list[str]], str]:
        raw = await self.get_text_file("docs/automation/ownership.json")
        doc = await self.get_text_file("docs/AUTOMATION.md")
        return json.loads(raw), doc

    async def fetch_tarball(self, ref: str = "main") -> bytes:
        response = await self._request("GET", f"/repos/{self.repo}/tarball/{ref}")
        return response.content

    async def head_sha(self, ref: str = "main") -> str:
        response = await self._request("GET", f"/repos/{self.repo}/git/ref/heads/{ref}")
        return response.json()["object"]["sha"]

    async def create_branch(self, branch: str, sha: str) -> None:
        try:
            await self._request(
                "POST",
                f"/repos/{self.repo}/git/refs",
                json={"ref": f"refs/heads/{branch}", "sha": sha},
            )
        except GitHubError as error:
            if error.status != 422:
                raise

    async def put_file(self, branch: str, path: str, content: str, message: str) -> None:
        sha = None
        try:
            existing = (
                await self._request(
                    "GET", f"/repos/{self.repo}/contents/{path}", params={"ref": branch}
                )
            ).json()
            sha = existing.get("sha")
        except GitHubError as error:
            if error.status != 404:
                raise
        payload: dict = {
            "message": message,
            "content": base64.b64encode(content.encode()).decode(),
            "branch": branch,
        }
        if sha is not None:
            payload["sha"] = sha
        await self._request("PUT", f"/repos/{self.repo}/contents/{path}", json=payload)

    async def delete_file(self, branch: str, path: str, message: str) -> None:
        existing = (
            await self._request(
                "GET", f"/repos/{self.repo}/contents/{path}", params={"ref": branch}
            )
        ).json()
        await self._request(
            "DELETE",
            f"/repos/{self.repo}/contents/{path}",
            json={"message": message, "sha": existing["sha"], "branch": branch},
        )

    async def find_open_pr(self, branch: str) -> dict | None:
        owner = self.repo.split("/")[0]
        response = await self._request(
            "GET",
            f"/repos/{self.repo}/pulls",
            params={"state": "open", "head": f"{owner}:{branch}"},
        )
        rows = response.json()
        return rows[0] if rows else None

    async def create_pr(self, branch: str, title: str, body: str) -> dict:
        response = await self._request(
            "POST",
            f"/repos/{self.repo}/pulls",
            json={"head": branch, "base": "main", "title": title, "body": body},
        )
        return response.json()

    async def get_pr_view(self, number: int) -> PrView:
        pr = (
            await self._request("GET", f"/repos/{self.repo}/pulls/{number}")
        ).json()
        files = (
            await self._request(
                "GET", f"/repos/{self.repo}/pulls/{number}/files", params={"per_page": 100}
            )
        ).json()
        head_sha = pr["head"]["sha"]
        checks = (
            await self._request(
                "GET",
                f"/repos/{self.repo}/commits/{head_sha}/check-runs",
                params={"per_page": 100},
            )
        ).json()
        runs = checks.get("check_runs", [])
        pending = any(run["status"] != "completed" for run in runs)
        passing = (
            bool(runs)
            and not pending
            and all(run["conclusion"] in SUCCESS_CONCLUSIONS for run in runs)
        )
        return PrView(
            number=number,
            state=pr["state"],
            merged=bool(pr.get("merged_at")),
            head_sha=head_sha,
            checks_passing=passing,
            checks_pending=pending,
            labels=[label["name"] for label in pr.get("labels", [])],
            files=[raw["filename"] for raw in files],
        )

    async def merge_pr(self, number: int, expected_head_sha: str) -> MergeOutcome:
        pr = (
            await self._request("GET", f"/repos/{self.repo}/pulls/{number}")
        ).json()
        if pr.get("merged_at"):
            return MergeOutcome(pr_number=number, merged=True, reason="already merged")
        try:
            await self._request(
                "PUT",
                f"/repos/{self.repo}/pulls/{number}/merge",
                json={"merge_method": "squash", "sha": expected_head_sha},
            )
        except GitHubError as error:
            return MergeOutcome(pr_number=number, merged=False, reason=f"merge refused: {error}")
        return MergeOutcome(pr_number=number, merged=True, reason="squash merged")
