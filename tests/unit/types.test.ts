import { describe, expect, it } from "vitest";

import {
  APPROVAL_GATES,
  ARTIFACT_TYPES,
  CHANGE_TYPES,
  COMPLEXITIES,
  LOG_LEVELS,
  MODEL_NAMES,
  PLAN_STATUSES,
  formatPlanStatus,
  generatePlanId,
  generateRunId,
  validateConfig,
  validatePlan,
} from "../../src/types";

describe("validatePlan", () => {
  it("accepts a minimal valid plan (required fields only)", () => {
    const plan = {
      id: "hn-agent-v1",
      timestamp: "2026-05-06T14:32:00Z",
      intent: "Build an agent that fetches HackerNews daily",
      status: "draft",
      proposedArtifacts: [
        {
          id: "skill-main",
          type: "SKILL.md",
          path: "src/agents/hn-summarizer/SKILL.md",
          changeType: "create",
          preview: "# Skill",
        },
      ],
    };

    const result = validatePlan(plan);
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it("accepts optional fields when they are valid", () => {
    const plan = {
      id: "my-plan-v2",
      timestamp: "2026-05-06T14:32:00Z",
      intent: "Something",
      status: "approved",
      proposedArtifacts: [],
      metadata: {
        complexity: "high",
        estimatedTokens: 1234,
        recommendedModel: "claude-sonnet-4",
        estimatedCost: 0.12,
        tools: ["web-scraper", "slack-api"],
      },
      notes: "Be careful",
      createdBy: "AgentBuilder",
      approvedBy: null,
      approvedAt: null,
    };

    const result = validatePlan(plan);
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it("rejects non-object input", () => {
    const result = validatePlan(null);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain("Plan must be an object");
  });

  it("rejects missing required fields", () => {
    const result = validatePlan({});
    expect(result.valid).toBe(false);

    expect(result.errors).toContain("Field 'id' is required and must be a non-empty string");
    expect(result.errors).toContain("Field 'timestamp' is required and must be a non-empty string (ISO 8601)");
    expect(result.errors).toContain("Field 'intent' is required and must be a non-empty string");
    expect(result.errors).toContain(`Field 'status' must be one of: ${PLAN_STATUSES.join(", ")}`);
    expect(result.errors).toContain("Field 'proposedArtifacts' is required and must be an array");
  });

  it("rejects invalid status enum", () => {
    const plan = {
      id: "x",
      timestamp: "2026-05-06T14:32:00Z",
      intent: "y",
      status: "invalid",
      proposedArtifacts: [],
    };

    const result = validatePlan(plan);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain(`Field 'status' must be one of: ${PLAN_STATUSES.join(", ")}`);
  });

  it("rejects invalid timestamp format", () => {
    const plan = {
      id: "x",
      timestamp: "not-a-date",
      intent: "y",
      status: "draft",
      proposedArtifacts: [],
    };

    const result = validatePlan(plan);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain("Field 'timestamp' must be a valid ISO 8601 date-time string");
  });

  it("rejects proposedArtifacts entries with wrong shapes", () => {
    const plan = {
      id: "x",
      timestamp: "2026-05-06T14:32:00Z",
      intent: "y",
      status: "draft",
      proposedArtifacts: [
        null,
        {
          id: "",
          type: "NOPE",
          path: 123,
          changeType: "nope",
          preview: 456,
        },
      ],
    };

    const result = validatePlan(plan);
    expect(result.valid).toBe(false);

    expect(result.errors).toContain("Field 'proposedArtifacts[0]' must be an object");
    expect(result.errors).toContain("Field 'proposedArtifacts[1].id' is required and must be a non-empty string");
    expect(result.errors).toContain(`Field 'proposedArtifacts[1].type' must be one of: ${ARTIFACT_TYPES.join(", ")}`);
    expect(result.errors).toContain("Field 'proposedArtifacts[1].path' is required and must be a non-empty string");
    expect(result.errors).toContain(
      `Field 'proposedArtifacts[1].changeType' must be one of: ${CHANGE_TYPES.join(", ")}`
    );
    expect(result.errors).toContain("Field 'proposedArtifacts[1].preview' is required and must be a string");
  });

  it("rejects invalid metadata fields", () => {
    const plan = {
      id: "x",
      timestamp: "2026-05-06T14:32:00Z",
      intent: "y",
      status: "draft",
      proposedArtifacts: [],
      metadata: {
        complexity: "NOPE",
        estimatedTokens: Infinity,
        recommendedModel: "",
        estimatedCost: NaN,
        tools: ["ok", "", 123],
      },
    };

    const result = validatePlan(plan);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain(`Field 'metadata.complexity' must be one of: ${COMPLEXITIES.join(", ")}`);
    expect(result.errors).toContain("Field 'metadata.estimatedTokens' must be a finite number if provided");
    expect(result.errors).toContain("Field 'metadata.recommendedModel' must be a non-empty string if provided");
    expect(result.errors).toContain("Field 'metadata.estimatedCost' must be a finite number if provided");
    expect(result.errors).toContain("Field 'metadata.tools[1]' must be a non-empty string");
    expect(result.errors).toContain("Field 'metadata.tools[2]' must be a non-empty string");
  });

  it("rejects empty strings for required fields", () => {
    const plan = {
      id: "   ",
      timestamp: "   ",
      intent: "",
      status: "draft",
      proposedArtifacts: [],
    };

    const result = validatePlan(plan);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain("Field 'id' is required and must be a non-empty string");
    expect(result.errors).toContain("Field 'timestamp' is required and must be a non-empty string (ISO 8601)");
    expect(result.errors).toContain("Field 'intent' is required and must be a non-empty string");
  });
});

describe("validateConfig", () => {
  it("accepts a minimal valid config (schema required fields)", () => {
    const config = {
      user: "you@example.com",
      workspace: "/Users/you/workspace",
      models: {
        default: "claude-sonnet-4",
      },
      approval: {
        required: true,
      },
    };

    const result = validateConfig(config);
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it("accepts optional config sections when valid", () => {
    const config = {
      user: "you@example.com",
      workspace: "/Users/you/workspace",
      models: {
        default: "claude-opus-4",
        agentBuilder: "claude-sonnet-4",
        skillBuilder: "claude-haiku",
      },
      approval: {
        required: true,
        gate: "cli",
      },
      git: {
        enabled: true,
        autoCommit: false,
        branchPrefix: "agent/",
        commitTemplate: "feat(agents): {agent} (plan: {planId})",
      },
      logging: {
        level: "info",
        file: ".maiztro/runs.log",
        verbose: false,
      },
    };

    const result = validateConfig(config);
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it("rejects non-object input", () => {
    const result = validateConfig("nope");
    expect(result.valid).toBe(false);
    expect(result.errors).toContain("Config must be an object");
  });

  it("rejects missing required fields", () => {
    const result = validateConfig({});
    expect(result.valid).toBe(false);
    expect(result.errors).toContain("Field 'user' is required and must be a non-empty string");
    expect(result.errors).toContain("Field 'workspace' is required and must be a non-empty string");
    expect(result.errors).toContain("Field 'models' is required and must be an object");
    expect(result.errors).toContain("Field 'approval' is required and must be an object");
  });

  it("rejects invalid enums and bad field types", () => {
    const config = {
      user: "",
      workspace: 123,
      models: {
        default: "NOPE",
        agentBuilder: "NOPE2",
        skillBuilder: "NOPE3",
      },
      approval: {
        required: "true",
        gate: "NOPE",
      },
      git: {
        enabled: "yes",
        autoCommit: "no",
        branchPrefix: "",
        commitTemplate: "",
      },
      logging: {
        level: "NOPE",
        file: "",
        verbose: "false",
      },
    };

    const result = validateConfig(config);
    expect(result.valid).toBe(false);

    expect(result.errors).toContain("Field 'user' is required and must be a non-empty string");
    expect(result.errors).toContain("Field 'workspace' is required and must be a non-empty string");
    expect(result.errors).toContain(`Field 'models.default' is required and must be one of: ${MODEL_NAMES.join(", ")}`);
    expect(result.errors).toContain(`Field 'models.agentBuilder' must be one of: ${MODEL_NAMES.join(", ")}`);
    expect(result.errors).toContain(`Field 'models.skillBuilder' must be one of: ${MODEL_NAMES.join(", ")}`);
    expect(result.errors).toContain("Field 'approval.required' is required and must be a boolean");
    expect(result.errors).toContain(`Field 'approval.gate' must be one of: ${APPROVAL_GATES.join(", ")}`);
    expect(result.errors).toContain("Field 'git.enabled' must be a boolean if provided");
    expect(result.errors).toContain("Field 'git.autoCommit' must be a boolean if provided");
    expect(result.errors).toContain("Field 'git.branchPrefix' must be a non-empty string if provided");
    expect(result.errors).toContain("Field 'git.commitTemplate' must be a non-empty string if provided");
    expect(result.errors).toContain(`Field 'logging.level' must be one of: ${LOG_LEVELS.join(", ")}`);
    expect(result.errors).toContain("Field 'logging.file' must be a non-empty string if provided");
    expect(result.errors).toContain("Field 'logging.verbose' must be a boolean if provided");
  });
});

describe("utilities", () => {
  it("generatePlanId slugifies and appends -v1 when missing", () => {
    expect(generatePlanId("Build an agent that fetches HackerNews daily")).toMatch(/-v1$/);
  });

  it("generatePlanId preserves existing -vN suffix", () => {
    expect(generatePlanId("my-plan-v3")).toBe("my-plan-v3");
  });

  it("generatePlanId falls back when intent is empty-ish", () => {
    expect(generatePlanId("   ")).toBe("plan-v1");
  });

  it("generateRunId follows YYYY-MM-DD-HHMMSS-planId format (UTC)", () => {
    const d = new Date(Date.UTC(2026, 4, 6, 14, 36, 35)); // May is month 4 (0-based)
    expect(generateRunId("hn-agent-v1", d)).toBe("2026-05-06-143635-hn-agent-v1");
  });

  it("generateRunId slugifies planId input", () => {
    const d = new Date(Date.UTC(2026, 4, 6, 14, 36, 35));
    expect(generateRunId("Weird Plan Id!!", d)).toBe("2026-05-06-143635-weird-plan-id");
  });

  it("formatPlanStatus title-cases the status", () => {
    expect(formatPlanStatus("draft")).toBe("Draft");
    expect(formatPlanStatus("approved")).toBe("Approved");
  });
});

