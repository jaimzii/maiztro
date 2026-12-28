import { createTwoFilesPatch } from "diff";

/**
 * Generate a unified diff between two strings.
 * Returns an empty string if contents are identical.
 */
export function generateDiff(oldContent: string, newContent: string): string {
  if (oldContent === newContent) return "";
  return createTwoFilesPatch("old", "new", oldContent, newContent, "", "", {
    context: 3,
  });
}

/**
 * Format a unified diff for terminal output with colors:
 * - additions: green
 * - deletions: red
 * - context/hunks/headers: cyan (default)
 */
export function formatDiffForTerminal(diff: string): string {
  if (!diff.trim()) return "";

  const color = (code: number, s: string) => `\u001b[${code}m${s}\u001b[0m`;
  const green = (s: string) => color(32, s);
  const red = (s: string) => color(31, s);
  const cyan = (s: string) => color(36, s);

  const lines = diff.split("\n");
  const colored = lines.map((line) => {
    if (line.startsWith("+") && !line.startsWith("+++")) return green(line);
    if (line.startsWith("-") && !line.startsWith("---")) return red(line);
    if (
      line.startsWith("@@") ||
      line.startsWith("***") ||
      line.startsWith("---") ||
      line.startsWith("+++")
    ) {
      return cyan(line);
    }
    return cyan(line);
  });

  return colored.join("\n");
}

