#!/usr/bin/env node

/** Runtime checks for the compiled Express API. */
const baseUrl = (process.env.API_SMOKE_BASE_URL || "http://localhost:4000").replace(/\/$/, "");

async function request(path, headers = {}) {
  const response = await fetch(`${baseUrl}${path}`, { headers });
  const text = await response.text();
  let body = null;
  try { body = text ? JSON.parse(text) : null; } catch { /* non-JSON body */ }
  return { response, body };
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const health = await request("/api/health", { Origin: "http://localhost:3000" });
assert(health.response.status === 200 || health.response.status === 503, `Health returned ${health.response.status}`);
assert(["healthy", "degraded"].includes(health.body?.status), "Health response is not standardized");
assert(health.response.headers.get("cache-control")?.includes("no-store"), "API health response is cacheable");

for (const path of ["/api/inventory", "/api/checkout"]) {
  const unavailable = await request(path, { Origin: "http://localhost:3000" });
  assert(unavailable.response.status === 503, `${path} returned ${unavailable.response.status}, expected 503`);
  assert(typeof unavailable.body?.error === "string", `${path} did not return a safe error message`);
}

const forbidden = await request("/api/health", { Origin: "https://evil.example" });
assert(forbidden.response.status === 403, `Disallowed origin returned ${forbidden.response.status}, expected 403`);
assert(forbidden.body?.code === "CORS_FORBIDDEN", "CORS response code is not standardized");

for (const header of ["content-security-policy", "strict-transport-security", "x-content-type-options"]) {
  assert(health.response.headers.has(header), `Missing API security header: ${header}`);
}

console.log(JSON.stringify({
  ok: true,
  baseUrl,
  checks: { health: health.response.status, unavailableServices: 2, cors: forbidden.response.status, securityHeaders: 3 },
}, null, 2));
