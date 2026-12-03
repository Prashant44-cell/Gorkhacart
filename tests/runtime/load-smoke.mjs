#!/usr/bin/env node

/**
 * Bounded concurrency probe. Use only against an environment you own.
 * LOAD_BASE_URL=http://localhost:3000 LOAD_PATH=/api/health LOAD_REQUESTS=500 LOAD_CONCURRENCY=50 node tests/runtime/load-smoke.mjs
 */
const baseUrl = (process.env.LOAD_BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const path = process.env.LOAD_PATH || "/api/health";
const requests = Math.max(1, Math.min(10000, Number(process.env.LOAD_REQUESTS || 200)));
const concurrency = Math.max(1, Math.min(500, Number(process.env.LOAD_CONCURRENCY || 25)));
const maxP95Ms = Number(process.env.LOAD_MAX_P95_MS || 0);
const headers = process.env.LOAD_FORWARD_PROTO ? { "x-forwarded-proto": process.env.LOAD_FORWARD_PROTO } : {};

const results = [];
let next = 0;
async function worker() {
  while (true) {
    const index = next++;
    if (index >= requests) return;
    const start = performance.now();
    try {
      const response = await fetch(`${baseUrl}${path}`, { headers });
      results[index] = { status: response.status, ms: performance.now() - start };
    } catch (error) {
      results[index] = { status: 0, ms: performance.now() - start, error: String(error) };
    }
  }
}

await Promise.all(Array.from({ length: Math.min(concurrency, requests) }, worker));
const statuses = Object.create(null);
for (const result of results) statuses[result.status] = (statuses[result.status] || 0) + 1;
const timings = results.map((result) => result.ms).sort((a, b) => a - b);
const percentile = (p) => timings[Math.min(timings.length - 1, Math.floor(timings.length * p))];
const failures = results.filter((result) => result.status === 0);

if (failures.length > 0) {
  throw new Error(`${failures.length}/${requests} requests failed: ${failures[0].error}`);
}
const p95Ms = percentile(0.95);
if (maxP95Ms > 0 && p95Ms > maxP95Ms) {
  throw new Error(`p95 latency ${p95Ms.toFixed(1)}ms exceeded configured limit ${maxP95Ms}ms`);
}

console.log(JSON.stringify({
  ok: true,
  baseUrl,
  path,
  requests,
  concurrency,
  statuses,
  latencyMs: { p50: Number(percentile(0.5).toFixed(1)), p95: Number(p95Ms.toFixed(1)), max: Number(Math.max(...timings).toFixed(1)) },
  p95LimitMs: maxP95Ms || null,
}, null, 2));
