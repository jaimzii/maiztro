"""Workspace path helpers (canonical file bodies)."""

from __future__ import annotations

from pathlib import Path

from maiztro.config import project_root


def skills_md_dir() -> Path:
    """Where SKILL.md bodies live in-repo (sync with AgentBuilder output paths)."""
    return Path(__file__).resolve().parents[1] / "skills" / "md"
