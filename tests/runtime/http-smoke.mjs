#!/usr/bin/env node

/**
 * Production smoke checks for the GorkhaKart web runtime.
 *
 * Usage:
 *   SMOKE_BASE_URL=https://staging.example.com node tests/runtime/http-smoke.mjs
 *   SMOKE_FORWARD_PROTO=https node tests/runtime/http-smoke.mjs
 */

const baseUrl = (process.env.SMOKE_BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const forwardedProto = process.env.SMOKE_FORWARD_PROTO;

async function request(path) {
  const headers = forwardedProto ? { "x-forwarded-proto": forwardedProto } : {};
  const response = await fetch(`${baseUrl}${path}`, { headers, redirect: "manual" });
  const text = await response.text();
  let body = null;
  try { body = text ? JSON.parse(text) : null; } catch { /* HTML response */ }
  return { response, body };
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const root = await request("/");
assert([200, 308].includes(root.response.status), `GET / returned ${root.response.status}`);
if (root.response.status === 308) {
  assert(root.response.headers.get("location")?.startsWith("https://"), "HTTP did not redirect to HTTPS");
}

const missing = await request("/this-route-should-not-exist");
assert(missing.response.status === 404, `Unknown route returned ${missing.response.status}, expected 404`);

const health = await request("/api/health");
assert([200, 503].includes(health.response.status), `Health returned unexpected ${health.response.status}`);
assert(health.body?.status === "healthy" || health.body?.status === "degraded", "Health response has no safe status");
assert(health.response.headers.get("cache-control")?.includes("no-store"), "Health response is cacheable");

const securityHeaders = ["content-security-policy", "x-frame-options", "x-content-type-options", "referrer-policy"];
for (const header of securityHeaders) {
  assert(health.response.headers.has(header), `Missing security header: ${header}`);
}

console.log(JSON.stringify({
  ok: true,
  baseUrl,
  checks: {
    root: root.response.status,
    unknownRoute: missing.response.status,
    health: health.response.status,
    securityHeaders: securityHeaders.length,
  },
}, null, 2));
