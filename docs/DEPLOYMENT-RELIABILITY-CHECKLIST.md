# GorkhaKart deployment reliability checklist

Run these checks against the deployed hostname after DNS and TLS are configured. The local smoke tests do not prove external DNS or certificate behavior.

## Runtime smoke tests

```bash
SMOKE_BASE_URL=https://your-host.example pnpm smoke:web
API_SMOKE_BASE_URL=https://api.your-host.example pnpm smoke:api
LOAD_BASE_URL=https://your-host.example LOAD_PATH=/api/health LOAD_REQUESTS=1000 LOAD_CONCURRENCY=100 LOAD_MAX_P95_MS=1000 pnpm smoke:load
```

Record the status distribution and p50/p95/max latency from each run.

## DNS

- Query the authoritative nameservers and at least two public resolvers (for example, Google and Cloudflare).
- Confirm the apex and `www` records point to the intended deployment.
- Confirm no stale A, AAAA, CNAME, or wildcard record routes traffic elsewhere.
- Repeat after TTL expiry and record propagation time.
- Test the hostname after intentional renewal/expiration simulation in a staging domain; never wait for production expiration.

## HTTPS and headers

- Confirm HTTP redirects to HTTPS with status `308`.
- Confirm the certificate hostname, chain, renewal, and TLS versions.
- Confirm HSTS, CSP, frame protection, content-type protection, and referrer policy headers.

## Failure recovery

- Stop the database and confirm health returns `503` without stack traces.
- Stop Redis and confirm the API remains available in documented fallback mode.
- Restart web and API processes and verify customer sessions, admin session expiry policy, and revoked sessions.
- Restore dependencies and confirm health returns to `200` without a deployment restart.

## Traffic and data safety

- Run the bounded load probe with the production rate limits agreed in advance.
- Watch CPU, memory, event-loop latency, database connections, and error rates.
- Test large catalog queries and image-heavy pages under throttled 3G/4G profiles.
- Confirm external payment, email, image, and mailto links from the deployed browser.
