# GorkhaKart reliability and security audit

Last local verification: 2026-11-26.

## Verified locally

| Area | Result | Evidence |
|---|---|---|
| HTTP 500 handling | Pass | Next error boundaries, generic API errors, production build |
| HTTP 503 handling | Pass | Web/API health and unavailable-service smoke tests |
| Database outage | Pass | Runtime health returns safe `503`; API fallback starts |
| Redis outage | Pass | API starts with workers disabled and safe fallback |
| API downtime | Pass | Checkout preserves cart and reports failure; no false confirmation |
| HTTPS enforcement | Pass locally | Production proxy returns `308` without HTTPS forwarding |
| Session isolation | Pass | 11/11 auth-isolation tests; admin/customer cookies are separate |
| Cookie corruption/revocation | Pass | Edge-session and auth-isolation tests |
| Password handling | Pass | Bcrypt/scrypt verification; no plaintext session or password output |
| Role access control | Pass | Admin/customer route guards and API tests |
| SQL injection | Pass | Parameterized Prisma access and sanitization suite |
| XSS/unsafe output | Pass | Sanitization suite and escaped JSON-LD |
| CSRF/origin controls | Pass | Same-origin enforcement and CORS `403` runtime check |
| Error-message leakage | Pass | Production AppError sanitization and public API error mapping |
| JavaScript failure fallback | Pass | `noscript` browsing notice and error boundaries |
| Form validation | Pass | Route validation and authentication/form test suites |
| Broken local routes | Pass | Production route generation and 404 smoke check |
| Image/script optimization | Pass | Next production image optimization and build output |
| Concurrent probe behavior | Pass locally | Bounded load probe and shared health-probe deduplication |

## Verified commands

```bash
pnpm --filter @gorkhakart/api test
pnpm --filter @gorkhakart/api build
pnpm --filter web lint
pnpm --filter web test -- src/lib/__tests__/auth-isolation.test.ts
pnpm smoke:web
pnpm smoke:api
pnpm smoke:load
```

The full E2E runner reports 236/236 passed. The production Webpack build generated all 66 static pages successfully.

## Requires deployed infrastructure

These checks cannot be proven from the current local workspace:

- Authoritative DNS correctness, propagation, alternate resolvers, and domain-expiration behavior.
- Public certificate issuance, renewal, and real production HTTPS routing.
- External payment, email, image, video, and mailto link availability.
- Healthy-database performance and connection-pool behavior.
- Thousands of concurrent production users and CPU/memory saturation.
- Real 3G/4G browser performance and device matrix.

Use [DEPLOYMENT-RELIABILITY-CHECKLIST.md](./DEPLOYMENT-RELIABILITY-CHECKLIST.md) to close these items in staging and production.
