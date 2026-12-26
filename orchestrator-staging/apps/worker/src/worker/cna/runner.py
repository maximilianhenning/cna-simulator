import base64
import shlex
from typing import Protocol

from mistralai import agents

from .github import GitHubClient
from .models import Task, WorkerChanges


class WorkerRunner(Protocol):
    async def run(self, task: Task, prompt: str) -> WorkerChanges: ...


class _ChangesHolder:
    changes: WorkerChanges | None = None


class _SeedHook(agents.SandboxHook):
    def __init__(self, tarball_b64: str, holder: _ChangesHolder) -> None:
        self.tarball_b64 = tarball_b64
        self.holder = holder

    async def on_create(self, ctx: agents.SandboxCallbackContext) -> None:
        payload = shlex.quote(self.tarball_b64)
        result = await ctx.sandbox.execute(
            f"echo {payload} | base64 -d > repo.tar.gz && "
            "mkdir -p repo && tar xzf repo.tar.gz -C repo --strip-components=1 && "
            "cd repo && git init -q && git add -A && "
            "git -c user.name=seed -c user.email=seed@localhost commit -qm seed",
            timeout_seconds=240,
        )
        if result.exit_code != 0:
            raise RuntimeError(f"seeding failed: {result.stderr[-500:]}")

    async def on_destroy(self, ctx: agents.SandboxCallbackContext) -> None:
        status = await ctx.sandbox.execute("cd repo && git status --porcelain")
        if status.exit_code != 0:
            raise RuntimeError(f"collecting changes failed: {status.stderr[-500:]}")
        files: dict[str, str] = {}
        deleted: list[str] = []
        for line in status.stdout.splitlines():
            if len(line) < 4:
                continue
            code, path = line[:2], line[3:].strip()
            if "D" in code:
                deleted.append(path)
                continue
            content = await ctx.sandbox.read_file(f"repo/{path}")
            files[path] = content.decode()
        self.holder.changes = WorkerChanges(files=files, deleted=deleted)


class SandboxAgentRunner:
    def __init__(self, github: GitHubClient, model: str) -> None:
        self.github = github
        self.model = model

    async def run(self, task: Task, prompt: str) -> WorkerChanges:
        tarball = await self.github.fetch_tarball("main")
        holder = _ChangesHolder()
        agent = agents.Agent(
            model=self.model,
            name="cna-worker",
            instructions=prompt,
            environment=agents.MistralSandbox(
                hooks=[
                    _SeedHook(base64.b64encode(tarball).decode(), holder),
                    agents.pattern.sandbox_hook.GitIdentity(
                        name="cna-orchestrator",
                        email="cna-orchestrator@users.noreply.github.com",
                    ),
                ],
                network=agents.Network.all(),
            ),
        )
        result = await agent.run(f"Work on task #{task.number}: {task.title}\n\n{task.body}")
        if not isinstance(result, agents.Completed):
            raise RuntimeError(f"worker session did not complete: {type(result).__name__}")
        if holder.changes is None:
            raise RuntimeError("worker session ended without producing changes")
        return holder.changes
