import pytest

from worker.cna.board import demo_snapshot, is_claimable, parse_issue


def test_parse_issue_with_track_and_dependencies() -> None:
    task = parse_issue(
        {
            "number": 42,
            "title": "Transcribe chart",
            "body": "Source: S1 PDF 97.\ndepends-on: #7",
            "labels": [
                {"name": "track/data"},
                {"name": "status/ready"},
                {"name": "priority/high"},
                {"name": "depends/5"},
            ],
        }
    )
    assert task is not None
    assert task.number == 42
    assert task.track == "data"
    assert task.priority == "high"
    assert task.dependencies == [5, 7]


def test_parse_issue_without_track_returns_none() -> None:
    assert parse_issue({"number": 1, "title": "x", "labels": []}) is None


def test_parse_issue_accepts_plain_string_labels() -> None:
    task = parse_issue({"number": 3, "labels": ["track/map", "status/ready"]})
    assert task is not None
    assert task.track == "map"
    assert task.priority == "normal"


def test_is_claimable_requires_ready_and_no_exclusions() -> None:
    base = {"number": 1, "title": "t", "track": "data"}
    assert is_claimable(parse_issue({**base, "labels": ["track/data", "status/ready"]}))
    assert not is_claimable(parse_issue({**base, "labels": ["track/data"]}))
    assert not is_claimable(
        parse_issue({**base, "labels": ["track/data", "status/ready", "status/in-flight"]})
    )
    assert not is_claimable(
        parse_issue({**base, "labels": ["track/data", "status/ready", "needs-human"]})
    )
    assert not is_claimable(
        parse_issue({**base, "labels": ["track/data", "status/ready", "status/blocked"]})
    )


def test_demo_snapshot_is_synthetic_and_mixed() -> None:
    snapshot = demo_snapshot()
    assert [task.number for task in snapshot.tasks] == [901, 902, 903]
    assert "Synthetic" in snapshot.ownership_doc
