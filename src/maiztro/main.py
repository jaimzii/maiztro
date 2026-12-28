"""CLI entry: list agents, dry-run orchestration hooks (extend with real tasks)."""

from __future__ import annotations

import argparse
import json
import sys

from maiztro.agents.registry import default_registry
from maiztro.orchestration.lifecycle import PlanStatus, Transition
from maiztro.utils.logging import get_logger

log = get_logger(__name__)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="maiztro", description="Maiztro agent runtime")
    sub = parser.add_subparsers(dest="cmd", required=True)

    p_list = sub.add_parser("agents", help="List registered agents")
    p_list.set_defaults(func=_cmd_agents)

    p_plan = sub.add_parser("plan-demo", help="Demo plan → approve → run state machine")
    p_plan.set_defaults(func=_cmd_plan_demo)

    args = parser.parse_args(argv)
    return int(args.func(args))


def _cmd_agents(_: argparse.Namespace) -> int:
    for agent in default_registry().all():
        print(f"{agent.name}\t{agent.__class__.__name__}\tskills={len(agent.skills)}")
    return 0


def _cmd_plan_demo(_: argparse.Namespace) -> int:
    reg = default_registry()
    agent = next(iter(reg.all()), None)
    if not agent:
        log.error("No agents registered")
        return 1

    transitions = [
        Transition(PlanStatus.DRAFT, PlanStatus.APPROVED, actor="user"),
        Transition(PlanStatus.APPROVED, PlanStatus.RUNNING, actor="system"),
        Transition(PlanStatus.RUNNING, PlanStatus.DONE, actor="system"),
    ]
    demo = {
        "agent": agent.name,
        "plan_status_flow": [
            {"from": t.from_status.value, "to": t.to_status.value, "actor": t.actor} for t in transitions
        ],
        "note": "Wire Convex persistence and real materialization in AgentBuilder phase.",
    }
    print(json.dumps(demo, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
