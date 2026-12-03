import fs from "node:fs";
import path from "node:path";
import { resolveDataDir } from "@/lib/data-dir";

export class PersistenceError extends Error {
  statusCode = 503;
  constructor(message: string) {
    super(message);
    this.name = "PersistenceError";
  }
}

export function assertLocalFallbackAllowed(): void {
  if (
    process.env.NODE_ENV === "production" &&
    process.env.REQUIRE_POSTGRES === "true" &&
    !process.env.DATABASE_URL
  ) {
    throw new PersistenceError(
      "Authoritative database is unavailable in production without fallback."
    );
  }
}

export function ensureDataFilePath(filename: string): string {
  assertLocalFallbackAllowed();
  const dir = resolveDataDir();
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  }
  return path.join(dir, filename);
}

export function readAtomicJsonArray<T>(filename: string): T[] {
  const filePath = ensureDataFilePath(filename);
  if (!fs.existsSync(filePath)) return [];
  const raw = fs.readFileSync(filePath, "utf-8");
  if (!raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      throw new PersistenceError(`Corrupted storage structure in ${filename}`);
    }
    return parsed as T[];
  } catch (err) {
    if (err instanceof PersistenceError) throw err;
    throw new PersistenceError(`Storage unavailable (${filename})`);
  }
}

export function writeAtomicJsonArray<T>(filename: string, records: T[]): void {
  const filePath = ensureDataFilePath(filename);
  const tmpPath = `${filePath}.tmp.${process.pid}.${Date.now()}`;
  fs.writeFileSync(tmpPath, JSON.stringify(records, null, 2), { mode: 0o600 });
  try {
    fs.renameSync(tmpPath, filePath);
  } catch {
    fs.copyFileSync(tmpPath, filePath);
    try {
      fs.unlinkSync(tmpPath);
    } catch {}
  }
}
