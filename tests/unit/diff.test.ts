import { describe, expect, it } from "vitest";

import { formatDiffForTerminal, generateDiff } from "../../src/utils/diff.js";

describe("utils/diff", () => {
  it("generateDiff returns empty string when identical", () => {
    expect(generateDiff("a", "a")).toBe("");
  });

  it("generateDiff returns unified diff when different", () => {
    const d = generateDiff("a\nb\n", "a\nc\n");
    expect(d).toContain("--- old");
    expect(d).toContain("+++ new");
    expect(d).toContain("-b");
    expect(d).toContain("+c");
  });

  it("formatDiffForTerminal returns empty for empty diff", () => {
    expect(formatDiffForTerminal("")).toBe("");
    expect(formatDiffForTerminal("   \n")).toBe("");
  });

  it("formatDiffForTerminal preserves lines and adds ANSI codes", () => {
    const d = generateDiff("x\n", "y\n");
    const colored = formatDiffForTerminal(d);
    // ANSI escape
    expect(colored).toMatch(/\u001b\[/);
    expect(colored).toContain("--- old");
    expect(colored).toContain("+++ new");
  });
});

