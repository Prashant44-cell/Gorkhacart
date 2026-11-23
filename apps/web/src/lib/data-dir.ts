import fs from "fs";
import path from "path";

/**
 * Deterministically resolves the Gorkhacart private data directory.
 * Works uniformly whether the process cwd is the monorepo root or apps/web.
 */
export function resolveDataDir(): string {
  if (process.env.PRIVATE_DATA_DIR) {
    return process.env.PRIVATE_DATA_DIR;
  }

  // If cwd is monorepo root (d:\Gorkhacart) and apps/web/.gorkhakart_data exists:
  const monorepoWebDataDir = path.join(process.cwd(), "apps", "web", ".gorkhakart_data");
  if (fs.existsSync(monorepoWebDataDir)) {
    return monorepoWebDataDir;
  }

  // Otherwise fallback to cwd/.gorkhakart_data
  return path.join(process.cwd(), ".gorkhakart_data");
}

