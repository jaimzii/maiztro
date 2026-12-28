import fs from "fs-extra";
import path from "node:path";
import { RunAction, RunLogEntry } from "../types.js";

/**
 * Append a single JSONL (one-line JSON) entry to a log file.
 * Creates the file (and parent directories) if it doesn't exist.
 */
export function appendLog(filePath: string, entry: RunLogEntry): void {
  fs.ensureDirSync(path.dirname(filePath));
  const line = `${JSON.stringify(entry)}\n`;
  fs.appendFileSync(filePath, line, "utf8");
}

/**
 * Read and parse a JSONL log file into entries.
 * Returns [] if the file does not exist.
 * @throws If any non-empty line is invalid JSON.
 */
export function readLog(filePath: string): RunLogEntry[] {
  if (!fs.existsSync(filePath)) return [];
  const raw = fs.readFileSync(filePath, "utf8");
  if (raw.trim() === "") return [];

  const entries: RunLogEntry[] = [];
  for (const line of raw.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    entries.push(JSON.parse(trimmed) as RunLogEntry);
  }
  return entries;
}

/**
 * Filter log entries by planId and/or action.
 */
export function filterLog(
  entries: RunLogEntry[],
  filters: { planId?: string; action?: RunAction },
): RunLogEntry[] {
  return entries.filter((e) => {
    if (filters.planId && e.planId !== filters.planId) return false;
    if (filters.action && e.action !== filters.action) return false;
    return true;
  });
}

