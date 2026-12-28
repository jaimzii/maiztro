import path from "node:path";

import { getDefaultConfig, saveConfig } from "../utils/config.js";
import { ensureDir, fileExists, writeFile } from "../utils/fs.js";

export interface InitOptions {
  workspace?: string;
}

export interface InitCommandAdapter {
  initializeWorkspace(options: InitOptions): Promise<void>;
}

export interface InitHandlerDeps {
  adapter?: InitCommandAdapter;
}

export async function handleInit(
  options: InitOptions,
  deps: InitHandlerDeps = {},
): Promise<void> {
  if (deps.adapter) {
    await deps.adapter.initializeWorkspace(options);
    return;
  }

  const workspace = options.workspace ?? process.cwd();
  const root = path.resolve(workspace);
  const maiztroDir = path.join(root, ".maiztro");
  const plansDir = path.join(maiztroDir, "plans");
  const runsDir = path.join(maiztroDir, "runs");
  const cacheDir = path.join(maiztroDir, "cache");
  const configPath = path.join(maiztroDir, "config.json");
  const runsLogPath = path.join(maiztroDir, "runs.log");

  ensureDir(plansDir);
  ensureDir(runsDir);
  ensureDir(cacheDir);

  if (!fileExists(configPath)) {
    saveConfig(configPath, getDefaultConfig(root));
  }
  if (!fileExists(runsLogPath)) {
    writeFile(runsLogPath, "");
  }

  console.log("Initialized Maiztro workspace");
  console.log(`  workspace: ${root}`);
  console.log(`  config: ${configPath}`);
  console.log(`  plans: ${plansDir}`);
  console.log(`  runs: ${runsDir}`);
}

