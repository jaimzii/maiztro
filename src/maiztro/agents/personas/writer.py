"""Writing-oriented persona."""

from __future__ import annotations

from typing import Any, Sequence

from maiztro.agents.base import BaseAgent
from maiztro.skills.base import Skill


class WriterAgent(BaseAgent):
    name = "writer"
    description = "Draft and refine prose; uses file skill for IO."

    def __init__(self, skills: Sequence[Skill] | None = None) -> None:
        super().__init__(skills)

    def run(self, task: str, context: dict[str, Any] | None = None) -> dict[str, Any]:
        ctx = context or {}
        return {
            "agent": self.name,
            "task": task,
            "context_keys": list(ctx.keys()),
            "skills": [s.skill_id for s in self.skills],
            "note": "Replace with LLM + tool-use loop.",
        }
