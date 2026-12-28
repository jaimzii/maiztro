import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import fs from "fs-extra";

import {
  completeRun,
  createRun,
  failRun,
  listRunFiles,
  loadRun,
  logRunComplete,
  logRunError,
  logRunStart,
  saveRun,
} from "../../src/core/run.js";
import { Plan, Run } from "../../src/types.js";
import { readLog } from "../../src/utils/log.js";

function makeTmpDir(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), "maiztro-run-"));
}

function makePlan(): Plan {
  return {
    id: "plan-1",
    timestamp: "2026-05-06T00:00:00Z",
    intent: "test",
    status: "approved",
    proposedArtifacts: [
      {
        id: "a1",
        type: "SKILL.md",
        path: "src/a.md",
        changeType: "create",
        preview: "abc",
      },
    ],
  };
}

describe("core/run lifecycle", () => {
  it("createRun initializes executing run", () => {
    const run = createRun("plan-1", "2026-05-06T10:00:00Z");
    expect(run.planId).toBe("plan-1");
    expect(run.status).toBe("executing");
    expect(run.startedAt).toBe("2026-05-06T10:00:00Z");
    expect(run.artifactsWritten).toEqual([]);
  });

  it("completeRun sets done status and artifacts", () => {
    const run = createRun("plan-1", "2026-05-06T10:00:00Z");
    const done = completeRun(run, [
      {
        id: "a1",
        type: "SKILL.md",
        path: "src/a.md",
        changeType: "create",
        status: "success",
      },
    ]);
    expect(done.status).toBe("done");
    expect(done.completedAt).toBeTypeOf("string");
    expect(done.artifactsWritten).toHaveLength(1);
  });

  it("failRun sets failed status and error", () => {
    const run = createRun("plan-1");
    const failed = failRun(run, "boom");
    expect(failed.status).toBe("failed");
    expect(failed.error).toBe("boom");
    expect(failed.completedAt).toBeTypeOf("string");
  });
});

describe("core/run logging", () => {
  const tmpDirs: string[] = [];

  afterEach(() => {
    while (tmpDirs.length > 0) {
      const dir = tmpDirs.pop();
      if (dir) fs.removeSync(dir);
    }
  });

  it("writes start/complete/error entries to log", () => {
    const root = makeTmpDir();
    tmpDirs.push(root);
    const logPath = path.join(root, ".maiztro", "runs.log");
    const plan = makePlan();
    const run: Run = completeRun(createRun(plan.id), []);

    logRunStart(logPath, plan);
    logRunComplete(logPath, plan, run);
    logRunError(logPath, plan, "failed");

    const entries = readLog(logPath);
    expect(entries).toHaveLength(3);
    expect(entries[0].action).toBe("artifacts_write_started");
    expect(entries[1].action).toBe("artifacts_write_completed");
    expect(entries[2].action).toBe("artifacts_write_failed");
    expect(entries[2].metadata).toMatchObject({ error: "failed" });
  });

  it("saveRun/loadRun/listRunFiles round-trip", () => {
    const root = makeTmpDir();
    tmpDirs.push(root);
    const runsDir = path.join(root, ".maiztro", "runs");
    const run = createRun("plan-1", "2026-05-06T10:00:00Z");
    const runPath = path.join(runsDir, `${run.id}.json`);

    saveRun(runPath, run);
    const loaded = loadRun(runPath);
    expect(loaded.id).toBe(run.id);

    const files = listRunFiles(runsDir);
    expect(files).toContain(runPath);
  });
});

