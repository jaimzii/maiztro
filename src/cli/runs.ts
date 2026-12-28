import path from "node:path";

import { listRunFiles, loadRun } from "../core/run.js";
import { readLog } from "../utils/log.js";

export interface RunsListOptions {
  plan?: string;
  status?: "done" | "failed";
  limit: number;
}

export interface RunsViewOptions {
  format: "text" | "json";
}

export interface RunsCommandAdapter {
  list(options: RunsListOptions): Promise<void>;
  view(runId: string, options: RunsViewOptions): Promise<void>;
}

export interface RunsHandlerDeps {
  adapter?: RunsCommandAdapter;
}

export async function handleRunsList(
  options: RunsListOptions,
  deps: RunsHandlerDeps = {},
): Promise<void> {
  if (deps.adapter) {
    await deps.adapter.list(options);
    return;
  }

  const runsDir = path.join(process.cwd(), ".maiztro", "runs");
  const files = listRunFiles(runsDir);
  const runs = files
    .map((f) => loadRun(f))
    .filter((r) => !options.plan || r.planId === options.plan)
    .filter((r) => !options.status || r.status === options.status)
    .slice(0, options.limit);

  for (const run of runs) {
    console.log(`${run.id}\t${run.planId}\t${run.status}\t${run.startedAt}`);
  }
  console.log(`Total runs: ${runs.length}`);
}

export async function handleRunsView(
  runId: string,
  options: RunsViewOptions,
  deps: RunsHandlerDeps = {},
): Promise<void> {
  if (deps.adapter) {
    await deps.adapter.view(runId, options);
    return;
  }

  const runPath = path.join(process.cwd(), ".maiztro", "runs", `${runId}.json`);
  const run = loadRun(runPath);
  const logEntries = readLog(path.join(process.cwd(), ".maiztro", "runs.log")).filter(
    (entry) => entry.planId === run.planId,
  );

  if (options.format === "json") {
    console.log(
      JSON.stringify(
        {
          ok: true,
          command: "runs:view",
          run: {
            id: run.id,
            planId: run.planId,
            status: run.status,
            startedAt: run.startedAt,
            completedAt: run.completedAt ?? null,
          },
          relatedLogEntries: logEntries.length,
        },
        null,
        2,
      ),
    );
    return;
  }

  console.log(`Run: ${run.id}`);
  console.log(`  planId: ${run.planId}`);
  console.log(`  status: ${run.status}`);
  console.log(`  startedAt: ${run.startedAt}`);
  if (run.completedAt) console.log(`  completedAt: ${run.completedAt}`);
  console.log(`  related log entries: ${logEntries.length}`);
}

