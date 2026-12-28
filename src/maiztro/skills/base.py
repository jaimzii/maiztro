"""Skill protocol: small surface so agents stay decoupled from tool implementations."""

from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Any


class Skill(ABC):
    """Executable unit an agent can invoke (distinct from a markdown SKILL spec on disk)."""

    skill_id: str

    @abstractmethod
    def invoke(self, action: str, params: dict[str, Any]) -> dict[str, Any]:
        """Dispatch by ``action``; keep JSON-serializable return payloads for logging."""
        ...
