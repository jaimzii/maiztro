"""Web search skill stub — swap for real provider (Brave, Serper, etc.)."""

from __future__ import annotations

from typing import Any

from maiztro.skills.base import Skill


class WebSearchSkill(Skill):
    skill_id = "web_search"

    def invoke(self, action: str, params: dict[str, Any]) -> dict[str, Any]:
        if action != "search":
            return {"ok": False, "error": f"unknown action {action!r}"}
        query = params.get("query", "")
        return {
            "ok": True,
            "query": query,
            "results": [],
            "note": "Stub: wire HTTP client + API keys when ready.",
        }
