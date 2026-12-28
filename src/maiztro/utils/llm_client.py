"""Central LLM client (stub). Wire OpenAI / Anthropic here when deps land."""

from __future__ import annotations

from typing import Any


def complete_stub(messages: list[dict[str, str]], model: str = "stub") -> dict[str, Any]:
    return {"model": model, "messages": len(messages), "text": "", "note": "Not implemented."}
