import path from "node:path";

import { loadConfig } from "../utils/config.js";

export type ConfigOutputFormat = "text" | "json";

export interface ConfigShowOptions {
  format: ConfigOutputFormat;
}

export interface ConfigCommandAdapter {
  show(options: ConfigShowOptions): Promise<void>;
  edit(): Promise<void>;
}

export interface ConfigHandlerDeps {
  adapter?: ConfigCommandAdapter;
}

export async function handleConfigShow(
  options: ConfigShowOptions,
  deps: ConfigHandlerDeps = {},
): Promise<void> {
  if (deps.adapter) {
    await deps.adapter.show(options);
    return;
  }

  const configPath = path.join(process.cwd(), ".maiztro", "config.json");
  const config = loadConfig(configPath);
  if (!config) {
    throw new Error("Config not found. Run 'maiztro init' first.");
  }

  if (options.format === "json") {
    console.log(JSON.stringify(config, null, 2));
    return;
  }
  console.log("Maiztro config");
  console.log(`  user: ${config.user}`);
  console.log(`  workspace: ${config.workspace}`);
  console.log(`  default model: ${config.models.default}`);
  console.log(`  approval required: ${config.approval.required}`);
}

export async function handleConfigEdit(deps: ConfigHandlerDeps = {}): Promise<void> {
  if (deps.adapter) {
    await deps.adapter.edit();
    return;
  }

  const configPath = path.join(process.cwd(), ".maiztro", "config.json");
  console.log("Config edit is not interactive in this phase.");
  console.log(`Open and edit manually: ${configPath}`);
}

