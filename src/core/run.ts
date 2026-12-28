import { ArtifactWritten, Plan, Run, RunLogEntry } from "../types.js";
import { appendLog } from "../utils/log.js";
import { generateRunId } from "../types.js";
import { listFiles, readJSON, writeJSON } from "../utils/fs.js";

/**
 * Create a new run in executing state.
 */
export function createRun(planId: string, timestamp?: string): Run {
  const startedAt = timestamp ?? new Date().toISOString();
  return {
    id: generateRunId(planId, timestamp ? new Date(timestamp) : undefined),
    planId,
    status: "executing",
    startedAt,
    artifactsWritten: [],
    logs: [],
  };
}

/**
 * Mark a run as done and attach artifact write results.
 */
export function completeRun(run: Run, artifactsWritten: ArtifactWritten[]): Run {
  const completedAt = new Date().toISOString();
  const startedMs = Date.parse(run.startedAt);
  const completedMs = Date.parse(completedAt);

  return {
    ...run,
    status: "done",
    completedAt,
    durationMs:
      Number.isFinite(startedMs) && Number.isFinite(completedMs)
        ? Math.max(0, completedMs - startedMs)
        : undefined,
    artifactsWritten,
  };
}

/**
 * Mark a run as failed and attach an error message.
 */
export function failRun(run: Run, error: string): Run {
  const completedAt = new Date().toISOString();
  const startedMs = Date.parse(run.startedAt);
  const completedMs = Date.parse(completedAt);

  return {
    ...run,
    status: "failed",
    completedAt,
    durationMs:
      Number.isFinite(startedMs) && Number.isFinite(completedMs)
        ? Math.max(0, completedMs - startedMs)
        : undefined,
    error,
  };
}

function writeRunLog(logPath: string, entry: RunLogEntry): void {
  appendLog(logPath, entry);
}

/**
 * Append a run start entry to the JSONL run log.
 */
export function logRunStart(logPath: string, plan: Plan): void {
  writeRunLog(logPath, {
    timestamp: new Date().toISOString(),
    planId: plan.id,
    status: "executing",
    action: "artifacts_write_started",
    metadata: {
      artifactCount: plan.proposedArtifacts.length,
    },
  });
}

/**
 * Append a run completion entry to the JSONL run log.
 */
export function logRunComplete(logPath: string, plan: Plan, run: Run): void {
  writeRunLog(logPath, {
    timestamp: new Date().toISOString(),
    planId: plan.id,
    status: run.status,
    action: "artifacts_write_completed",
    metadata: {
      runId: run.id,
      artifactsWritten: run.artifactsWritten?.length ?? 0,
      durationMs: run.durationMs,
    },
  });
}

/**
 * Append a run failure entry to the JSONL run log.
 */
export function logRunError(logPath: string, plan: Plan, error: string): void {
  writeRunLog(logPath, {
    timestamp: new Date().toISOString(),
    planId: plan.id,
    status: "failed",
    action: "artifacts_write_failed",
    metadata: {
      error,
    },
  });
}

export function saveRun(filePath: string, run: Run): void {
  writeJSON(filePath, run, { pretty: true });
}

export function loadRun(filePath: string): Run {
  return readJSON<Run>(filePath);
}

export function listRunFiles(runsDir: string): string[] {
  return listFiles(runsDir, { recursive: false, filter: ".json" });
}

