import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import fs from "fs-extra";

import { writeArtifacts } from "../../src/core/artifact.js";
import { approvePlan, createDraftPlan, savePlan, loadPlan } from "../../src/core/plan.js";
import { completeRun, createRun, logRunComplete, logRunStart, saveRun } from "../../src/core/run.js";
import { appendLog, readLog } from "../../src/utils/log.js";

describe("integration/core workflow", () => {
  const tmpDirs: string[] = [];

  afterEach(() => {
    while (tmpDirs.length > 0) {
      const d = tmpDirs.pop();
      if (d) fs.removeSync(d);
    }
  });

  it("persists plan lifecycle and run artifacts in local state", () => {
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), "maiztro-core-it-"));
    tmpDirs.push(workspace);

    const maiztroDir = path.join(workspace, ".maiztro");
    const plansDir = path.join(maiztroDir, "plans");
    const runsDir = path.join(maiztroDir, "runs");
    const runsLogPath = path.join(maiztroDir, "runs.log");
    fs.ensureDirSync(plansDir);
    fs.ensureDirSync(runsDir);

    const draft = createDraftPlan("Generate sample skill", "integration-test");
    draft.proposedArtifacts = [
      {
        id: "skill-main",
        type: "SKILL.md",
        path: `agents/${draft.id}/SKILL.md`,
        changeType: "create",
        preview: `# ${draft.id}\nIntent: Generate sample skill\n`,
      },
    ];

    const planPath = path.join(plansDir, `${draft.id}.json`);
    savePlan(planPath, draft);
    appendLog(runsLogPath, {
      timestamp: new Date().toISOString(),
      planId: draft.id,
      status: "draft",
      action: "plan_created",
      metadata: { intent: draft.intent },
    });

    const approved = approvePlan(loadPlan(planPath), "integration-user");
    savePlan(planPath, approved);
    appendLog(runsLogPath, {
      timestamp: new Date().toISOString(),
      planId: approved.id,
      status: "approved",
      action: "plan_approved",
      metadata: { approvedBy: approved.approvedBy },
    });

    const run = createRun(approved.id);
    logRunStart(runsLogPath, approved);
    const writes = writeArtifacts(workspace, approved, { backup: true });
    const finished = completeRun(
      run,
      writes.map((w) => ({
        id: w.artifact.id,
        type: w.artifact.type,
        path: w.artifact.path,
        changeType: w.artifact.changeType,
        sizeBytes: w.sizeBytes,
        status: "success" as const,
      })),
    );
    saveRun(path.join(runsDir, `${finished.id}.json`), finished);
    logRunComplete(runsLogPath, approved, finished);

    const writtenArtifact = path.join(workspace, writes[0].artifact.path);
    expect(fs.existsSync(writtenArtifact)).toBe(true);
    expect(fs.readFileSync(writtenArtifact, "utf8")).toContain("Intent:");

    const loggedActions = readLog(runsLogPath).map((e) => e.action);
    expect(loggedActions).toContain("plan_created");
    expect(loggedActions).toContain("plan_approved");
    expect(loggedActions).toContain("artifacts_write_started");
    expect(loggedActions).toContain("artifacts_write_completed");
  });
});

