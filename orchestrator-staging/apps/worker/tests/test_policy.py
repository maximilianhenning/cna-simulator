import pytest

from worker.cna.models import PrView
from worker.cna.policy import evaluate_merge

OWNERSHIP = {"data": ["docs/", "src/scenario/charts.ts"]}


def make_pr(**overrides) -> PrView:
    params = {
        "number": 10,
        "state": "open",
        "merged": False,
        "head_sha": "abc123",
        "checks_passing": True,
        "checks_pending": False,
        "labels": [],
        "files": ["docs/AUTOMATION.md"],
    }
    params.update(overrides)
    return PrView(**params)


def test_green_pr_in_scope_is_approved() -> None:
    decision = evaluate_merge(make_pr(), "data", OWNERSHIP)
    assert decision.approved


def test_pending_checks_hold_merge() -> None:
    decision = evaluate_merge(make_pr(checks_passing=False, checks_pending=True), "data", OWNERSHIP)
    assert not decision.approved
    assert decision.reason == "checks pending"


def test_failing_checks_hold_merge() -> None:
    decision = evaluate_merge(make_pr(checks_passing=False), "data", OWNERSHIP)
    assert not decision.approved
    assert "failing" in decision.reason


def test_needs_human_label_holds_merge() -> None:
    decision = evaluate_merge(make_pr(labels=["needs-human"]), "data", OWNERSHIP)
    assert not decision.approved
    assert decision.reason == "human review required"


def test_files_outside_track_ownership_hold_merge() -> None:
    decision = evaluate_merge(make_pr(files=["src/engine/engine.ts"]), "data", OWNERSHIP)
    assert not decision.approved
    assert "outside track ownership" in decision.reason


def test_exact_file_ownership_matches() -> None:
    decision = evaluate_merge(make_pr(files=["src/scenario/charts.ts"]), "data", OWNERSHIP)
    assert decision.approved


def test_unknown_track_holds_merge() -> None:
    decision = evaluate_merge(make_pr(), "map", OWNERSHIP)
    assert not decision.approved


def test_shared_files_are_owned_by_every_track() -> None:
    ownership = {**OWNERSHIP, "shared": ["docs/rules-coverage.md"]}
    decision = evaluate_merge(make_pr(files=["docs/rules-coverage.md"]), "data", ownership)
    assert decision.approved


def test_already_merged_is_idempotent() -> None:
    decision = evaluate_merge(make_pr(merged=True, state="closed"), "data", OWNERSHIP)
    assert not decision.approved
    assert decision.reason == "already merged"
