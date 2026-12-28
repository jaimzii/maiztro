"""Bounded file IO under MAIZTRO_PROJECT_ROOT (or cwd)."""

from __future__ import annotations

import os
from pathlib import Path
from typing import Any

from maiztro.config import project_root
from maiztro.skills.base import Skill


class FileManagerSkill(Skill):
    skill_id = "file_manager"

    def _safe_path(self, relative: str) -> Path:
        root = project_root().resolve()
        target = (root / relative).resolve()
        if root not in target.parents and target != root:
            raise ValueError(f"path escapes project root: {relative!r}")
        return target

    def invoke(self, action: str, params: dict[str, Any]) -> dict[str, Any]:
        rel = params.get("path", "")
        if action == "read":
            path = self._safe_path(rel)
            if not path.is_file():
                return {"ok": False, "error": "not a file"}
            max_bytes = int(os.environ.get("MAIZTRO_MAX_READ_BYTES", "1000000"))
            data = path.read_bytes()[:max_bytes]
            return {"ok": True, "path": str(path), "size": len(data), "preview": data[:4000].decode("utf-8", errors="replace")}
        if action == "write":
            path = self._safe_path(rel)
            path.parent.mkdir(parents=True, exist_ok=True)
            content = params.get("content", "")
            path.write_text(str(content), encoding="utf-8")
            return {"ok": True, "path": str(path)}
        return {"ok": False, "error": f"unknown action {action!r}"}
