import path from "node:path";

import { approvePlan, createDraftPlan, loadPlan, savePlan, validatePlanData } from "../core/plan.js";
import { appendLog } from "../utils/log.js";
import { fileExists, readJSON } from "../utils/fs.js";
import { MODEL_NAMES, ModelName, generatePlanId } from "../types.js";

export interface PlanCreateOptions {
  intent: string;
  output?: string;
  model?: string;
  autoSave: boolean;
  format: "text" | "json";
}

export interface PlanValidateOptions {
  strict: boolean;
  format: "text" | "json";
}

export interface PlanApproveOptions {
  reason?: string;
  format: "text" | "json";
}

export interface PlanCommandAdapter {
  create(options: PlanCreateOptions): Promise<void>;
  validate(planFile: string, options: PlanValidateOptions): Promise<void>;
  approve(planIdOrPath: string, options: PlanApproveOptions): Promise<void>;
}

export interface PlanHandlerDeps {
  adapter?: PlanCommandAdapter;
}

export async function handlePlanCreate(
  options: PlanCreateOptions,
  deps: PlanHandlerDeps = {},
): Promise<void> {
  if (deps.adapter) {
    await deps.adapter.create(options);
    return;
  }

  const model =
    options.model && (MODEL_NAMES as readonly string[]).includes(options.model)
      ? (options.model as ModelName)
      : undefined;
  const workspace = process.cwd();
  const generatedId = generatePlanId(options.intent);
  const defaultOutput = path.join(workspace, ".maiztro", "plans", `${generatedId}.json`);
  const outputPath = path.resolve(options.output ?? defaultOutput);

  const plansDir = path.resolve(workspace, ".maiztro", "plans");
  const outputDir = path.dirname(outputPath);
  const isUnderPlansDir = path.relative(plansDir, outputDir) === "";
  const idFromOutput =
    isUnderPlansDir && outputPath.endsWith(".json")
      ? path.basename(outputPath, ".json")
      : undefined;

  const plan = createDraftPlan(options.intent, "cli", { model, planId: idFromOutput });

  if (options.autoSave) {
    savePlan(outputPath, plan);
  }

  const runsLogPath = path.join(workspace, ".maiztro", "runs.log");
  appendLog(runsLogPath, {
    timestamp: new Date().toISOString(),
    planId: plan.id,
    status: "draft",
    action: "plan_created",
    metadata: { intent: options.intent, outputPath },
  });

  if (options.format === "json") {
    console.log(
      JSON.stringify(
        {
          ok: true,
          command: "plan:create",
          plan: {
            id: plan.id,
            status: plan.status,
            outputPath,
          },
        },
        null,
        2,
      ),
    );
    return;
  }

  console.log("Plan created");
  console.log(`  id: ${plan.id}`);
  console.log(`  status: ${plan.status}`);
  console.log(`  artifacts: ${plan.proposedArtifacts.length}`);
  console.log(`  output: ${outputPath}`);
}

export async function handlePlanValidate(
  planFile: string,
  options: PlanValidateOptions,
  deps: PlanHandlerDeps = {},
): Promise<void> {
  if (deps.adapter) {
    await deps.adapter.validate(planFile, options);
    return;
  }

  const target = path.resolve(planFile);
  const parsed = readJSON<unknown>(target);
  const result = validatePlanData(parsed);
  if (!result.valid) {
    throw new Error(`Validation failed: ${result.errors.join("; ")}`);
  }

  const plan = parsed as { id: string; status: string; proposedArtifacts: unknown[] };

  if (options.format === "json") {
    console.log(
      JSON.stringify(
        {
          ok: true,
          command: "plan:validate",
          validation: {
            valid: true,
            strict: options.strict,
          },
          plan: {
            id: plan.id,
            status: plan.status,
            artifacts: plan.proposedArtifacts.length,
          },
        },
        null,
        2,
      ),
    );
    return;
  }

  console.log("Plan valid");
  console.log(`  id: ${plan.id}`);
  console.log(`  status: ${plan.status}`);
  console.log(`  artifacts: ${plan.proposedArtifacts.length}`);
  if (options.strict) {
    console.log("  strict mode: enabled");
  }
}

export async function handlePlanApprove(
  planIdOrPath: string,
  options: PlanApproveOptions,
  deps: PlanHandlerDeps = {},
): Promise<void> {
  if (deps.adapter) {
    await deps.adapter.approve(planIdOrPath, options);
    return;
  }

  const workspace = process.cwd();
  const asPath = path.resolve(planIdOrPath);
  const planPath = fileExists(asPath)
    ? asPath
    : path.join(workspace, ".maiztro", "plans", `${planIdOrPath}.json`);

  const plan = loadPlan(planPath);
  const approved = approvePlan(plan, process.env.USER ?? "cli-user", options.reason);
  savePlan(planPath, approved);

  const runsLogPath = path.join(workspace, ".maiztro", "runs.log");
  appendLog(runsLogPath, {
    timestamp: new Date().toISOString(),
    planId: approved.id,
    status: "approved",
    action: "plan_approved",
    metadata: { approvedBy: approved.approvedBy, reason: options.reason ?? null },
  });

  if (options.format === "json") {
    console.log(
      JSON.stringify(
        {
          ok: true,
          command: "plan:approve",
          plan: {
            id: approved.id,
            status: approved.status,
            path: planPath,
            approvedBy: approved.approvedBy ?? null,
          },
          reason: options.reason ?? null,
        },
        null,
        2,
      ),
    );
    return;
  }

  console.log("Plan approved");
  console.log(`  id: ${approved.id}`);
  console.log(`  file: ${planPath}`);
  console.log(`  reason: ${options.reason ?? "(none)"}`);
}

