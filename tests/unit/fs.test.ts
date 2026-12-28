import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import fs from "fs-extra";

import {
  ensureDir,
  fileExists,
  listFiles,
  readFile,
  readJSON,
  writeFile,
  writeJSON,
} from "../../src/utils/fs.js";

function makeTmpDir(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), "maiztro-fs-"));
}

describe("utils/fs", () => {
  const tmpDirs: string[] = [];

  afterEach(() => {
    while (tmpDirs.length > 0) {
      const d = tmpDirs.pop();
      if (d) fs.removeSync(d);
    }
  });

  it("ensureDir creates missing directories", () => {
    const root = makeTmpDir();
    tmpDirs.push(root);

    const dir = path.join(root, "a/b/c");
    expect(fs.existsSync(dir)).toBe(false);
    ensureDir(dir);
    expect(fs.statSync(dir).isDirectory()).toBe(true);
  });

  it("writeFile writes content and can create parent dirs", () => {
    const root = makeTmpDir();
    tmpDirs.push(root);

    const filePath = path.join(root, "nested", "file.txt");
    writeFile(filePath, "hello");
    expect(readFile(filePath)).toBe("hello");
  });

  it("writeFile with backup saves .bak when file exists", () => {
    const root = makeTmpDir();
    tmpDirs.push(root);

    const filePath = path.join(root, "file.txt");
    writeFile(filePath, "v1");
    writeFile(filePath, "v2", { backup: true });

    expect(readFile(filePath)).toBe("v2");
    expect(readFile(`${filePath}.bak`)).toBe("v1");
  });

  it("fileExists returns true only for regular files", () => {
    const root = makeTmpDir();
    tmpDirs.push(root);

    const filePath = path.join(root, "file.txt");
    const dirPath = path.join(root, "dir");
    ensureDir(dirPath);
    writeFile(filePath, "x");

    expect(fileExists(filePath)).toBe(true);
    expect(fileExists(dirPath)).toBe(false);
    expect(fileExists(path.join(root, "missing.txt"))).toBe(false);
  });

  it("listFiles lists files (non-recursive by default)", () => {
    const root = makeTmpDir();
    tmpDirs.push(root);

    writeFile(path.join(root, "a.txt"), "a");
    ensureDir(path.join(root, "sub"));
    writeFile(path.join(root, "sub", "b.txt"), "b");

    const files = listFiles(root);
    expect(files.map((p) => path.basename(p))).toEqual(["a.txt"]);
  });

  it("listFiles supports recursive listing and filter", () => {
    const root = makeTmpDir();
    tmpDirs.push(root);

    writeFile(path.join(root, "a.txt"), "a");
    ensureDir(path.join(root, "sub"));
    writeFile(path.join(root, "sub", "b.md"), "b");
    writeFile(path.join(root, "sub", "c.txt"), "c");

    const files = listFiles(root, { recursive: true, filter: ".txt" });
    expect(files.map((p) => path.basename(p))).toEqual(["a.txt", "c.txt"]);
  });

  it("readJSON/writeJSON round-trip", () => {
    const root = makeTmpDir();
    tmpDirs.push(root);

    const filePath = path.join(root, "data.json");
    writeJSON(filePath, { a: 1, b: "x" }, { pretty: true });
    const data = readJSON<{ a: number; b: string }>(filePath);
    expect(data).toEqual({ a: 1, b: "x" });
    expect(readFile(filePath).endsWith("\n")).toBe(true);
  });
});

