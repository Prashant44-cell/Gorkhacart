# Authentication and customer isolation handover

## Implemented
- Customer password authentication fails closed when the backend rejects credentials or is unavailable. Signup never creates an offline identity.
- Google uses authorization code flow, state, nonce, PKCE and Google's official server verification library. A unique Google subject identifies returning accounts.
- Google login never silently links to an existing password account by email. That customer must use their existing password until an explicitly authenticated account-linking feature exists.
- Password signup always creates CUSTOMER records. Customer signin rejects seller/admin accounts.
- Browser authentication uses encrypted AES-256-GCM HttpOnly cookies, not localStorage tokens. Cookies are Secure in production and SameSite=Lax.
- Logout persists a hash of the revoked cookie; replay of that cookie is denied. Sessions expire after eight hours, one hour for admins. Existing old-format cookies are invalidated by this change.
- Admin passwords are verified with salted scrypt. Invalid/malformed hash configuration fails closed. Admin identity is never prefilled.
- Customer order APIs filter by the authenticated customer ID. Profile pages no longer invent example orders.
- Seller access is disabled. Historical database records remain. The original Add Item component is unchanged and reused at /admin/products; catalog writes require admin authorization.
- Environment files are ignored by Git, container contexts and Next output tracing. Browser code receives no server secrets.
- Local Postgres/Redis ports bind to loopback. Local Compose has no default database password.

## Setup required before real Google sign-in
1. Configure the same GOOGLE_CLIENT_ID in the API and web environments. Set GOOGLE_CLIENT_SECRET only in the web server environment.
2. Register the exact GOOGLE_REDIRECT_URI in the Google OAuth client. Local example: http://localhost:3000/api/auth/google/callback. Use HTTPS for deployment.
3. Apply the additive google_subject migration to the existing database after reviewing its migration history. This repository has no complete baseline migration history, so do not blindly run migrate deploy against an existing unbaselined database. The SQL is in packages/db/prisma/migrations/20261103000000_google_identity/migration.sql.
4. Run pnpm --filter @gorkhakart/db generate and restart the API. No database migration was executed during these changes.
5. Configure a unique SESSION_SECRET (at least 32 random characters), API JWT_SECRET, ADMIN_EMAIL and ADMIN_PASSWORD_HASH. Generate the admin hash using scripts/hash-admin-password.js; do not use a password previously shipped in frontend source.
6. Test two real Google accounts: distinct first registrations, returning to the same account, switching accounts, logout and each account's private orders.

Google flow reference: https://developers.google.com/identity/openid-connect/openid-connect

## Deployment limits and remaining work
- Browser sessions and admin access are protected in code. Database disk encryption, encrypted backups, TLS for database connections, firewall rules and production account ownership are infrastructure settings and have not been verified here.
- Runtime order/catalog storage remains local JSON. Keep the private data directory outside public/, restrict its OS permissions, and use encrypted storage/backups. It is not suitable for multiple independent instances; migrate it to transactional database storage before scaling.
- Session revocations require persistent shared private storage across web instances. The current limiter is in-process; use a shared limiter for multi-instance deployment. TRUST_PROXY must stay false unless a trusted reverse proxy strips incoming forwarding headers.
- Deactivated database accounts are rejected at the next backend signin. Existing web customer sessions last until expiry or logout; immediate global user revocation needs a centralized session/account-status store.
- Admin MFA and a secure password reset/account-linking flow are not implemented.
- Payment-provider settlement and transactional inventory reservation are not completed by these authentication changes. The existing checkout/order storage is not a production payment system.
- Deletion requests are recorded as pending review, not falsely marked as erased. No account data was deleted.
- A previous frontend admin password and local database default were embedded in source. Treat those values as exposed if ever used; rotate privately before deployment. No live credentials were changed.
- This checkout had no Git commits, so historical exposure could not be audited.

## Verification
- Run `pnpm --filter @gorkhakart/api test`: passes 28 tests across 3 suites (`customer-isolation.test.ts`, `security.test.ts`, `auth.service.test.ts`).
- Run `pnpm --filter web build`: compiles 53 routes cleanly with 0 TypeScript/Turbopack errors.
- Run `pnpm turbo run test`: all 6 tasks pass across monorepo packages.
- Real Google consent and database persistence require the setup above; mocked tests do not substitute for that end-to-end check.
