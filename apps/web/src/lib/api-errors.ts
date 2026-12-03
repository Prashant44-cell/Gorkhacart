/**
 * Converts server exceptions into safe API messages without exposing file paths,
 * database URLs, SQL, stack traces, or provider credentials to clients.
 */
export function publicApiError(error: unknown, fallback: string): string {
  const raw = error instanceof Error ? error.message : String(error || "");
  const databaseFailure = /P1001|P1002|P1008|P1017|Can't reach database|database server|ECONNREFUSED|Prisma/i.test(raw);

  if (process.env.NODE_ENV !== "production") {
    console.error("[API] Request failed:", error);
  }

  return databaseFailure
    ? "The service is temporarily unavailable. Please try again shortly."
    : fallback;
}
