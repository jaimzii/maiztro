"""Abstract agent: identity, bound skills, and execution hook."""

from __future__ import annotations

from abc import ABC, abstractmethod
from typing import TYPE_CHECKING, Any, Sequence

if TYPE_CHECKING:
    from maiztro.skills.base import Skill


class BaseAgent(ABC):
    """One agent persona + zero or more **tool** skills (Python). SKILL.md bodies live under ``skills/md/``."""

    name: str
    description: str = ""

    def __init__(self, skills: Sequence[Skill] | None = None) -> None:
        self._skills: tuple[Skill, ...] = tuple(skills or ())

    @property
    def skills(self) -> tuple[Skill, ...]:
        return self._skills

    def skill_by_id(self, skill_id: str):
        for s in self._skills:
            if s.skill_id == skill_id:
                return s
        return None

    @abstractmethod
    def run(self, task: str, context: dict[str, Any] | None = None) -> dict[str, Any]:
        """Execute one task turn (replace with LLM + tool loop when wired)."""
        ...
