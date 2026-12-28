"""Stdlib logging setup."""

from __future__ import annotations

import logging
import sys

from maiztro.config import log_level

_configured = False


def get_logger(name: str) -> logging.Logger:
    global _configured
    if not _configured:
        logging.basicConfig(
            level=getattr(logging, log_level(), logging.INFO),
            format="%(asctime)s %(levelname)s %(name)s %(message)s",
            stream=sys.stderr,
        )
        _configured = True
    return logging.getLogger(name)
