from maiztro.agents.registry import default_registry
from maiztro.orchestration.lifecycle import PlanStatus


def test_default_registry_has_agents():
    reg = default_registry()
    assert len(reg.all()) >= 1


def test_plan_status_values():
    assert PlanStatus.DRAFT.value == "draft"
