from .models import MergeDecision, PrView

HOLD_LABELS = {"needs-human", "status/blocked"}


def _is_owned(path: str, prefixes: list[str]) -> bool:
    return any(
        path == prefix or path.startswith(prefix.rstrip("/") + "/") for prefix in prefixes
    )


def evaluate_merge(
    pr: PrView, track: str, ownership: dict[str, list[str]]
) -> MergeDecision:
    if pr.merged:
        return MergeDecision(approved=False, reason="already merged")
    if pr.state != "open":
        return MergeDecision(approved=False, reason=f"pr state is {pr.state}")
    if any(label in HOLD_LABELS for label in pr.labels):
        return MergeDecision(approved=False, reason="human review required")
    if pr.checks_pending:
        return MergeDecision(approved=False, reason="checks pending")
    if not pr.checks_passing:
        return MergeDecision(approved=False, reason="checks failing or absent")
    owned = ownership.get(track, []) + ownership.get("shared", [])
    outside = [path for path in pr.files if not _is_owned(path, owned)]
    if outside:
        return MergeDecision(
            approved=False, reason=f"files outside track ownership: {outside}"
        )
    return MergeDecision(
        approved=True, reason="checks green and files within track ownership"
    )
