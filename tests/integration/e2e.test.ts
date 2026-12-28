import { execSync, spawnSync } from "node:child_process";
import fs from "fs-extra";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeAll, describe, expect, it } from "vitest";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, "../..");

const tmpDirs: string[] = [];
afterEach(() => {
  while (tmpDirs.length > 0) {
    const d = tmpDirs.pop();
    if (d) fs.removeSync(d);
  }
});

beforeAll(() => {
  execSync("npm run build", { cwd: repoRoot, stdio: "pipe" });
});

function runInWorkspace(workspace: string, args: string[]) {
  return spawnSync("node", [path.join(repoRoot, "dist/cli/index.js"), ...args], {
    cwd: workspace,
    encoding: "utf8",
  });
}

function extractField(output: string, field: string): string {
  const re = new RegExp(`^\\s*${field}:\\s*(.+)$`, "m");
  const match = output.match(re);
  if (!match) {
    throw new Error(`Field '${field}' not found in output: ${output}`);
  }
  return match[1].trim();
}

describe("integration/e2e release smoke", () => {
  it("runs full lifecycle from init to run inspection", () => {
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), "maiztro-e2e-"));
    tmpDirs.push(workspace);

    expect(runInWorkspace(workspace, ["init"]).status).toBe(0);
    expect(
      runInWorkspace(workspace, [
        "plan:create",
        "--intent",
        "Release smoke flow",
        "--output",
        ".maiztro/plans/release-smoke.json",
      ]).status,
    ).toBe(0);
    expect(runInWorkspace(workspace, ["plan:validate", ".maiztro/plans/release-smoke.json"]).status).toBe(0);
    const releasePlan = fs.readJSONSync(path.join(workspace, ".maiztro", "plans", "release-smoke.json"));
    expect(releasePlan.id).toBe("release-smoke");
    expect(runInWorkspace(workspace, ["plan:approve", ".maiztro/plans/release-smoke.json"]).status).toBe(0);

    const write = runInWorkspace(workspace, ["artifacts:write", ".maiztro/plans/release-smoke.json"]);
    expect(write.status).toBe(0);
    expect(write.stdout).toContain("Artifacts written");

    const runsList = runInWorkspace(workspace, ["runs:list"]);
    expect(runsList.status).toBe(0);
    expect(runsList.stdout).toContain("release-smoke");
  });

  it("supports repeatable AgentBuilder handoff flow (intent -> plan -> approve -> run)", () => {
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), "maiztro-agentbuilder-e2e-"));
    tmpDirs.push(workspace);

    const init = runInWorkspace(workspace, ["init"]);
    expect(init.status).toBe(0);

    const intent =
      "Create an agent that summarizes release notes and writes a markdown artifact.";
    const create = runInWorkspace(workspace, ["plan:create", "--intent", intent]);
    expect(create.status).toBe(0);
    expect(create.stdout).toContain("Plan created");
    expect(create.stdout).toContain("artifacts:");

    const planId = extractField(create.stdout, "id");
    const planPath = path.join(workspace, ".maiztro", "plans", `${planId}.json`);
    expect(fs.existsSync(planPath)).toBe(true);

    const validate = runInWorkspace(workspace, ["plan:validate", planPath, "--strict"]);
    expect(validate.status).toBe(0);
    expect(validate.stdout).toContain("Plan valid");

    const writeBeforeApproval = runInWorkspace(workspace, ["artifacts:write", planPath]);
    expect(writeBeforeApproval.status).toBeGreaterThan(0);
    expect(writeBeforeApproval.stderr).toContain("Cannot write artifacts");

    const approve = runInWorkspace(workspace, ["plan:approve", planId, "--reason", "human approved"]);
    expect(approve.status).toBe(0);
    expect(approve.stdout).toContain("Plan approved");

    const write = runInWorkspace(workspace, ["artifacts:write", planPath, "--backup"]);
    expect(write.status).toBe(0);
    expect(write.stdout).toContain("Artifacts written");
    const runId = extractField(write.stdout, "runId");

    const runView = runInWorkspace(workspace, ["runs:view", runId]);
    expect(runView.status).toBe(0);
    expect(runView.stdout).toContain(`Run: ${runId}`);
    expect(runView.stdout).toContain("status: done");

    const planJson = fs.readJSONSync(planPath);
    expect(planJson.status).toBe("done");
    expect(Array.isArray(planJson.proposedArtifacts)).toBe(true);
    expect(planJson.proposedArtifacts.length).toBeGreaterThan(1);

    const artifactPath = path.join(workspace, "agents", planId, "SKILL.md");
    expect(fs.existsSync(artifactPath)).toBe(true);
    expect(fs.readFileSync(artifactPath, "utf8")).toContain(intent);
    expect(fs.existsSync(path.join(workspace, "agents", planId, "config.json"))).toBe(true);
    expect(fs.existsSync(path.join(workspace, "agents", planId, "README.md"))).toBe(true);

    const runJsonPath = path.join(workspace, ".maiztro", "runs", `${runId}.json`);
    expect(fs.existsSync(runJsonPath)).toBe(true);

    const logLines = fs
      .readFileSync(path.join(workspace, ".maiztro", "runs.log"), "utf8")
      .split("\n")
      .filter(Boolean);
    expect(logLines.some((line) => line.includes("\"action\":\"plan_created\""))).toBe(true);
    expect(logLines.some((line) => line.includes("\"action\":\"plan_approved\""))).toBe(true);
    expect(logLines.some((line) => line.includes("\"action\":\"artifacts_write_started\""))).toBe(true);
    expect(logLines.some((line) => line.includes("\"action\":\"artifacts_write_completed\""))).toBe(true);
  });
});

