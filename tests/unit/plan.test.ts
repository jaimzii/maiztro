import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import fs from "fs-extra";

import {
  approvePlan,
  canTransitionPlanStatus,
  createDraftPlan,
  deserializePlan,
  loadPlan,
  savePlan,
  serializePlan,
  transitionPlanStatus,
  validatePlanData,
} from "../../src/core/plan.js";
import { Plan } from "../../src/types.js";

function makeTmpDir(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), "maiztro-plan-"));
}

function makePlan(status: Plan["status"] = "draft"): Plan {
  return {
    id: "hn-agent-v1",
    timestamp: "2026-05-06T14:32:00Z",
    intent: "Build a HN summary agent",
    status,
    proposedArtifacts: [
      {
        id: "skill-main",
        type: "SKILL.md",
        path: "src/agents/hn/SKILL.md",
        changeType: "create",
        preview: "# Skill",
      },
    ],
  };
}

describe("core/plan validation + serialization", () => {
  it("createDraftPlan builds a draft with generated artifact", () => {
    const plan = createDraftPlan("Build a HN summary agent");
    expect(plan.status).toBe("draft");
    expect(plan.id).toContain("-v1");
    expect(plan.proposedArtifacts.length).toBeGreaterThan(1);
    expect(plan.proposedArtifacts.some((a) => a.type === "SKILL.md")).toBe(true);
    expect(plan.proposedArtifacts.some((a) => a.type === "config.json")).toBe(true);
    expect(plan.proposedArtifacts.some((a) => a.type === "README.md")).toBe(true);
  });

  it("createDraftPlan is deterministic for equivalent intents", () => {
    const one = createDraftPlan("Create Daily Slack Agent");
    const two = createDraftPlan("Create Daily Slack Agent");
    expect(one.id).toBe(two.id);
    expect(one.proposedArtifacts.map((a) => `${a.type}:${a.path}`)).toEqual(
      two.proposedArtifacts.map((a) => `${a.type}:${a.path}`),
    );
  });

  it("createDraftPlan honors explicit planId override when provided", () => {
    const plan = createDraftPlan("Any intent", "cli", { planId: "custom-plan-id" });
    expect(plan.id).toBe("custom-plan-id");
    expect(plan.proposedArtifacts.every((a) => a.path.includes("custom-plan-id"))).toBe(true);
  });

  it("validatePlanData accepts valid plan", () => {
    const result = validatePlanData(makePlan());
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it("validatePlanData rejects missing/invalid data", () => {
    const result = validatePlanData({ id: "", status: "wrong" });
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it("serializePlan and deserializePlan round-trip", () => {
    const plan = makePlan("approved");
    const json = serializePlan(plan);
    const parsed = deserializePlan(json);
    expect(parsed).toEqual(plan);
  });

  it("deserializePlan throws on invalid JSON", () => {
    expect(() => deserializePlan("{bad json")).toThrow(/Failed to parse plan JSON/);
  });

  it("deserializePlan throws on invalid plan payload", () => {
    expect(() => deserializePlan(JSON.stringify({ hello: "world" }))).toThrow(/Invalid plan data/);
  });

  it("approvePlan transitions to approved with approver and reason", () => {
    const approved = approvePlan(makePlan("draft"), "alice", "ready");
    expect(approved.status).toBe("approved");
    expect(approved.approvedBy).toBe("alice");
    expect(approved.notes).toContain("Approval reason: ready");
  });
});

describe("core/plan filesystem boundaries", () => {
  const tmpDirs: string[] = [];

  afterEach(() => {
    while (tmpDirs.length > 0) {
      const dir = tmpDirs.pop();
      if (dir) fs.removeSync(dir);
    }
  });

  it("savePlan and loadPlan round-trip from disk", () => {
    const root = makeTmpDir();
    tmpDirs.push(root);
    const filePath = path.join(root, ".maiztro", "plans", "p1.json");
    const plan = makePlan();

    savePlan(filePath, plan);
    const loaded = loadPlan(filePath);

    expect(loaded).toEqual(plan);
  });

  it("savePlan rejects invalid plan", () => {
    const root = makeTmpDir();
    tmpDirs.push(root);
    const filePath = path.join(root, "plan.json");

    expect(() => savePlan(filePath, { id: "only-id" } as unknown as Plan)).toThrow(
      /Refusing to save invalid plan/,
    );
  });

  it("loadPlan rejects invalid plan data on disk", () => {
    const root = makeTmpDir();
    tmpDirs.push(root);
    const filePath = path.join(root, "plan.json");
    fs.writeFileSync(filePath, JSON.stringify({ nope: true }), "utf8");

    expect(() => loadPlan(filePath)).toThrow(/Invalid plan at/);
  });
});

describe("core/plan lifecycle transitions", () => {
  it("allows lifecycle transitions draft -> approved -> executing -> done", () => {
    const draft = makePlan("draft");
    const approved = transitionPlanStatus(draft, "approved");
    const executing = transitionPlanStatus(approved, "executing");
    const done = transitionPlanStatus(executing, "done");

    expect(approved.status).toBe("approved");
    expect(approved.approvedAt).toBeTypeOf("string");
    expect(executing.status).toBe("executing");
    expect(done.status).toBe("done");
  });

  it("allows executing -> failed", () => {
    const failed = transitionPlanStatus(makePlan("executing"), "failed");
    expect(failed.status).toBe("failed");
  });

  it("rejects invalid transitions", () => {
    expect(() => transitionPlanStatus(makePlan("draft"), "executing")).toThrow(
      /Invalid plan status transition/,
    );
    expect(() => transitionPlanStatus(makePlan("done"), "approved")).toThrow(
      /Invalid plan status transition/,
    );
    expect(() => transitionPlanStatus(makePlan("failed"), "done")).toThrow(
      /Invalid plan status transition/,
    );
  });

  it("canTransitionPlanStatus reflects allowed edges", () => {
    expect(canTransitionPlanStatus("draft", "approved")).toBe(true);
    expect(canTransitionPlanStatus("approved", "executing")).toBe(true);
    expect(canTransitionPlanStatus("executing", "done")).toBe(true);
    expect(canTransitionPlanStatus("executing", "failed")).toBe(true);
    expect(canTransitionPlanStatus("approved", "done")).toBe(false);
    expect(canTransitionPlanStatus("done", "failed")).toBe(false);
  });
});

