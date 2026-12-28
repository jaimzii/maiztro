import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import fs from "fs-extra";

import { getDefaultConfig, loadConfig, saveConfig, validateConfig } from "../../src/utils/config.js";
import { writeJSON } from "../../src/utils/fs.js";

function makeTmpDir(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), "maiztro-config-"));
}

describe("utils/config", () => {
  const tmpDirs: string[] = [];

  afterEach(() => {
    while (tmpDirs.length > 0) {
      const d = tmpDirs.pop();
      if (d) fs.removeSync(d);
    }
  });

  it("loadConfig returns null if file missing", () => {
    const root = makeTmpDir();
    tmpDirs.push(root);
    const configPath = path.join(root, "config.json");
    expect(loadConfig(configPath)).toBeNull();
  });

  it("getDefaultConfig returns a valid config", () => {
    const cfg = getDefaultConfig("/tmp/workspace");
    const res = validateConfig(cfg);
    expect(res.valid).toBe(true);
    expect(cfg.workspace).toContain("workspace");
  });

  it("saveConfig writes pretty JSON and loadConfig reads it back", () => {
    const root = makeTmpDir();
    tmpDirs.push(root);
    const configPath = path.join(root, "config.json");

    const cfg = getDefaultConfig(root);
    saveConfig(configPath, cfg);

    const raw = fs.readFileSync(configPath, "utf8");
    expect(raw.endsWith("\n")).toBe(true);

    const loaded = loadConfig(configPath);
    expect(loaded).toEqual(cfg);
  });

  it("loadConfig throws on invalid config", () => {
    const root = makeTmpDir();
    tmpDirs.push(root);
    const configPath = path.join(root, "config.json");

    // Missing required fields (per validateConfig in src/types.ts)
    writeJSON(configPath, { hello: "world" }, { pretty: true });

    expect(() => loadConfig(configPath)).toThrow(/Invalid config/);
  });

  it("saveConfig throws on invalid config", () => {
    const root = makeTmpDir();
    tmpDirs.push(root);
    const configPath = path.join(root, "config.json");

    expect(() => saveConfig(configPath, { hello: "world" } as any)).toThrow(
      /Refusing to save invalid config/,
    );
  });
});

