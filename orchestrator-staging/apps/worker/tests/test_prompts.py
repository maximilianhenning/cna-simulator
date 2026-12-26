import pytest

from worker.cna.models import Task
from worker.cna.prompts import branch_name, build_worker_prompt


def make_task() -> Task:
    return Task(
        number=17,
        title="Transcribe the barrage CRT!",
        body="Source: S1 PDF 97.",
        track="data",
        labels=["track/data", "status/ready"],
    )


def test_prompt_contains_task_and_binding_rules() -> None:
    prompt = build_worker_prompt(make_task(), "OWNERSHIP DOC")
    assert "#17 Transcribe the barrage CRT!" in prompt
    assert "Source: S1 PDF 97." in prompt
    assert "Never invent rules" in prompt
    assert "needs-human" in prompt
    assert "Never git add -A" in prompt
    assert "OWNERSHIP DOC" in prompt
    assert "Do not push anywhere" in prompt


def test_branch_name_is_slugified() -> None:
    assert branch_name(make_task()) == "cna/17-transcribe-the-barrage-crt"


def test_branch_name_handles_empty_slug() -> None:
    task = Task(number=5, title="!!!", track="data")
    assert branch_name(task) == "cna/5-task"
