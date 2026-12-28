import { execSync, spawnSync } from "node:child_process";
import fs from "fs-extra";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeAll, describe, expect, it } from "vitest";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, "../..");

interface CliResult {
  code: number;
  stdout: string;
  stderr: string;
}

interface JsonErrorEnvelope {
  ok: false;
  code: string;
  message: string;
  details: Record<string, unknown>;
}

function runCli(args: string[]): CliResult {
  const result = spawnSync("node", ["dist/cli/index.js", ...args], {
    cwd: repoRoot,
    encoding: "utf8",
  });

  return {
    code: result.status ?? -1,
    stdout: result.stdout ?? "",
    stderr: result.stderr ?? "",
  };
}

function runCliInWorkspace(args: string[], workspace: string): CliResult {
  const result = spawnSync("node", [path.join(repoRoot, "dist/cli/index.js"), ...args], {
    cwd: workspace,
    encoding: "utf8",
  });

  return {
    code: result.status ?? -1,
    stdout: result.stdout ?? "",
    stderr: result.stderr ?? "",
  };
}

beforeAll(() => {
  execSync("npm run build", { cwd: repoRoot, stdio: "pipe" });
});

const tmpDirs: string[] = [];
afterEach(() => {
  while (tmpDirs.length > 0) {
    const d = tmpDirs.pop();
    if (d) fs.removeSync(d);
  }
});

describe("CLI integration: registration and routing", () => {
  it("shows root help with command groups", () => {
    const result = runCli(["--help"]);
    expect(result.code).toBe(0);
    expect(result.stdout).toContain("Usage: maiztro");
    expect(result.stdout).toContain("Command Groups:");
    expect(result.stdout).toContain("Planning:");
    expect(result.stdout).toContain("Artifacts:");
    expect(result.stdout).toContain("State:");
    expect(result.stdout).toContain("Config:");
    expect(result.stdout).toContain("Workspace:");
  });

  it("shows command help for all registered commands", () => {
    const commands = [
      "init",
      "plan:create",
      "plan:validate",
      "plan:approve",
      "artifacts:preview",
      "artifacts:write",
      "plans:list",
      "plans:view",
      "runs:list",
      "runs:view",
      "config:show",
      "config:edit",
    ];
    for (const command of commands) {
      const result = runCli([command, "--help"]);
      expect(result.code).toBe(0);
      expect(result.stdout).toContain(`Usage: maiztro ${command}`);
      expect(result.stdout).toContain("Summary:");
      expect(result.stdout).toContain("Examples:");
    }
  });

  it("executes CLI flow with approval gate enforcement", () => {
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), "maiztro-cli-it-"));
    tmpDirs.push(workspace);

    const initRes = runCliInWorkspace(["init"], workspace);
    expect(initRes.code).toBe(0);
    expect(initRes.stdout).toContain("Initialized Maiztro workspace");

    const createRes = runCliInWorkspace(
      ["plan:create", "--intent", "Build test agent", "--output", ".maiztro/plans/test-plan.json"],
      workspace,
    );
    expect(createRes.code).toBe(0);
    expect(createRes.stdout).toContain("Plan created");
    const createdPlanId = createRes.stdout
      .split("\n")
      .map((line) => line.trim())
      .find((line) => line.startsWith("id:"))
      ?.replace("id:", "")
      .trim();
    expect(createdPlanId).toBeTruthy();

    const writeBeforeApprove = runCliInWorkspace(
      ["artifacts:write", ".maiztro/plans/test-plan.json"],
      workspace,
    );
    expect(writeBeforeApprove.code).toBeGreaterThan(0);
    expect(writeBeforeApprove.stderr).toContain("Cannot write artifacts");

    const approveRes = runCliInWorkspace(
      ["plan:approve", ".maiztro/plans/test-plan.json", "--reason", "ok"],
      workspace,
    );
    expect(approveRes.code).toBe(0);
    expect(approveRes.stdout).toContain("Plan approved");

    const writeAfterApprove = runCliInWorkspace(
      ["artifacts:write", ".maiztro/plans/test-plan.json"],
      workspace,
    );
    expect(writeAfterApprove.code).toBe(0);
    expect(writeAfterApprove.stdout).toContain("Artifacts written");

    const plansListRes = runCliInWorkspace(["plans:list"], workspace);
    expect(plansListRes.code).toBe(0);
    expect(plansListRes.stdout).toContain(String(createdPlanId));

    const plansViewRes = runCliInWorkspace(["plans:view", "test-plan"], workspace);
    expect(plansViewRes.code).toBe(0);
    expect(plansViewRes.stdout).toContain("Plan:");

    const runsListRes = runCliInWorkspace(["runs:list"], workspace);
    expect(runsListRes.code).toBe(0);
    expect(runsListRes.stdout).toContain(String(createdPlanId));

    const runId = runsListRes.stdout
      .split("\n")
      .map((line) => line.trim())
      .find((line) => line.startsWith("20") && line.includes(String(createdPlanId)))
      ?.split("\t")[0];
    expect(runId).toBeTruthy();

    const runsViewRes = runCliInWorkspace(["runs:view", String(runId)], workspace);
    expect(runsViewRes.code).toBe(0);
    expect(runsViewRes.stdout).toContain("Run:");

    const configShowRes = runCliInWorkspace(["config:show"], workspace);
    expect(configShowRes.code).toBe(0);
    expect(configShowRes.stdout).toContain("Maiztro config");

    const planJson = fs.readJSONSync(path.join(workspace, ".maiztro", "plans", "test-plan.json"));
    expect(planJson.status).toBe("done");

    const artifactPath = path.join(workspace, "agents", planJson.id, "SKILL.md");
    expect(fs.existsSync(artifactPath)).toBe(true);
    expect(fs.readFileSync(artifactPath, "utf8")).toContain("**Description:**");

    const runsLog = fs.readFileSync(path.join(workspace, ".maiztro", "runs.log"), "utf8");
    expect(runsLog).toContain("\"action\":\"plan_created\"");
    expect(runsLog).toContain("\"action\":\"plan_approved\"");
    expect(runsLog).toContain("\"action\":\"artifacts_write_started\"");
    expect(runsLog).toContain("\"action\":\"artifacts_write_completed\"");
  });

  it("fails gracefully for unknown command", () => {
    const result = runCli(["unknown-command"]);
    expect(result.code).toBeGreaterThan(0);
    expect(result.stderr.toLowerCase()).toContain("unknown command");
  });

  it("supports stable machine-readable JSON for automation-critical commands", () => {
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), "maiztro-cli-json-it-"));
    tmpDirs.push(workspace);

    expect(runCliInWorkspace(["init"], workspace).code).toBe(0);

    const createRes = runCliInWorkspace(
      [
        "plan:create",
        "--intent",
        "JSON mode flow",
        "--output",
        ".maiztro/plans/json-plan.json",
        "--format",
        "json",
      ],
      workspace,
    );
    expect(createRes.code).toBe(0);
    const createJson = JSON.parse(createRes.stdout);
    expect(createJson.command).toBe("plan:create");
    expect(createJson.ok).toBe(true);
    expect(createJson.plan).toMatchObject({ status: "draft" });

    const validateRes = runCliInWorkspace(
      ["plan:validate", ".maiztro/plans/json-plan.json", "--format", "json"],
      workspace,
    );
    expect(validateRes.code).toBe(0);
    const validateJson = JSON.parse(validateRes.stdout);
    expect(validateJson.command).toBe("plan:validate");
    expect(validateJson.validation.valid).toBe(true);

    const approveRes = runCliInWorkspace(
      ["plan:approve", ".maiztro/plans/json-plan.json", "--format", "json"],
      workspace,
    );
    expect(approveRes.code).toBe(0);
    const approveJson = JSON.parse(approveRes.stdout);
    expect(approveJson.command).toBe("plan:approve");
    expect(approveJson.plan.status).toBe("approved");

    const writeRes = runCliInWorkspace(
      ["artifacts:write", ".maiztro/plans/json-plan.json", "--format", "json"],
      workspace,
    );
    expect(writeRes.code).toBe(0);
    const writeJson = JSON.parse(writeRes.stdout);
    expect(writeJson.command).toBe("artifacts:write");
    expect(writeJson.ok).toBe(true);
    expect(writeJson.run.id).toBeTypeOf("string");

    const runViewRes = runCliInWorkspace(
      ["runs:view", writeJson.run.id, "--format", "json"],
      workspace,
    );
    expect(runViewRes.code).toBe(0);
    const runViewJson = JSON.parse(runViewRes.stdout);
    expect(runViewJson.command).toBe("runs:view");
    expect(runViewJson.run.id).toBe(writeJson.run.id);
    expect(runViewJson.run.status).toBe("done");
  });

  it("returns strict JSON error envelopes in JSON mode", () => {
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), "maiztro-cli-json-errors-"));
    tmpDirs.push(workspace);
    expect(runCliInWorkspace(["init"], workspace).code).toBe(0);

    const validateErr = runCliInWorkspace(
      ["plan:validate", ".maiztro/plans/missing.json", "--format", "json"],
      workspace,
    );
    expect(validateErr.code).toBeGreaterThan(0);
    const validateEnvelope = JSON.parse(validateErr.stderr) as JsonErrorEnvelope;
    expect(validateEnvelope).toMatchObject({
      ok: false,
      code: "PLAN_VALIDATE_FAILED",
    });
    expect(validateEnvelope.details.command).toBe("plan:validate");

    const approveErr = runCliInWorkspace(
      ["plan:approve", ".maiztro/plans/missing.json", "--format", "json"],
      workspace,
    );
    expect(approveErr.code).toBeGreaterThan(0);
    const approveEnvelope = JSON.parse(approveErr.stderr) as JsonErrorEnvelope;
    expect(approveEnvelope).toMatchObject({
      ok: false,
      code: "PLAN_APPROVE_FAILED",
    });
    expect(approveEnvelope.details.command).toBe("plan:approve");

    const createRes = runCliInWorkspace(
      ["plan:create", "--intent", "error envelope flow", "--output", ".maiztro/plans/error.json"],
      workspace,
    );
    expect(createRes.code).toBe(0);

    const writeErr = runCliInWorkspace(
      ["artifacts:write", ".maiztro/plans/error.json", "--format", "json"],
      workspace,
    );
    expect(writeErr.code).toBeGreaterThan(0);
    const writeEnvelope = JSON.parse(writeErr.stderr) as JsonErrorEnvelope;
    expect(writeEnvelope).toMatchObject({
      ok: false,
      code: "ARTIFACTS_WRITE_FAILED",
    });
    expect(writeEnvelope.details.command).toBe("artifacts:write");

    const runViewErr = runCliInWorkspace(
      ["runs:view", "missing-run-id", "--format", "json"],
      workspace,
    );
    expect(runViewErr.code).toBeGreaterThan(0);
    const runViewEnvelope = JSON.parse(runViewErr.stderr) as JsonErrorEnvelope;
    expect(runViewEnvelope).toMatchObject({
      ok: false,
      code: "RUNS_VIEW_FAILED",
    });
    expect(runViewEnvelope.details.command).toBe("runs:view");
  });
});

