"""Register agents for discovery (CLI, workers, Cursor handoff)."""

from __future__ import annotations

from maiztro.agents.base import BaseAgent
from maiztro.agents.personas.researcher import ResearcherAgent
from maiztro.agents.personas.writer import WriterAgent
from maiztro.skills.tools.file_manager import FileManagerSkill
from maiztro.skills.tools.web_search import WebSearchSkill


class AgentRegistry:
    def __init__(self) -> None:
        self._agents: dict[str, BaseAgent] = {}

    def register(self, agent: BaseAgent) -> None:
        self._agents[agent.name] = agent

    def get(self, name: str) -> BaseAgent | None:
        return self._agents.get(name)

    def all(self) -> list[BaseAgent]:
        return list(self._agents.values())


def default_registry() -> AgentRegistry:
    """Bootstrap registry; later load from ``definitions/*.yaml`` + plugin paths."""
    r = AgentRegistry()
    web = WebSearchSkill()
    files = FileManagerSkill()
    r.register(ResearcherAgent(skills=(web, files)))
    r.register(WriterAgent(skills=(files,)))
    return r
