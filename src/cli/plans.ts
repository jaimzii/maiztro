import path from "node:path";

import { listFiles, readJSON } from "../utils/fs.js";
import { Plan } from "../types.js";

export type PlansOutputFormat = "text" | "json" | "csv";
export type PlanViewOutputFormat = "text" | "json";

export interface PlansListOptions {
  status?: "draft" | "approved" | "executing" | "done" | "failed";
  format: PlansOutputFormat;
}

export interface PlansViewOptions {
  format: PlanViewOutputFormat;
}

export interface PlansCommandAdapter {
  list(options: PlansListOptions): Promise<void>;
  view(planId: string, options: PlansViewOptions): Promise<void>;
}

export interface PlansHandlerDeps {
  adapter?: PlansCommandAdapter;
}

export async function handlePlansList(
  options: PlansListOptions,
  deps: PlansHandlerDeps = {},
): Promise<void> {
  if (deps.adapter) {
    await deps.adapter.list(options);
    return;
  }

  const plansDir = path.join(process.cwd(), ".maiztro", "plans");
  const files = listFiles(plansDir, { filter: ".json" });
  const plans = files.map((f) => readJSON<Plan>(f)).filter((p) => !options.status || p.status === options.status);

  if (options.format === "json") {
    console.log(JSON.stringify(plans, null, 2));
    return;
  }

  for (const plan of plans) {
    console.log(`${plan.id}\t${plan.status}\t${plan.timestamp}`);
  }
  console.log(`Total plans: ${plans.length}`);
}

export async function handlePlansView(
  planId: string,
  options: PlansViewOptions,
  deps: PlansHandlerDeps = {},
): Promise<void> {
  if (deps.adapter) {
    await deps.adapter.view(planId, options);
    return;
  }

  const planPath = path.join(process.cwd(), ".maiztro", "plans", `${planId}.json`);
  const plan = readJSON<Plan>(planPath);
  if (options.format === "json") {
    console.log(JSON.stringify(plan, null, 2));
    return;
  }
  console.log(`Plan: ${plan.id}`);
  console.log(`  status: ${plan.status}`);
  console.log(`  intent: ${plan.intent}`);
  console.log(`  artifacts: ${plan.proposedArtifacts.length}`);
}

