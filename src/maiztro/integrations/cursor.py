"""Cursor SDK / agent handoff (stub)."""

from __future__ import annotations

from typing import Any


def handoff_stub(payload: dict[str, Any]) -> dict[str, Any]:
    return {"ok": False, "payload_keys": list(payload.keys()), "note": "Wire @cursor/sdk or HTTP when ready."}
