"""Finite-state helpers for human-in-the-loop runs."""

from __future__ import annotations

from dataclasses import dataclass
from enum import Enum


class PlanStatus(str, Enum):
    DRAFT = "draft"
    APPROVED = "approved"
    RUNNING = "running"
    DONE = "done"
    FAILED = "failed"


@dataclass(frozen=True)
class Transition:
    from_status: PlanStatus
    to_status: PlanStatus
    actor: str
