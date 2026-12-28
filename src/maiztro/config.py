"""Environment and paths (extend with pydantic-settings when you add deps)."""

from __future__ import annotations

import os
from pathlib import Path


def project_root() -> Path:
    """Repo root: parent of ``src/`` when running from installed package, else cwd."""
    env = os.environ.get("MAIZTRO_PROJECT_ROOT")
    if env:
        return Path(env).resolve()
    # development: maiztro package lives in src/maiztro
    here = Path(__file__).resolve()
    if here.parents[2].name == "src":
        return here.parents[2].parent
    return Path.cwd()


def data_dir() -> Path:
    root = Path(os.environ.get("MAIZTRO_DATA_DIR", project_root() / "data")).resolve()
    root.mkdir(parents=True, exist_ok=True)
    return root


def memory_dir() -> Path:
    d = data_dir() / "memory"
    d.mkdir(parents=True, exist_ok=True)
    return d


def log_level() -> str:
    return os.environ.get("MAIZTRO_LOG_LEVEL", "INFO").upper()
