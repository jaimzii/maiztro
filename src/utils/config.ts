import path from "node:path";
import { Config, validateConfig as validateConfigFromTypes } from "../types.js";
import { fileExists, readJSON, writeJSON } from "./fs.js";

/**
 * Load a `.maiztro/config.json` file from disk and validate it.
 * Returns null if the file doesn't exist.
 * @throws If config exists but is invalid JSON or fails validation.
 */
export function loadConfig(filePath: string): Config | null {
  if (!fileExists(filePath)) return null;

  const config = readJSON<unknown>(filePath);
  const { valid, errors } = validateConfig(config);
  if (!valid) {
    throw new Error(`Invalid config at '${filePath}': ${errors.join("; ")}`);
  }
  return config as Config;
}

/**
 * Save a config to disk (pretty-printed).
 * @throws If config fails validation.
 */
export function saveConfig(filePath: string, config: Config): void {
  const { valid, errors } = validateConfig(config);
  if (!valid) {
    throw new Error(`Refusing to save invalid config: ${errors.join("; ")}`);
  }
  writeJSON(filePath, config, { pretty: true });
}

/**
 * Validate a config object.
 * Uses the shared validation in `src/types.ts`.
 */
export function validateConfig(config: any): { valid: boolean; errors: string[] } {
  return validateConfigFromTypes(config);
}

/**
 * Get a sensible default config for a given workspace path.
 */
export function getDefaultConfig(workspace: string): Config {
  const normalizedWorkspace = path.resolve(workspace);
  return {
    user: process.env.USER ?? "unknown",
    workspace: normalizedWorkspace,
    models: {
      default: "claude-sonnet-4",
      agentBuilder: "claude-opus-4",
      skillBuilder: "claude-sonnet-4",
    },
    git: {
      enabled: true,
      autoCommit: false,
      branchPrefix: "agent/",
      commitTemplate: "feat(agents): {planId}",
    },
    approval: {
      required: true,
      gate: "cli",
    },
    logging: {
      level: "info",
      file: path.join(".maiztro", "runs.log"),
      verbose: false,
    },
  };
}

