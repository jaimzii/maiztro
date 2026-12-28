import fs from "fs-extra";
import path from "node:path";

/**
 * Read a UTF-8 text file from disk.
 * @throws If the file cannot be read.
 */
export function readFile(filePath: string): string {
  return fs.readFileSync(filePath, "utf8");
}

/**
 * Write a UTF-8 text file to disk.
 * If the file exists and `backup=true`, a copy is written to `${path}.bak` first.
 * Parent directories are created automatically.
 * @throws If the file cannot be written.
 */
export function writeFile(
  filePath: string,
  content: string,
  options?: { backup?: boolean },
): void {
  const backup = options?.backup ?? false;

  fs.ensureDirSync(path.dirname(filePath));
  if (backup && fs.existsSync(filePath)) {
    fs.copyFileSync(filePath, `${filePath}.bak`);
  }
  fs.writeFileSync(filePath, content, "utf8");
}

/**
 * Ensure a directory exists (creates recursively).
 * @throws If the directory cannot be created.
 */
export function ensureDir(dirPath: string): void {
  fs.ensureDirSync(dirPath);
}

/**
 * List files in a directory.
 * @param options.recursive If true, traverse subdirectories.
 * @param options.filter Optional substring match on returned file paths.
 */
export function listFiles(
  dir: string,
  options?: { recursive?: boolean; filter?: string },
): string[] {
  const recursive = options?.recursive ?? false;
  const filter = options?.filter;

  if (!fs.existsSync(dir)) return [];
  const stat = fs.statSync(dir);
  if (!stat.isDirectory()) return [];

  const out: string[] = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (recursive) out.push(...listFiles(fullPath, { recursive, filter }));
      continue;
    }
    if (!entry.isFile()) continue;
    if (filter && !fullPath.includes(filter)) continue;
    out.push(fullPath);
  }

  return out.sort((a, b) => a.localeCompare(b));
}

/**
 * Check whether a file exists and is a regular file.
 */
export function fileExists(filePath: string): boolean {
  try {
    return fs.statSync(filePath).isFile();
  } catch {
    return false;
  }
}

/**
 * Read and parse a JSON file.
 * @throws If the file cannot be read or JSON is invalid.
 */
export function readJSON<T>(filePath: string): T {
  const raw = readFile(filePath);
  return JSON.parse(raw) as T;
}

/**
 * Write a JSON file.
 * Parent directories are created automatically.
 */
export function writeJSON<T>(
  filePath: string,
  data: T,
  options?: { pretty?: boolean },
): void {
  fs.ensureDirSync(path.dirname(filePath));
  const pretty = options?.pretty ?? false;
  const content = pretty ? `${JSON.stringify(data, null, 2)}\n` : JSON.stringify(data);
  fs.writeFileSync(filePath, content, "utf8");
}
