"""GitHub API facade (stub)."""

from __future__ import annotations

from typing import Any


def create_branch_stub(repo: str, branch: str) -> dict[str, Any]:
    return {"ok": False, "repo": repo, "branch": branch, "note": "Wire PyGithub or httpx when ready."}
