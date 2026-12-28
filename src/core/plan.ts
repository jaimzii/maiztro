import { readJSON, writeJSON } from "../utils/fs.js";
import {
  Plan,
  ProposedArtifact,
  ModelName,
  PlanStatus,
  ValidationResult,
  generatePlanId,
  validatePlan as validatePlanSchema,
} from "../types.js";

const ALLOWED_TRANSITIONS: Record<PlanStatus, PlanStatus[]> = {
  draft: ["approved"],
  approved: ["executing"],
  executing: ["done", "failed"],
  done: [],
  failed: [],
};

/**
 * Validate unknown input as a Plan using shared schema logic.
 */
export function validatePlanData(plan: Plan | unknown): ValidationResult {
  return validatePlanSchema(plan);
}

/**
 * Deserialize JSON into a validated Plan.
 * @throws If JSON cannot be parsed or the payload is not a valid Plan.
 */
export function deserializePlan(json: string): Plan {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    throw new Error(`Failed to parse plan JSON: ${msg}`);
  }

  const result = validatePlanData(parsed);
  if (!result.valid) {
    throw new Error(`Invalid plan data: ${result.errors.join("; ")}`);
  }

  return parsed as Plan;
}

/**
 * Serialize a Plan to pretty-printed JSON.
 * @throws If plan validation fails.
 */
export function serializePlan(plan: Plan): string {
  const result = validatePlanData(plan);
  if (!result.valid) {
    throw new Error(`Cannot serialize invalid plan: ${result.errors.join("; ")}`);
  }
  return `${JSON.stringify(plan, null, 2)}\n`;
}

/**
 * Load a Plan from disk and validate it.
 * @throws If file is missing/unreadable or plan is invalid.
 */
export function loadPlan(filePath: string): Plan {
  const parsed = readJSON<unknown>(filePath);
  const result = validatePlanData(parsed);
  if (!result.valid) {
    throw new Error(`Invalid plan at '${filePath}': ${result.errors.join("; ")}`);
  }
  return parsed as Plan;
}

/**
 * Save a Plan to disk in pretty JSON format.
 * @throws If plan is invalid.
 */
export function savePlan(filePath: string, plan: Plan): void {
  const result = validatePlanData(plan);
  if (!result.valid) {
    throw new Error(`Refusing to save invalid plan: ${result.errors.join("; ")}`);
  }
  writeJSON(filePath, plan, { pretty: true });
}

/**
 * Check if a status transition is legal in the plan lifecycle.
 */
export function canTransitionPlanStatus(from: PlanStatus, to: PlanStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

function inferScheduleFromIntent(intent: string): string {
  const lower = intent.toLowerCase();
  if (lower.includes("hourly") || lower.includes("every hour")) return "0 * * * *";
  if (lower.includes("weekly") || lower.includes("every week")) return "0 9 * * 1";
  if (lower.includes("daily") || lower.includes("every day")) return "0 9 * * *";
  return "manual";
}

function inferOutputFromIntent(intent: string): "file" | "slack" | "discord" | "console" {
  const lower = intent.toLowerCase();
  if (lower.includes("slack")) return "slack";
  if (lower.includes("discord")) return "discord";
  if (lower.includes("console") || lower.includes("stdout")) return "console";
  return "file";
}

function buildDefaultArtifacts(planId: string, intent: string): ProposedArtifact[] {
  const base = `agents/${planId}`;
  const schedule = inferScheduleFromIntent(intent);
  const output = inferOutputFromIntent(intent);

  const artifacts: ProposedArtifact[] = [
    {
      id: "skill-main",
      type: "SKILL.md",
      path: `${base}/SKILL.md`,
      changeType: "create",
      preview: `# ${planId}\n\n**Description:** ${intent}\n\n## Workflow\n1. Read configured inputs.\n2. Process the request according to intent.\n3. Emit output via configured target.\n`,
    },
    {
      id: "config-main",
      type: "config.json",
      path: `${base}/config.json`,
      changeType: "create",
      preview: `${JSON.stringify(
        {
          name: planId,
          intent,
          schedule,
          output,
          retryPolicy: { maxAttempts: 3, backoffMs: 1000 },
        },
        null,
        2,
      )}\n`,
    },
    {
      id: "readme-main",
      type: "README.md",
      path: `${base}/README.md`,
      changeType: "create",
      preview: `# ${planId}\n\n## Intent\n${intent}\n\n## Files\n- SKILL.md\n- config.json\n\n## Runbook\n1. Validate plan\n2. Approve plan\n3. Write artifacts\n`,
    },
  ];

  const lower = intent.toLowerCase();
  if (lower.includes("agent") || lower.includes("automation") || lower.includes("workflow")) {
    artifacts.push({
      id: "agent-main",
      type: "AGENT.md",
      path: `${base}/AGENT.md`,
      changeType: "create",
      preview: `# Agent Contract\n\n- **id:** ${planId}\n- **intent:** ${intent}\n- **entrypoint:** SKILL.md\n- **config:** config.json\n`,
    });
  }

  return artifacts;
}

/**
 * Transition a plan to a new status while enforcing legal lifecycle edges.
 * Lifecycle: draft -> approved -> executing -> done/failed.
 * @throws If transition is not legal.
 */
export function transitionPlanStatus(plan: Plan, to: PlanStatus): Plan {
  if (!canTransitionPlanStatus(plan.status, to)) {
    throw new Error(
      `Invalid plan status transition: '${plan.status}' -> '${to}'. ` +
        "Allowed lifecycle: draft -> approved -> executing -> done/failed.",
    );
  }

  const next: Plan = { ...plan, status: to };
  if (to === "approved") {
    next.approvedAt = new Date().toISOString();
    if (next.approvedBy === undefined) next.approvedBy = null;
  }

  return next;
}

export function createDraftPlan(
  intent: string,
  createdBy = "cli",
  options?: { model?: ModelName; proposedArtifacts?: ProposedArtifact[]; planId?: string },
): Plan {
  const id = options?.planId ?? generatePlanId(intent);
  const proposedArtifacts = options?.proposedArtifacts ?? buildDefaultArtifacts(id, intent);

  return {
    id,
    timestamp: new Date().toISOString(),
    intent,
    status: "draft",
    proposedArtifacts,
    metadata: options?.model ? { recommendedModel: options.model } : undefined,
    createdBy,
  };
}

export function approvePlan(plan: Plan, approver: string, reason?: string): Plan {
  const approved = transitionPlanStatus(plan, "approved");
  approved.approvedBy = approver;
  if (reason) {
    approved.notes = approved.notes ? `${approved.notes}\nApproval reason: ${reason}` : `Approval reason: ${reason}`;
  }
  return approved;
}

