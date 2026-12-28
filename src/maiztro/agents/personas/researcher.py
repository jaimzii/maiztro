"""Research-oriented persona (prompts loaded from ``prompts/`` when added)."""

from __future__ import annotations

from typing import Any, Sequence

from maiztro.agents.base import BaseAgent
from maiztro.skills.base import Skill


class ResearcherAgent(BaseAgent):
    name = "researcher"
    description = "Gather and synthesize information using search + files."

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
