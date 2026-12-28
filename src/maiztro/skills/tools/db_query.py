"""Database query skill stub."""

from __future__ import annotations

from typing import Any

from maiztro.skills.base import Skill


class DbQuerySkill(Skill):
    skill_id = "db_query"

    def invoke(self, action: str, params: dict[str, Any]) -> dict[str, Any]:
        if action != "query":
            return {"ok": False, "error": f"unknown action {action!r}"}
        return {
            "ok": True,
            "sql": params.get("sql"),
            "rows": [],
            "note": "Stub: wire SQLAlchemy / Convex HTTP when ready.",
        }
