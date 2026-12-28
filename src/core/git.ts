import { execFileSync } from "node:child_process";

function runGit(repo: string, args: string[]): string {
  return execFileSync("git", ["-C", repo, ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
}

/**
 * Check whether a path is inside a git work tree.
 */
export function isGitRepo(path: string): boolean {
  try {
    return runGit(path, ["rev-parse", "--is-inside-work-tree"]) === "true";
  } catch {
    return false;
  }
}

/**
 * Stage files in a git repository.
 * @throws If git is unavailable or the path is not a git repository.
 */
export function stageFiles(repo: string, files: string[]): void {
  if (!isGitRepo(repo)) {
    throw new Error(`Not a git repository: ${repo}`);
  }

  try {
    runGit(repo, ["add", "--", ...files]);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Failed to stage files: ${message}`);
  }
}

/**
 * Commit staged changes and return commit hash.
 * Returns null when there is nothing to commit.
 * @throws If git is unavailable or commit fails.
 */
export function commit(repo: string, message: string): string | null {
  if (!isGitRepo(repo)) {
    throw new Error(`Not a git repository: ${repo}`);
  }

  try {
    runGit(repo, ["commit", "-m", message]);
  } catch (error: unknown) {
    const details = [
      String((error as { message?: string }).message ?? ""),
      String((error as { stderr?: string }).stderr ?? ""),
      String((error as { stdout?: string }).stdout ?? ""),
    ].join("\n");
    if (
      details.includes("nothing to commit") ||
      details.includes("no changes added") ||
      details.includes("nothing added to commit")
    ) {
      return null;
    }
    const msg = error instanceof Error ? error.message : String(error);
    throw new Error(`Failed to commit changes: ${msg}`);
  }

  return runGit(repo, ["rev-parse", "HEAD"]);
}

/**
 * Get the current branch name.
 */
export function getCurrentBranch(repo: string): string {
  if (!isGitRepo(repo)) {
    throw new Error(`Not a git repository: ${repo}`);
  }
  return runGit(repo, ["symbolic-ref", "--short", "HEAD"]);
}

/**
 * Suggest a branch name for a plan.
 */
export function suggestBranch(planId: string): string {
  const slug = planId
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+/, "")
    .replace(/-+$/, "")
    .replace(/-+/g, "-");
  return `agent/${slug || "plan"}`;
}

