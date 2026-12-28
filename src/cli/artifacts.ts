import path from "node:path";
import fs from "fs-extra";

import { generateArtifactDiff, writeArtifacts } from "../core/artifact.js";
import { loadPlan, savePlan, transitionPlanStatus } from "../core/plan.js";
import {
  completeRun,
  createRun,
  failRun,
  logRunComplete,
  logRunError,
  logRunStart,
  saveRun,
} from "../core/run.js";
import { commit, getCurrentBranch, isGitRepo, stageFiles } from "../core/git.js";
import { loadConfig } from "../utils/config.js";
import { readFile } from "../utils/fs.js";
import { ArtifactWritten } from "../types.js";

export type ArtifactsOutputFormat = "text" | "json" | "markdown";

export interface ArtifactsPreviewOptions {
  showDiffs: boolean;
  format: ArtifactsOutputFormat;
}

export interface ArtifactsWriteOptions {
  dryRun: boolean;
  gitCommit: boolean;
  backup: boolean;
  format: "text" | "json";
}

export interface ArtifactsCommandAdapter {
  preview(planFile: string, options: ArtifactsPreviewOptions): Promise<void>;
  write(planFile: string, options: ArtifactsWriteOptions): Promise<void>;
}

export interface ArtifactsHandlerDeps {
  adapter?: ArtifactsCommandAdapter;
}

function assertPathInsideWorkspace(workspace: string, candidate: string, label: string): void {
  const canonical = (p: string): string => {
    const resolved = path.resolve(p);
    try {
      return fs.realpathSync(resolved);
    } catch {
      // For not-yet-existing targets, canonicalize the nearest existing parent.
      const parent = path.dirname(resolved);
      try {
        return path.join(fs.realpathSync(parent), path.basename(resolved));
      } catch {
        return resolved;
      }
    }
  };

  const root = canonical(workspace);
  const target = canonical(candidate);
  const rel = path.relative(root, target);
  if (rel.startsWith("..") || path.isAbsolute(rel)) {
    throw new Error(`${label} must be inside workspace: ${target}`);
  }
}

export async function handleArtifactsPreview(
  planFile: string,
  options: ArtifactsPreviewOptions,
  deps: ArtifactsHandlerDeps = {},
): Promise<void> {
  if (deps.adapter) {
    await deps.adapter.preview(planFile, options);
    return;
  }

  const planPath = path.resolve(planFile);
  const plan = loadPlan(planPath);
  console.log(`Previewing artifacts for plan: ${plan.id}`);
  console.log(`  status: ${plan.status}`);
  console.log(`  count: ${plan.proposedArtifacts.length}`);

  for (const artifact of plan.proposedArtifacts) {
    const target = path.resolve(process.cwd(), artifact.path);
    const existing = (() => {
      try {
        return readFile(target);
      } catch {
        return undefined;
      }
    })();
    const diff = options.showDiffs ? generateArtifactDiff(artifact, existing) : "";
    console.log(`- ${artifact.path} (${artifact.changeType})`);
    if (options.showDiffs && diff) {
      console.log(diff.split("\n").slice(0, 8).join("\n"));
    }
  }
}

export async function handleArtifactsWrite(
  planFile: string,
  options: ArtifactsWriteOptions,
  deps: ArtifactsHandlerDeps = {},
): Promise<void> {
  if (deps.adapter) {
    await deps.adapter.write(planFile, options);
    return;
  }

  const workspace = process.cwd();
  const maiztroDir = path.join(workspace, ".maiztro");
  const configPath = path.join(maiztroDir, "config.json");
  const runsLogPath = path.join(maiztroDir, "runs.log");
  const runsDir = path.join(maiztroDir, "runs");
  const planPath = path.resolve(planFile);
  assertPathInsideWorkspace(workspace, planPath, "Plan path");
  const plan = loadPlan(planPath);

  const config = loadConfig(configPath);
  if (!config) {
    throw new Error("Missing config. Run 'maiztro init' first.");
  }

  const approvalRequired = config.approval.required && (config.approval.gate === "cli" || config.approval.gate === "both" || config.approval.gate === undefined);
  if (approvalRequired && plan.status !== "approved") {
    throw new Error(
      `Cannot write artifacts: plan '${plan.id}' is '${plan.status}'. Run 'maiztro plan:approve ${plan.id}' first.`,
    );
  }

  if (options.dryRun) {
    await handleArtifactsPreview(planPath, { showDiffs: true, format: "text" }, deps);
    return;
  }

  const run = createRun(plan.id);
  logRunStart(runsLogPath, plan);

  try {
    const executingPlan = transitionPlanStatus(plan, "executing");
    savePlan(planPath, executingPlan);

    for (const artifact of plan.proposedArtifacts) {
      const artifactTarget = path.resolve(workspace, artifact.path);
      assertPathInsideWorkspace(workspace, artifactTarget, `Artifact path '${artifact.path}'`);
    }

    const writes = writeArtifacts(workspace, plan, { backup: options.backup });
    const artifactsWritten: ArtifactWritten[] = writes.map((w) => ({
      id: w.artifact.id,
      type: w.artifact.type,
      path: w.artifact.path,
      changeType: w.artifact.changeType,
      sizeBytes: w.sizeBytes,
      status: "success",
    }));

    let finishedRun = completeRun(run, artifactsWritten);
    const donePlan = transitionPlanStatus(executingPlan, "done");
    savePlan(planPath, donePlan);

    if (options.gitCommit && config.git?.enabled && isGitRepo(workspace)) {
      const files = writes.map((w) => path.relative(workspace, w.absolutePath));
      stageFiles(workspace, files);
      const message = `feat(artifacts): materialize plan ${plan.id}`;
      const hash = commit(workspace, message);
      if (hash) {
        finishedRun = {
          ...finishedRun,
          gitCommit: {
            branch: getCurrentBranch(workspace),
            hash,
            message,
          },
        };
      }
    }

    saveRun(path.join(runsDir, `${finishedRun.id}.json`), finishedRun);
    logRunComplete(runsLogPath, donePlan, finishedRun);

    if (options.format === "json") {
      console.log(
        JSON.stringify(
          {
            ok: true,
            command: "artifacts:write",
            plan: {
              id: plan.id,
              status: donePlan.status,
            },
            run: {
              id: finishedRun.id,
              status: finishedRun.status,
              path: path.join(runsDir, `${finishedRun.id}.json`),
            },
            filesWritten: writes.map((w) => ({
              id: w.artifact.id,
              path: w.artifact.path,
              sizeBytes: w.sizeBytes,
            })),
          },
          null,
          2,
        ),
      );
      return;
    }

    console.log("Artifacts written");
    console.log(`  plan: ${plan.id}`);
    console.log(`  files: ${writes.length}`);
    console.log(`  runId: ${finishedRun.id}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const failedRun = failRun(run, message);
    logRunError(runsLogPath, plan, message);
    saveRun(path.join(runsDir, `${failedRun.id}.json`), failedRun);
    throw error;
  }
}

