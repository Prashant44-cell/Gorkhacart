import { NextResponse } from "next/server";
import prisma from "@/lib/db";

export const dynamic = "force-dynamic";

const HEALTH_TIMEOUT_MS = 3000;
const HEALTH_CACHE_MS = 5000;
let cachedDatabase: { value: boolean; expiresAt: number } | null = null;
let databaseProbe: Promise<boolean> | null = null;

async function probeDatabase(): Promise<boolean> {
  if (cachedDatabase && cachedDatabase.expiresAt > Date.now()) return cachedDatabase.value;
  if (!databaseProbe) {
    databaseProbe = Promise.race([
      prisma.$queryRaw`SELECT 1`.then(() => true),
      new Promise<boolean>((resolve) => setTimeout(() => resolve(false), HEALTH_TIMEOUT_MS)),
    ]).then((value) => {
      cachedDatabase = { value, expiresAt: Date.now() + HEALTH_CACHE_MS };
      return value;
    }).catch(() => {
      cachedDatabase = { value: false, expiresAt: Date.now() + HEALTH_CACHE_MS };
      return false;
    }).finally(() => { databaseProbe = null; });
  }
  return databaseProbe;
}

export async function GET() {
  const startedAt = Date.now();
  const database = await probeDatabase();

  const healthy = database;
  return NextResponse.json(
    {
      status: healthy ? "healthy" : "degraded",
      service: "Gorkhacart Storefront & API",
      platform: "Made in Nepal 🇳🇵",
      timestamp: new Date().toISOString(),
      checks: { database },
      responseTimeMs: Date.now() - startedAt,
      currency: "NPR (Rs.)",
    },
    { status: healthy ? 200 : 503, headers: { "Cache-Control": "no-store" } }
  );
}
