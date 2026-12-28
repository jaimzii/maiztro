import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import fs from "fs-extra";

import { appendLog, filterLog, readLog } from "../../src/utils/log.js";
import { RunLogEntry } from "../../src/types.js";

function makeTmpDir(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), "maiztro-log-"));
}

describe("utils/log", () => {
  const tmpDirs: string[] = [];

  afterEach(() => {
    while (tmpDirs.length > 0) {
      const d = tmpDirs.pop();
      if (d) fs.removeSync(d);
    }
  });

  it("appendLog creates file and appends JSONL", () => {
    const root = makeTmpDir();
    tmpDirs.push(root);
    const logPath = path.join(root, "runs.log");

    const e1: RunLogEntry = {
      timestamp: new Date().toISOString(),
      planId: "p1",
      status: "draft",
      action: "plan_created",
      metadata: { x: 1 },
    };
    const e2: RunLogEntry = {
      timestamp: new Date().toISOString(),
      planId: "p1",
      status: "approved",
      action: "plan_approved",
    };

    appendLog(logPath, e1);
    appendLog(logPath, e2);

    const raw = fs.readFileSync(logPath, "utf8").trim().split("\n");
    expect(raw).toHaveLength(2);
    expect(JSON.parse(raw[0])).toMatchObject({ planId: "p1", action: "plan_created" });
    expect(JSON.parse(raw[1])).toMatchObject({ planId: "p1", action: "plan_approved" });
  });

  it("readLog returns [] if file missing or empty", () => {
    const root = makeTmpDir();
    tmpDirs.push(root);
    const missing = path.join(root, "missing.log");
    expect(readLog(missing)).toEqual([]);

    const empty = path.join(root, "empty.log");
    fs.writeFileSync(empty, "");
    expect(readLog(empty)).toEqual([]);
  });

  it("readLog parses JSON lines and ignores blank lines", () => {
    const root = makeTmpDir();
    tmpDirs.push(root);
    const logPath = path.join(root, "runs.log");

    fs.writeFileSync(
      logPath,
      [
        JSON.stringify({
          timestamp: "t1",
          planId: "p1",
          status: "draft",
          action: "plan_created",
        }),
        "",
        "  ",
        JSON.stringify({
          timestamp: "t2",
          planId: "p2",
          status: "executing",
          action: "artifacts_write_started",
        }),
        "",
      ].join("\n"),
    );

    const entries = readLog(logPath);
    expect(entries).toHaveLength(2);
    expect(entries[0].planId).toBe("p1");
    expect(entries[1].planId).toBe("p2");
  });

  it("filterLog filters by planId and action", () => {
    const entries: RunLogEntry[] = [
      { timestamp: "t", planId: "p1", status: "draft", action: "plan_created" },
      { timestamp: "t", planId: "p1", status: "approved", action: "plan_approved" },
      {
        timestamp: "t",
        planId: "p2",
        status: "executing",
        action: "artifacts_write_started",
      },
    ];

    expect(filterLog(entries, { planId: "p1" })).toHaveLength(2);
    expect(filterLog(entries, { action: "plan_approved" })).toHaveLength(1);
    expect(filterLog(entries, { planId: "p1", action: "plan_created" })).toHaveLength(1);
  });
});

