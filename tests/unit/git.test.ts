import os from "node:os";
import path from "node:path";
import fs from "fs-extra";
import { execFileSync } from "node:child_process";
import { afterEach, describe, expect, it } from "vitest";

import {
  commit,
  getCurrentBranch,
  isGitRepo,
  stageFiles,
  suggestBranch,
} from "../../src/core/git.js";

function makeTmpDir(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), "maiztro-git-"));
}

function runGit(repo: string, args: string[]): string {
  return execFileSync("git", ["-C", repo, ...args], { encoding: "utf8" }).trim();
}

function initRepo(repo: string): void {
  try {
    // Preferred on modern git: avoids default-branch advice noise.
    runGit(repo, ["init", "-b", "main"]);
  } catch {
    // Fallback for older git versions that do not support `-b`.
    runGit(repo, ["init"]);
  }
}

describe("core/git", () => {
  const tmpDirs: string[] = [];

  afterEach(() => {
    while (tmpDirs.length > 0) {
      const dir = tmpDirs.pop();
      if (dir) fs.removeSync(dir);
    }
  });

  it("isGitRepo returns true for initialized repository", () => {
    const repo = makeTmpDir();
    tmpDirs.push(repo);
    initRepo(repo);

    expect(isGitRepo(repo)).toBe(true);
  });

  it("isGitRepo returns false for non-repository path", () => {
    const repo = makeTmpDir();
    tmpDirs.push(repo);
    expect(isGitRepo(repo)).toBe(false);
  });

  it("stageFiles stages files in a repository", () => {
    const repo = makeTmpDir();
    tmpDirs.push(repo);
    initRepo(repo);
    fs.writeFileSync(path.join(repo, "a.txt"), "a", "utf8");
    fs.writeFileSync(path.join(repo, "b.txt"), "b", "utf8");

    stageFiles(repo, ["a.txt", "b.txt"]);
    const staged = runGit(repo, ["diff", "--cached", "--name-only"]).split("\n");
    expect(staged).toEqual(["a.txt", "b.txt"]);
  });

  it("commit returns null when there is nothing to commit", () => {
    const repo = makeTmpDir();
    tmpDirs.push(repo);
    initRepo(repo);
    runGit(repo, ["config", "user.email", "test@example.com"]);
    runGit(repo, ["config", "user.name", "Test User"]);

    expect(commit(repo, "msg")).toBeNull();
  });

  it("commit returns HEAD hash on success", () => {
    const repo = makeTmpDir();
    tmpDirs.push(repo);
    initRepo(repo);
    runGit(repo, ["config", "user.email", "test@example.com"]);
    runGit(repo, ["config", "user.name", "Test User"]);
    fs.writeFileSync(path.join(repo, "a.txt"), "a", "utf8");
    stageFiles(repo, ["a.txt"]);

    const hash = commit(repo, "msg");
    expect(hash).toMatch(/^[a-f0-9]{40}$/);
  });

  it("getCurrentBranch reads current branch", () => {
    const repo = makeTmpDir();
    tmpDirs.push(repo);
    initRepo(repo);

    const branch = getCurrentBranch(repo);
    expect(branch).toBeTypeOf("string");
    expect(branch.length).toBeGreaterThan(0);
  });

  it("suggestBranch slugifies plan id", () => {
    expect(suggestBranch("HN Agent V1!!")).toBe("agent/hn-agent-v1");
    expect(suggestBranch("   ")).toBe("agent/plan");
  });
});

