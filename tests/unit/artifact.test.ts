import os from "node:os";
import path from "node:path";
import fs from "fs-extra";
import { afterEach, describe, expect, it } from "vitest";

import {
  calculateChangeMetadata,
  generateArtifactDiff,
  generatePreview,
  previewAllArtifacts,
  writeArtifacts,
} from "../../src/core/artifact.js";
import { Plan, ProposedArtifact } from "../../src/types.js";

function makeArtifact(preview = "# Hello\nworld\n"): ProposedArtifact {
  return {
    id: "skill-main",
    type: "SKILL.md",
    path: "src/agents/a/SKILL.md",
    changeType: "create",
    preview,
  };
}

describe("core/artifact", () => {
  const tmpDirs: string[] = [];
  afterEach(() => {
    while (tmpDirs.length > 0) {
      const dir = tmpDirs.pop();
      if (dir) fs.removeSync(dir);
    }
  });

  it("generatePreview returns artifact preview", () => {
    const artifact = makeArtifact("abc");
    expect(generatePreview(artifact)).toBe("abc");
  });

  it("previewAllArtifacts returns previews for all plan artifacts", () => {
    const plan: Plan = {
      id: "p1",
      timestamp: "2026-05-06T00:00:00Z",
      intent: "test",
      status: "draft",
      proposedArtifacts: [makeArtifact("a"), makeArtifact("b")],
    };

    const previews = previewAllArtifacts(plan);
    expect(previews).toHaveLength(2);
    expect(previews[0].preview).toBe("a");
    expect(previews[1].preview).toBe("b");
  });

  it("generateArtifactDiff returns empty for identical content", () => {
    const artifact = makeArtifact("same");
    expect(generateArtifactDiff(artifact, "same")).toBe("");
  });

  it("generateArtifactDiff returns additions when no existing content", () => {
    const artifact = makeArtifact("new line\n");
    const diff = generateArtifactDiff(artifact);
    expect(diff).toContain("+new line");
  });

  it("calculateChangeMetadata returns lines and byte size", () => {
    const artifact = makeArtifact("a\nb\n");
    const meta = calculateChangeMetadata(artifact);
    expect(meta.lines).toBe(3);
    expect(meta.size).toBe(4);
  });

  it("calculateChangeMetadata handles empty content", () => {
    const artifact = makeArtifact("");
    expect(calculateChangeMetadata(artifact)).toEqual({ lines: 0, size: 0 });
  });

  it("writeArtifacts materializes artifact files", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "maiztro-artifact-"));
    tmpDirs.push(root);
    const plan: Plan = {
      id: "p1",
      timestamp: "2026-05-06T00:00:00Z",
      intent: "test",
      status: "approved",
      proposedArtifacts: [makeArtifact("hello\n")],
    };

    const writes = writeArtifacts(root, plan, { backup: true });
    expect(writes).toHaveLength(1);
    const target = path.join(root, plan.proposedArtifacts[0].path);
    expect(fs.readFileSync(target, "utf8")).toBe("hello\n");
  });
});

