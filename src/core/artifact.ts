import { ProposedArtifact, Plan } from "../types.js";
import { generateDiff } from "../utils/diff.js";
import { writeFile } from "../utils/fs.js";
import path from "node:path";

/**
 * Return the preview content for a proposed artifact.
 */
export function generatePreview(artifact: ProposedArtifact): string {
  return artifact.preview;
}

/**
 * Return previews for all artifacts in a plan.
 */
export function previewAllArtifacts(
  plan: Plan,
): { artifact: ProposedArtifact; preview: string }[] {
  return plan.proposedArtifacts.map((artifact) => ({
    artifact,
    preview: generatePreview(artifact),
  }));
}

/**
 * Generate a diff between existing and proposed artifact content.
 * If no existing content is provided, the full preview is treated as additions.
 */
export function generateArtifactDiff(
  artifact: ProposedArtifact,
  existingContent?: string,
): string {
  return generateDiff(existingContent ?? "", artifact.preview);
}

/**
 * Calculate line and byte-size metadata for an artifact preview.
 */
export function calculateChangeMetadata(artifact: ProposedArtifact): {
  lines: number;
  size: number;
} {
  const content = artifact.preview;
  if (content.length === 0) {
    return { lines: 0, size: 0 };
  }

  const lines = content.split("\n").length;
  const size = Buffer.byteLength(content, "utf8");
  return { lines, size };
}

export interface ArtifactWriteResult {
  artifact: ProposedArtifact;
  absolutePath: string;
  sizeBytes: number;
}

export function writeArtifacts(
  workspaceRoot: string,
  plan: Plan,
  options: { backup?: boolean } = {},
): ArtifactWriteResult[] {
  const results: ArtifactWriteResult[] = [];
  for (const artifact of plan.proposedArtifacts) {
    const target = path.resolve(workspaceRoot, artifact.path);
    writeFile(target, artifact.preview, { backup: options.backup ?? true });
    results.push({
      artifact,
      absolutePath: target,
      sizeBytes: Buffer.byteLength(artifact.preview, "utf8"),
    });
  }
  return results;
}

