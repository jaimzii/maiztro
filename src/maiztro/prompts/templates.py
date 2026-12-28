"""Lightweight string templates (swap for Jinja if needed)."""

from __future__ import annotations


def render_task_prompt(system_preamble: str, user_task: str) -> str:
    return f"{system_preamble.strip()}\n\n---\n\nTask:\n{user_task.strip()}"
