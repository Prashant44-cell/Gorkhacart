# 🇳🇵 Gorkhacart — Monorepo Architecture, Security & Operational Handoff Guide (v1.0.0)

> **Engineering Handoff & Technical Blueprint Document — Version 1.0 (v1.0.0)**  
> **Target Audience:** Senior Full-Stack Engineers, Tech Leads, Software Architects & Compliance Officers  
> **Repository:** [`Prashant44-cell/Gorkhacart`](https://github.com/Prashant44-cell/Gorkhacart) (`d:/GorkhaKart`)  
> **Status:** Version 1.0 Production-Ready Storefront & Single-Owner Admin Operations Console  
> **Current Version:** `v1.0.0` (Updated December 5, 2026 / २०८३)

---

## 📑 Table of Contents

1. [Project Overview & Operating Model](#1-project-overview--operating-model)
2. [Technology Stack](#2-technology-stack)
3. [Repository Structure & Key Deliverables](#3-repository-structure--key-deliverables)
4. [Architecture and Data Flow](#4-architecture-and-data-flow)
5. [Local Setup & Environment](#5-local-setup--environment)
6. [Environment Variables & Secrets](#6-environment-variables--secrets)
7. [Application Features & Route Access Matrix](#7-application-features--route-access-matrix)
8. [Database Schema & API Conventions](#8-database-schema--api-conventions)
9. [Development Workflow & Commands](#9-development-workflow--commands)
10. [Testing, Quality & Verification Results](#10-testing-quality--verification-results)
11. [Nepal Legal & E-Commerce Compliance Audit Summary](#11-nepal-legal--e-commerce-compliance-audit-summary)
12. [Master Logistics & Threat Modeling Blueprint](#12-master-logistics--threat-modeling-blueprint)
13. [Security Hardening & Input Sanitization](#13-security-hardening--input-sanitization)
14. [Version 1.0 Release Status: Work Completed & Verified](#14-version-10-release-status-work-completed--verified)
15. [Next Update (v1.1 Roadmap): Upcoming Features & Integrations](#15-next-update-v11-roadmap-upcoming-features--integrations)
16. [Handover Checklist & Deployment Prerequisites](#16-handover-checklist--deployment-prerequisites)
17. [Documentation References & External Links](#17-documentation-references--external-links)

---

## 1. Project Overview & Operating Model

**Gorkhacart** is a high-performance e-commerce platform engineered specifically for the commercial, geographical, and statutory landscape of **Nepal across all 7 Provinces and 77 Districts**.

### Current Operational Model
- **Storefront & Catalog:** Next.js 16 App Router customer shopping experience featuring responsive filtering, category discovery, product variants, warehouse stock resolution, promotional offers, verified customer reviews, dedicated `/cart` & persistent cart drawer, dark/light/system themes, and order tracking.
- **Merchant Operating Model (First-Party Retailer):** While historical terms referenced an intermediary marketplace, active application flows operate as a **direct online retailer / merchant of record**. All product creation, variant configuration, pricing, warehouse inventory allocation, offers, and deletions are managed strictly by Gorkhacart administrators via `/admin/products`.
- **Seller Functionality Deprecated:** Public seller registration, onboarding, dashboards, and seller-specific API endpoints are **fully disabled (returning 404)**. Historical database models (`Seller`, `SellerApplication`, foreign keys) are preserved to prevent data loss and ensure historical order referential integrity.
- **Customer Account Isolation:** Customer authentication supports **Supabase Auth** (`@supabase/ssr`, `@supabase/supabase-js`) with local bcrypt password authentication fallback and password recovery (`/forgot-password`, `/reset-password`). On `apps/web`, social login endpoints (`/api/auth/google`, `/api/auth/facebook`) return HTTP `410` in favor of email/password authentication; the Express service (`apps/api`) retains server-side `google-auth-library` token verification (`googleSubject`). Web sessions use encrypted `AES-256-GCM` HttpOnly cookies (`gk_session`) with cryptographic revocation hashes on logout.
- **Checkout, Payments & Order Alerts:** Unauthenticated shoppers on `/checkout` and `/track-order` are presented with an inline authentication gate preserving cart state. Checkout supports COD, authoritatively calculated province/district delivery quotes, eSewa EPAY v2 HMAC initiation/verification endpoints, and automatic **Admin WhatsApp order alerts** targeting the configured admin recipient alongside a live SSE stream (`/api/admin/orders/stream`).
- **Logistics & Security Blueprints:** Dual-track architecture, deployment reliability, and pre-deployment compliance specifications are committed in [`docs/`](docs/).

---

## 2. Technology Stack

### Core Runtimes & Monorepo Engine
- **Node.js:** `>= 20.0.0`
- **Package Manager:** `pnpm@10.20.0` (enforced via workspace `packageManager`)
- **Monorepo Engine:** `turbo@^2.10.5` with pnpm workspaces
- **TypeScript:** Strict type checking across monorepo (`^5` / `^5.5.0`)

### Applications & Packages
| Scope | Technology | Version | Purpose |
|---|---|---|---|
| **Storefront & Admin Web** | Next.js (App Router) | `16.2.10` | SSR, dynamic routes, request proxy, SSE streams, SEO schemas, admin console |
| **Frontend Framework** | React / React DOM | `19.2.4` | Server/Client Components, concurrent features & interactive UI primitives |
| **Styling & Design** | Tailwind CSS / PostCSS | `^4` | CSS-first design system (`@theme`), floating inputs, theme tokens (`light`/`dark`/`system`) |
| **Client State** | Zustand | `^5.0.14` | Reactive shopping cart, language state (`en`/`ne`), command palette, auth mirrors |
| **Backend API Service** | Express | `^4.21.0` | Modular REST API, auth controller, background lock reconciliation (`apps/api`) |
| **Database ORM** | Prisma Client | `^6.9.0` | Type-safe PostgreSQL schema, logistics geography, product system & inventory models |
| **Caching & Distributed Locks** | Redis / `ioredis` | Redis 7 / `^5.4.0` | Soft inventory locking (TTL) and sub-millisecond caching |
| **Mobile App** | Expo / React Native | `~57.0.7` / `0.86.0` | Cross-platform mobile foundation (`apps/mobile`, scaffolded) |
| **Validation & Sanitization** | Zod / Native Crypto | `^3.25.76` / `^3.23.0` | Request validation schemas, `safe-sanitize.ts` prototype protection |
| **Authentication & Security** | `@supabase/ssr`, `@supabase/supabase-js`, `bcryptjs`, Node `crypto`, `google-auth-library` | Current | Supabase email/password auth, salted scrypt admin hashes, AES-256-GCM cookies, timing-safe HMAC |

---

## 3. Repository Structure & Key Deliverables

```
d:/GorkhaKart/
├── apps/
│   ├── web/                         # Next.js 16 Storefront, Customer & Admin Web App
│   │   ├── src/
│   │   │   ├── app/                 # App Router pages & API route handlers
│   │   │   │   ├── admin/           # Executive Admin Console (5 tabs: Overview, Orders, Inventory, Delivery Rates & Hub, WhatsApp Alerts)
│   │   │   │   ├── admin/products/  # Admin Product System (Catalog, Advanced Editor, Offers, Warehouses, Reviews)
│   │   │   │   ├── admin/delivery-partners/ # Encrypted Delivery Partner Registry
│   │   │   │   ├── admin-login/     # Isolated Admin Gateway (scrypt challenge/verify)
│   │   │   │   ├── api/             # Route handlers (auth, catalog, checkout, esewa, admin/orders/stream, admin/whatsapp, health)
│   │   │   │   ├── cart/            # Dedicated shopping bag & summary page
│   │   │   │   ├── catalog/         # Dynamic catalog filtering, search & [id] detail page
│   │   │   │   ├── checkout/        # Customer checkout, delivery quote & esewa callback
│   │   │   │   ├── deals/           # Daily flash sale showcases
│   │   │   │   ├── forgot-password/ # Customer password recovery request
│   │   │   │   ├── reset-password/  # Password reset completion flow
│   │   │   │   ├── profile/         # Customer account dashboard, saved addresses, wishlist & orders
│   │   │   │   ├── track-order/     # Order tracking with scramble ID reveal & return workflow
│   │   │   │   ├── terms/, privacy/, refunds/, cookies/, accessibility/, about/, careers/, help/
│   │   │   ├── components/
│   │   │   │   ├── admin/           # AdminLiveOrderAlerts, AdminWhatsAppPanel, AdminDeliveryRatesPanel, OffersAdminPanel, WarehousesAdminPanel, ReviewsModerationPanel, ProductAdvancedEditor
│   │   │   │   ├── footer/          # Blended 3-column Gorkhacart Footer ("Built in Nepal. Shop online.")
│   │   │   │   ├── navigation/      # MainHeader, CategoryNavBar, AdminSidebar, AdminHeader, CommandPalette, ShortcutProvider
│   │   │   │   ├── theme/           # ThemeProvider, ThemeSelector, ThemeBootstrapScript
│   │   │   │   └── ui/              # FloatingInput, MorphingButton, TextScramble, DataTable, ConfirmDialog, States, Skeleton
│   │   │   ├── lib/
│   │   │   │   ├── product-system/  # offers.ts, warehouses.ts, reviews.ts, related.ts, presenter.ts, validation.ts, audit.ts, events.ts, storage.ts
│   │   │   │   ├── supabase/        # client.ts, server.ts, middleware.ts, config.ts
│   │   │   │   └── *.ts             # admin-whatsapp-server.ts, whatsapp-message.ts, delivery-care.ts, delivery-geography.ts, delivery-rates.ts, session.ts, safe-sanitize.ts, catalog-store.ts, theme.ts
│   │   │   ├── store/               # Zustand authStore, useCartStore, language-store, adminAuthStore, command-palette-store
│   │   │   └── proxy.ts             # Edge Proxy: 404 on seller/probe routes, origin checks, rate limits, admin guards
│   │   ├── .gorkhakart_data/        # Local atomic JSON persistence directory (ignored by Git/Docker/NFT)
│   │   ├── certificates/            # Local HTTPS dev certificates generated by Next.js (ignored via apps/web/.gitignore)
│   │   ├── next.config.ts           # CSP headers, AVIF/WebP image config, NFT tracing excludes
│   │   └── package.json             # Web scripts (dev uses next dev --experimental-https -p 3000)
│   ├── api/                         # Express Core Backend Service (port 4000)
│   │   └── src/
│   │       ├── index.ts             # Express entry point, CORS whitelist, helmet, rate limits
│   │       ├── customer-isolation.test.ts # Vitest suite: Customer 1, 2 & Admin isolation
│   │       ├── security.test.ts     # Vitest suite: Scrypt admin, session tampering, seller 404s
│   │       └── modules/             # Auth, catalog, inventory, checkout, orders
│   └── mobile/                      # Expo ~57 / React Native 0.86 mobile scaffolding
├── packages/
│   ├── shared/                      # Shared types, Zod schemas, tax engine (nepal-tax.ts), eSewa/Khalti adapters, SIWE
│   ├── db/                          # Prisma schema (products, logistics geography, quotes, ledgers), migrations, seed script
│   ├── api-client/                  # Typed SDK for client-to-API HTTP calls
│   ├── design-system/               # Shared theme tokens & UI primitives
│   └── tsconfig/                    # Base strict TypeScript configurations
├── scripts/
│   ├── hash-admin-password.js       # CLI tool to generate scrypt salt:hash for ADMIN_PASSWORD_HASH
│   └── verify-marketplace.ts        # Marketplace tax, SIWE, inventory & eSewa signature verification script
├── docs/
│   ├── IMPLEMENTATION_PLAN_LOGISTICS_AND_SECURITY.md # 2,688-line Master Logistics & Security Blueprint
│   ├── FINAL_PRE_DEPLOYMENT_CHECKLIST.md             # 6-Gate production verification specification
│   ├── DEPLOYMENT-RELIABILITY-CHECKLIST.md           # Hostname DNS, TLS, outage & load verification runbook
│   ├── RELIABILITY-SECURITY-AUDIT.md                 # Local verification matrix & external infra scope
│   ├── NEPAL_ECOMMERCE_COMPLIANCE_AUDIT.md           # Comprehensive statutory compliance audit report
│   ├── DESIGN_SYSTEM.md                              # Token-driven UI design system & WCAG 2.2 AA spec
│   ├── POLICY_REVIEW_DRAFT.md                        # Legal counsel review draft for policies
│   └── security-handover.md                          # Authentication, cookies, secrets & customer isolation handover
├── tests/
│   ├── e2e/                         # Master 4-tier E2E runner (26 suites, 236 tests via node tests/e2e/runner.mjs)
│   └── runtime/                     # Live smoke tests: http-smoke.mjs, api-smoke.mjs, load-smoke.mjs
├── docker-compose.yml               # Local PostgreSQL 16 & Redis 7 container orchestration (loopback-bound)
├── turbo.json                       # Turborepo task pipeline definitions
├── pnpm-workspace.yaml              # pnpm monorepo workspace package globs
└── package.json                     # Monorepo root scripts (dev, build, test, smoke:web, smoke:api, smoke:load)
```

---

## 4. Architecture and Data Flow

```mermaid
flowchart LR
    Browser["Next.js Storefront / Admin\n(HTTPS Port 3000)"] --> Proxy["proxy.ts\n(Edge Gatekeeper)"]
    Proxy -->|Customer Auth / API Calls| WebAPI["Next.js Route Handlers\n& Supabase Auth"]
    WebAPI -->|Backend Sync| ExpressAPI["Express API Service\n(Port 4000)"]
    Proxy -->|Admin Session & SSE| AdminConsole["/admin & /admin/products"]
    AdminConsole -->|Order Events & Status| WhatsApp["WhatsApp Alert Dispatcher\n(Confidential / API)"]
    Proxy -->|Seller / Probe Routes Blocked| 404["404 Not Found"]
    ExpressAPI --> Prisma["Prisma Client ORM"]
    ExpressAPI --> Redis["Redis 7 (Locks & Cache)"]
    Prisma --> Postgres["PostgreSQL 16"]
    WebAPI --> Storage[".gorkhakart_data\n(Atomic Local Runtime)"]
```

1. **Authentication Flow:**
   - Web customer sign-up, login, email confirmation (`/auth/callback`), and password reset (`/forgot-password`, `/reset-password`) run through **Supabase Auth** when configured, with local password verification fallback on `apps/web` and Express verification on `apps/api`.
   - On success, the server issues an encrypted `AES-256-GCM` HttpOnly cookie (`gk_session`).
   - Logout calls `revokeSession()`, persisting a SHA-256 hash of the revoked token; replay attempts are rejected.
2. **Catalog, Checkout & Real-Time Admin Flow:**
   - Public visitors browse categories, product variants, active offers, warehouse stock availability, and verified reviews (`product-system/`), adding items to the Zustand cart.
   - Catalog/offer/warehouse/review moderation writes are restricted to authenticated administrators at `/admin/products`.
   - On checkout order creation (`POST /api/checkout/orders`), delivery rates are authoritatively quoted per province/district/municipality, eSewa EPAY v2 signatures can be initiated/verified via HMAC, `TextScramble` reveals the order confirmation code, live SSE pushes updates to `AdminLiveOrderAlerts` (`/api/admin/orders/stream`), and `admin-whatsapp-server.ts` dispatches order alerts to the configured admin WhatsApp number (`ADMIN_WHATSAPP_NUMBER`).
   - In development mode without PostgreSQL, local catalog, order, WhatsApp config/log, and compliance records write atomically (`.tmp` -> rename) inside `.gorkhakart_data/` (`PRIVATE_DATA_DIR`).
3. **Data Protection & Sanitization:**
   - `safe-sanitize.ts` strips `__proto__`, `constructor`, and `prototype` keys from user input while preserving `BigInt`, `Date`, `Buffer`, `RegExp`, and `Symbol` types.
   - Delivery partner records are sealed with AES-256-GCM encryption at rest (`delivery-partners.enc`).

---

## 5. Local Setup & Environment

### Prerequisites
- Node.js `>= 20.0.0`
- pnpm `10.20.0`
- Docker (optional, for local PostgreSQL 16 and Redis 7)

### Quick Start
```bash
# 1. Install workspace dependencies
pnpm install

# 2. Configure environment files from committed examples
cp .env.example .env
cp apps/api/.env.example apps/api/.env
cp packages/db/.env.example packages/db/.env
# Set a strong private POSTGRES_PASSWORD in .env, align DATABASE_URL across .env files,
# and create apps/web/.env.local using the web environment variables listed in Section 6

# 3. Start Docker dependencies (PostgreSQL 16 & Redis 7 on 127.0.0.1)
docker compose up -d

# 4. Generate Prisma client, push schema & optionally seed baseline data
pnpm db:generate
pnpm db:push
pnpm db:seed

# 5. Start development servers concurrently (Web HTTPS on 3000 + Express API HTTP on 4000)
pnpm dev
```
- **Storefront & Customer UI:** `https://localhost:3000` (`next dev --experimental-https -p 3000`; local TLS certs in gitignored `apps/web/certificates/`)
- **Admin Login Gateway:** `https://localhost:3000/admin-login`
- **Backend API Listener:** `http://localhost:4000`
- **API Health Checks:** `https://localhost:3000/api/health` and `http://localhost:4000/api/health`

---

## 6. Environment Variables & Secrets

All environment files (`.env`, `.env.*`), `.gorkhakart_data/`, and local TLS certificates (`apps/web/certificates/`, `*.pem`) are strictly excluded from version control via `.gitignore`, excluded from Docker contexts via `.dockerignore`, and excluded from Next.js server asset tracing via `next.config.ts`. Committed templates exist at [`.env.example`](.env.example), [`apps/api/.env.example`](apps/api/.env.example), and [`packages/db/.env.example`](packages/db/.env.example) (all templates use blank or placeholder values only).

| Location | Key Variable | Purpose |
|---|---|---|
| Root Compose | `POSTGRES_PASSWORD` | Private database password for local Docker (`127.0.0.1` bound) |
| `apps/web` | `SESSION_SECRET` | 32+ character key for AES-256-GCM cookie encryption |
| `apps/web` | `ADMIN_EMAIL` | Verified administrator email |
| `apps/web` | `ADMIN_PASSWORD_HASH` | Salted scrypt hash (`salt:hash`) generated via script |
| `apps/web` | `NEXT_PUBLIC_SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase project URL and public anon key for customer auth |
| `apps/web` | `SUPABASE_SERVICE_ROLE_KEY` | Server-only Supabase admin key for server verification/recovery |
| `apps/web` | `NEXT_PUBLIC_SITE_URL` | Canonical web URL (e.g., `https://localhost:3000` locally or production HTTPS domain) |
| `apps/web` *(optional)* | `ADMIN_WHATSAPP_NUMBER` | Admin order alert WhatsApp recipient (keep confidential in private `.env.local`) |
| `apps/web` *(optional)* | `META_WHATSAPP_*` / `TWILIO_*` / `WHATSAPP_WEBHOOK_*` | Automated server-side WhatsApp dispatch via Meta Cloud API, Twilio, or custom webhook |
| `apps/web` *(optional)* | `PRIVATE_DATA_DIR`, `REQUIRE_POSTGRES`, `TRUST_PROXY` | Custom local JSON path, strict Postgres mode, proxy header trust flag (`false` unless behind trusted proxy) |
| `apps/api` | `DATABASE_URL` | PostgreSQL connection string (`sslmode=require` in production) |
| `apps/api` | `JWT_SECRET` | Secret key for signing internal API tokens |
| `apps/api` | `REDIS_URL` | Redis connection URL for inventory locks |
| `apps/api` | `GOOGLE_CLIENT_ID` | Google OAuth Client ID for API backend ID-token verification |

> [!TIP]
> To generate a secure administrator scrypt password hash, run:
> ```bash
> node scripts/hash-admin-password.js <new-password>
> ```

---

## 7. Application Features & Route Access Matrix

| Route / Prefix | Access Level | Description & Protection Mechanism |
|---|---|---|
| `/`, `/catalog`, `/catalog/[id]`, `/deals` | Public | Storefront browsing, variant selector, offers, verified reviews, delivery preview |
| `/cart` | Public | Dedicated cart breakdown page mirroring persistent Zustand cart state |
| `/login`, `/signup`, `/forgot-password`, `/reset-password`, `/auth/callback` | Public | Customer email/password sign-in, Supabase registration, and password recovery |
| `/checkout`, `/checkout/payment/esewa/callback` | Customer | Checkout flow with inline auth gate, delivery quotation, eSewa callback & `TextScramble` order ID reveal |
| `/profile`, `/track-order` | Customer | Order history, saved addresses, wishlist, account deletion request, tracking & returns |
| `/admin-login` | Public | Administrative sign-in gateway (`/api/auth/admin/challenge`, `/verify` & `/login`) with scrypt verification |
| `/admin` | Admin Only | Executive Dashboard with 5 tabs (`Overview`, `Orders`, `Inventory`, `Delivery Rates & Hub`, `WhatsApp Alerts`) + live SSE order alert bell |
| `/admin/products` | Admin Only | Unified catalog manager, `ProductAdvancedEditor` (variants), offers, warehouses & review moderation |
| `/admin/delivery-partners` | Admin Only | Encrypted delivery partner registry (individual and corporate couriers) |
| `/api/admin/orders/stream`, `/api/admin/whatsapp/*` | Admin Only | Live SSE new-order stream and WhatsApp settings/dispatch APIs |
| `/seller`, `/seller/*`, `/api/sellers*`, `/api/admin/sellers*` | **Disabled (404)** | Deprecated seller routes blocked at `proxy.ts` (`apps/web/src/proxy.ts`) |
| `/api/auth/google`, `/api/auth/facebook` | **Disabled (410)** | Web social OAuth routes disabled in favor of Supabase/password email flows |
| `/help`, `/about`, `/careers`, `/terms`, `/privacy`, `/refunds`, `/cookies`, `/accessibility` | Public | Informational and policy pages with metadata and JSON-LD schemas |

---

## 8. Database Schema & API Conventions

### Key Prisma Models ([`packages/db/prisma/schema.prisma`](packages/db/prisma/schema.prisma) — 38 models)
- **`User`**: Core identity model supporting `CUSTOMER`, `SELLER`, and `ADMIN` roles, bcrypt password hashes, and unique `googleSubject` binding.
- **`Customer`**: Customer profiles containing Nepal addresses and order relations.
- **`Product` & `ProductVariant`**: Hybrid schema with indexed filterable columns (`specVramGb`, `specRamGb`, `priceCents`), `specsExtended` JSONB column, variant SKUs, and specifications/warranties.
- **`Warehouse`, `Inventory`, `InventoryRecord`, `InventoryLock`, `InventoryMovementRecord`**: Stock source of truth supporting multi-warehouse variant allocation, two-phase reservation, and audited movement logs.
- **`ProductOffer`, `ProductReview`, `ReviewMedia`, `ProductEvent`**: Promotional pricing/cashback offers, moderated customer reviews, and product event trails.
- **`Order` & `OrderItem`**: Full order lifecycle with immutable purchase snapshots (`specsSnapshot`).
- **Nepal Logistics Geography (`Province`, `District`, `LocalLevel`, `Ward`, `Settlement`, `DeliveryHub`, `DeliveryZone`, `DeliveryRate`, `DeliveryQuote`)**: Constitutional 7-province and 77-district routing and quotation schema.
- **`Seller` & `SellerApplication`**: Historical marketplace records preserved to protect data integrity without active seller routes.

### API Response Format
```json
// Success
{ "success": true, "data": { ... } }

// Failure
{ "success": false, "error": "Clear, user-friendly error message." }
```
Internal database connection errors and stack traces are masked behind generic `503` notices (`publicApiError`) to prevent reconnaissance attacks.

---

## 9. Development Workflow & Commands

```bash
# Run all workspace applications concurrently
pnpm dev

# Build all packages and applications (Turborepo)
pnpm build

# Run unit and integration tests across monorepo
pnpm test

# Run API test suite in isolation (Vitest)
pnpm --filter @gorkhakart/api test

# Run Web test suite in isolation (Vitest)
pnpm --filter web test

# Run 4-tier E2E test harness (26 suites / 236 tests)
node tests/e2e/runner.mjs

# Run live runtime & load smoke checks against a running server
pnpm smoke:web
pnpm smoke:api
pnpm smoke:load

# Run Next.js production build check
pnpm --filter web build

# Run TypeScript typecheck without emitting files
pnpm --filter web exec tsc --noEmit
pnpm --filter @gorkhakart/api exec tsc --noEmit

# Run ESLint across web source
pnpm --filter web lint

# Database operations
pnpm db:generate    # Regenerate Prisma Client
pnpm db:push        # Development only schema sync
pnpm db:migrate     # Create and apply migrations
pnpm db:seed        # Seed baseline database records
```

---

## 10. Testing, Quality & Verification Results

### Latest Verified Command Results (December 3, 2026)
- **Express Backend API Test Suite:** `pnpm --filter @gorkhakart/api test` (Vitest)
  - **3 / 3 Test Files PASSED — 28 / 28 Tests PASSED**
  - Covers [`customer-isolation.test.ts`](apps/api/src/customer-isolation.test.ts) (6 tests), [`security.test.ts`](apps/api/src/security.test.ts) (16 tests), and [`auth.service.test.ts`](apps/api/src/modules/auth/auth.service.test.ts) (6 tests).
- **4-Tier Master E2E Harness:** `node tests/e2e/runner.mjs`
  - **26 / 26 Test Suites PASSED — 236 / 236 Tests PASSED** (Tiers 1–4 across 20 UX/security features, 1.26s).
- **TypeScript Typechecks:**
  - `pnpm --filter @gorkhakart/api exec tsc --noEmit`: **0 errors** (`exit code 0`).
  - `pnpm --filter web exec tsc --noEmit`: **0 errors** (`exit code 0`).
- **Web App & UI Test Pipeline:** `pnpm --filter web test` (Vitest)
  - **44 / 47 Test Files PASSED — 325 / 328 Tests PASSED (3 open test failures):**
    1. `CheckoutSecuritySuite.test.ts`: delivery-quote threshold case returned HTTP `500` instead of expected `201`.
    2. `product-deletion.test.ts`: cross-origin deletion check received `Invalid request origin.` (HTTP `403`) from `proxy`/route origin guard while asserting `"Administrator authorization is required"`.
    3. `AdminSidebar.test.tsx`: test still expects `"Inventory Ledger"` link text after `AdminSidebar.tsx` updated navigation items to `Orders Management`, `Delivery Rates & Hub`, `Manage Catalog`, `Delivery Partners`, and `WhatsApp Alerts`.
- **ESLint:** `pnpm --filter web lint`
  - Exited `1` with **436 problems (251 errors, 185 warnings)** across pre-existing lint rules (`@typescript-eslint/no-explicit-any`, `no-unused-vars`, `react/no-unescaped-entities`, `react-hooks/set-state-in-effect`).
- **Historical Build & Security Audit Snapshot:** Recorded November 26, 2026 in [`docs/RELIABILITY-SECURITY-AUDIT.md`](docs/RELIABILITY-SECURITY-AUDIT.md) (66 production Webpack static pages generated; local HTTP 500/503/outage/CORS smoke checks passed; see [`docs/DEPLOYMENT-RELIABILITY-CHECKLIST.md`](docs/DEPLOYMENT-RELIABILITY-CHECKLIST.md) for deployed host verification).

---

## 11. Nepal Legal & E-Commerce Compliance Audit Summary

A comprehensive regulatory audit was conducted against current Government of Nepal legislation. For the full report, see [`docs/NEPAL_ECOMMERCE_COMPLIANCE_AUDIT.md`](docs/NEPAL_ECOMMERCE_COMPLIANCE_AUDIT.md).

### Statutory Audit Overview
1. **Electronic Commerce Act, 2081 (विद्युतीय व्यापार ऐन, २०८१)**:
   - Certified: 2081.12.03 (March 16, 2025).
   - *Status: FAIL (Action Required).* Platform requires mandatory listing on the Department of Commerce, Supplies and Consumer Protection (DoCSCP) portal (`online.doc.gov.np`).
2. **Electronic Commerce Directive, 2082 (विद्युतीय व्यापार सञ्चालन निर्देशिका, २०८२)**:
   - *Status: FAIL (Action Required).* Mandates 7-day refund turnaround for failed transactions, zero hidden fees, and electronic invoicing.
3. **Consumer Protection Act, 2075 (उपभोक्ता संरक्षण ऐन, २०७५)**:
   - *Status: PARTIAL.* 7-day return policy is published (Sec. 20). However, earlier audit findings noted undisclosed COD fee behavior and pre-tax base price card display requiring final legal/retail alignment (Sec. 19).
4. **The Privacy Act, 2075 (वैयक्तिक गोपनीयता सम्बन्धी ऐन, २०७५)**:
   - *Status: PARTIAL.* Data minimization and encrypted sessions are implemented. Account erasure (`/api/user/delete-account`) currently logs requests as `PENDING_REVIEW` for manual compliance handling rather than automated PostgreSQL PII scrubbing (Sec. 15).
5. **Inland Revenue Department (IRD) Value Added Tax Act, 2052 & E-Billing Procedures, 2074**:
   - *Status: FAIL (Action Required).* Checkout records local VAT calculations, but production launch requires sequential IRD-approved billing software integration with the IRD Central Billing Monitoring System (CBMS).
6. **Nepal Rastra Bank (NRB) Payment Systems Directives**:
   - *Status: PARTIAL / HARDENING IN PROGRESS.* Web eSewa initiate/verify HMAC routes and payment idempotency checks are implemented for sandbox/test, while live merchant keys and Khalti/Fonepay gateway redirects remain pending production integration.

---

## 12. Master Logistics & Threat Modeling Blueprint

A peer-reviewed, dual-gate verified master architecture is documented in [`docs/IMPLEMENTATION_PLAN_LOGISTICS_AND_SECURITY.md`](docs/IMPLEMENTATION_PLAN_LOGISTICS_AND_SECURITY.md) (2,688 lines) and [`docs/FINAL_PRE_DEPLOYMENT_CHECKLIST.md`](docs/FINAL_PRE_DEPLOYMENT_CHECKLIST.md).

### Track 1: Nepal Logistics Engine
- **Geography & Topology:** Dual routing engine covering **Kathmandu Valley** (rapid in-house bike/van dispatch) vs. **Out-of-Valley** (regional hub-and-spoke linehaul network across 7 Provinces and 77 Districts using 3PL partners like Pathao Logistics and Nepal Can Move).
- **Relational Data Models:** Prisma models for `Province`, `District`, `LocalLevel`, `Ward`, `Settlement`, `DeliveryHub`, `DeliveryPoint`, `RoadRoute`, `DeliveryZone`, `DeliveryRate`, `DeliveryQuote`, `DeliveryAttempt`, and `DeliveryException`.
- **Dual-Mode Proof of Delivery (POD):**
  - *Online:* 6-digit SMS OTP verified upon physical handover.
  - *Offline Himalayan Voucher Protocol:* Asymmetric **Ed25519 digital signature** and a 12-character Crockford-Base32 voucher ($1.15 \times 10^{18}$ permutations) specification tested in `safe-sanitize.test.ts`.
- **Double-Entry Cash on Delivery (COD) Ledger:** Balanced double-entry accounting specification ($\sum \text{Debit} \equiv \sum \text{Credit}$) across `Cash on Hand`, `In-Transit Clearing`, and `Merchant Settlement` accounts, enforcing rider cash ceilings ($\le \text{NPR 50,000}$) and NRB AML thresholds ($\ge \text{NPR 100,000}$).

### Track 2: Threat Modeling & Security Hardening
- **SEC-01 (Payment Bypass):** Create digital orders in `pending_payment` and verify eSewa/gateway HMAC callbacks with idempotency tracking.
- **SEC-02 (Hidden Surcharge):** Enforce explicit cart/delivery quotation transparency before order placement.
- **SEC-03 (HMAC Validation):** Enforce constant-time `crypto.timingSafeEqual` signature evaluation across payment callbacks.
- **SEC-04 (Stored XSS):** Sanitize JSON-LD schema strings and text inputs against closing `</script>` tags and XSS vectors.
- **SEC-05 (Prototype Pollution):** Deploy `safe-sanitize.ts` across input vectors, preserving `Date`, `Buffer`, `BigInt`, `RegExp`, and `Symbol` types.
- **SEC-06 (OTP Lockout & Rate Limiting):** Enforce IP sliding-window rate limits in `proxy.ts` and strict auth failure handling.
- **SEC-07 (Deadlock Immunity):** Apply deterministic lexicographical SKU sorting before acquiring row locks to prevent circular deadlocks (`SQLSTATE 40P01`).

---

## 13. Security Hardening & Input Sanitization

The production input sanitizer is available at [`apps/web/src/lib/safe-sanitize.ts`](apps/web/src/lib/safe-sanitize.ts):
- Recursively deep-clones objects using null-prototype dictionaries while rejecting dangerous keys: `__proto__`, `constructor`, `prototype`.
- Safely preserves native primitives and complex types (`Date`, `BigInt`, `Buffer`, `RegExp`, `Symbol`).
- Strips null-byte characters and dangerous script delimiters from text fields and prunes excessive recursion depth.

---

## 14. Version 1.0 Release Status: Work Completed & Verified

The following capabilities are committed in the repository across storefront, customer auth, admin console, and security tooling:

### A. Storefront & Customer Shopping Experience (v1.0)
- **Catalog, Product Variants & Offers:** Server-rendered catalog with dynamic filtering, variant stock status (`IN_STOCK` / `LOW_STOCK` / `OUT_OF_STOCK`), active promotions/offers (`OffersAdminPanel` / `offers.ts`), verified product reviews & moderation (`reviews.ts`), and deterministic related-product suggestions (`related.ts`).
- **Reactive Cart & Checkout:** Persistent `CartDrawer.tsx` + dedicated `/cart` route (`cart-store.ts`), province/district delivery quotation (`/api/checkout/delivery-quote`), eSewa EPAY v2 initiate/verify flow (`/checkout/payment/esewa/callback`), and animated random `TextScramble` order number display.
- **UI Polish, Theme & Storefront Footer:** Light/dark/system theme selector (`ThemeProvider`, `ThemeSelector`), global floating label inputs (`FloatingInput.tsx` + global CSS styles), `MorphingButton.tsx`, and the blended 3-column **Gorkhacart** footer (`Built in Nepal. Shop online.`, `Customer Care`, `Explore Gorkhacart`, `Policies & Accessibility`, Cash on Delivery indicator).
- **Authentication Gateway & Bilingual Interface:** Requires customer sign-in on `/checkout` and `/track-order` while preserving cart state; English and Nepali localization via `language-store.ts`.
- **Statutory Consumer & Informational Pages:** `/terms`, `/privacy`, `/refunds` (7-Day Return Policy), `/cookies`, `/accessibility` (WCAG 2.1 AA), `/about`, `/careers`, and `/help`.

### B. Customer Authentication & Identity Isolation (v1.0)
- **Supabase + Local Credential Support:** Customer login, signup, email callback (`/auth/callback`), and password recovery (`/forgot-password`, `/reset-password`) integrated with `@supabase/ssr` & `@supabase/supabase-js` and local fallback. (`/api/auth/google` and `/api/auth/facebook` are disabled on web with HTTP `410`; `apps/api` maintains verified `google-auth-library` support.)
- **Encrypted Session Management:** Issues `AES-256-GCM` HttpOnly cookies (`gk_session`) with server-side SHA-256 revocation lists on logout.
- **Strict Data Scoping & Statutory Erasure Logging:** Customers access only their own profile/orders/addresses/wishlists (`session.id`), with account deletion requests logged for Nepal tax retention review (`PENDING_REVIEW`).

### C. Single-Owner Admin Operations Console (v1.0)
- **Isolated Admin Gateway (`/admin-login`):** Challenge/verify administrative login secured with salted scrypt verification (`ADMIN_PASSWORD_HASH`).
- **Live Order Alerts & Admin WhatsApp Notifications:**
  - **Real-Time SSE Feed (`/api/admin/orders/stream`):** `AdminLiveOrderAlerts` surfaces new incoming orders live in the admin header with sound/toast notifications and pending queue counts.
  - **Automatic & Fast-Send WhatsApp Dispatch (`admin-whatsapp-server.ts`, `whatsapp-message.ts`):** New checkout orders (`POST /api/checkout/orders`) and admin status transitions (`PATCH /api/admin/orders`) automatically format customer name, address, item quantities, and totals and dispatch/prepare WhatsApp notifications targeting the configured admin recipient (`ADMIN_WHATSAPP_NUMBER`, kept confidential), configurable in the **WhatsApp Alerts** tab (`AdminWhatsAppPanel`) across `manual_wa_me`, Meta Cloud API, Twilio WhatsApp, or custom HTTPS webhooks.
- **Operational Dashboard (`/admin` — 5 Tabs):**
  - **Overview:** Computes real GMV, Net Realized Sales, Nepal VAT estimates, payment channel breakdowns, top SKUs, order status counters, and 7-province delivery reach with honest zero/empty states.
  - **Orders:** Search, filter, tracking updates, status transitions, fast-send WhatsApp button, CSV exports (with CSV formula-injection protection), and automatic stock restoration on cancellation.
  - **Inventory:** Audited stock adjustments (`/api/admin/inventory/adjust`), movement history, and database health checks.
  - **Delivery Rates & Hub:** Multi-zone shipping matrix & hub configuration (`AdminDeliveryRatesPanel`, `/api/admin/delivery-rates`).
  - **WhatsApp Alerts:** Live settings, test dispatch, provider credentials, and masked dispatch audit logs.
- **Product System Workspace (`/admin/products`):** Consolidated product creation, `ProductAdvancedEditor` (variants & specs), `OffersAdminPanel`, `WarehousesAdminPanel`, and `ReviewsModerationPanel`.
- **Delivery Partner Registry (`/admin/delivery-partners`):** Encrypted courier partner directory (`delivery-partners.enc`).

### D. Security & Quality Pipeline (v1.0)
- **Edge Route Gatekeeper (`proxy.ts`):** Blocks `/seller*`, `/api/sellers*`, `/api/admin/sellers*`, and `.env`/`.git`/`.gorkhakart_data` probes with HTTP `404`, checks mutating request origins, rate-limits `/api/auth/*` (30 req/min), and protects `/admin*`.
- **Sanitization & Timing-Safe HMAC:** `safe-sanitize.ts` and `crypto.timingSafeEqual` eSewa signature checks.
- **Automated Verification Suites:** Express API tests (`28/28`), 4-tier E2E runner (`236/236`), TypeScript (`0` errors on `api` & `web`), Web Vitest suite (`325/328`, 3 open failures), plus runtime HTTP/API/load smoke scripts in [`tests/runtime/`](tests/runtime/).

### E. Latest Dev Environment & Repository Updates (December 5, 2026)
- **HTTPS Local Web Dev Server:** Updated [`apps/web/package.json`](apps/web/package.json) `dev` script to `next dev --experimental-https -p 3000` (`https://localhost:3000`), while keeping Express API (`apps/api`) on `http://localhost:4000`.
- **Certificate & Secret Exclusions:** Updated [`apps/web/.gitignore`](apps/web/.gitignore) to ignore `certificates` (`apps/web/certificates/`), while [`.env.example`](.env.example) retains an empty `POSTGRES_PASSWORD=` placeholder alongside Docker Compose (`gorkhakart-postgres`, `gorkhakart-redis`).
- **Repository Cleanup & SHA-256 Sync:** Removed all temporary root `.patch` snapshot files (`today-before-revert.patch`, `today-staged-before-revert.patch`, `recent-changes-before-revert.patch`, `recent-staged-before-revert.patch`) and normalized local workspace tracking cleanly against `sha256` `origin/main`.

---

## 15. Next Update (v1.1 Roadmap): Upcoming Features & Integrations

The following items represent remaining production rollout, legal, or next-milestone deliverables:

| Category | Feature / Service | Current Status in Repository | Target Milestone (Next Update) |
| :--- | :--- | :--- | :--- |
| **Test & Lint Hygiene** | Failing Web Specs & ESLint Cleanup | 3 Web Vitest specs need alignment (`AdminSidebar.test.tsx`, `product-deletion.test.ts`, `CheckoutSecuritySuite.test.ts`) + ESLint debt cleanup | **v1.1** — Align test assertions with latest sidebar/origin checks & resolve lint errors |
| **Payment Gateways** | Production Redirects (eSewa EPAY v2, Khalti, Fonepay) | Internal eSewa initiate/verify HMAC & idempotency active for sandbox/test; COD operational | **v1.1 (Next Update)** — Configure live production merchant keys & Khalti/Fonepay live verification |
| **Government Compliance** | DoCSCP E-Commerce Portal Listing | Statutory audit complete in `docs/NEPAL_ECOMMERCE_COMPLIANCE_AUDIT.md`; manual business registration pending | **v1.1 (Next Update)** — Register business on `online.doc.gov.np` |
| **Tax Integration** | IRD CBMS Real-Time E-Billing Sync | Local VAT estimates and CSV exports functional; certified CBMS API submission pending | **v1.2** — Integrate IRD-certified electronic billing software |
| **Logistics & Persistence** | Shared Production PostgreSQL / Redis Cutover | Local `.gorkhakart_data/` JSON storage active in dev; Prisma schema & migrations ready for full cutover | **v1.1 (Next Update)** — Migrate all web runtime stores from JSON files to transactional PostgreSQL + Redis |
| **Mobile Scaffolding** | Native iOS & Android Apps (`apps/mobile`) | Expo `~57.0.7` / React Native `0.86.0` scaffolded in monorepo | **v1.2** — Full mobile client build & store release |
| **Data Privacy** | Automated Scheduled PII Scrubbing Cron | Erasure requests logged as `PENDING_REVIEW` with 6-year tax retention safeguard | **v1.1 (Next Update)** — Automated anonymization job honoring statutory retention exceptions |

---

## 16. Handover Checklist & Deployment Prerequisites

### Verification & Pre-Deployment Gates
- [x] Express API tests passing (`pnpm --filter @gorkhakart/api test` → 28/28 tests across 3 suites).
- [x] 4-tier E2E harness passing (`node tests/e2e/runner.mjs` → 236/236 tests across 26 suites).
- [x] Strict TypeScript check passes with `0` errors (`pnpm --filter web exec tsc --noEmit`, `pnpm --filter @gorkhakart/api exec tsc --noEmit`).
- [ ] Web Vitest suite fully green (`pnpm --filter web test` → currently 325/328 passed, 3 failures to resolve; `pnpm --filter web lint` → 251 errors / 185 warnings).
- [x] Deprecated seller routes return HTTP 404 at `proxy.ts`.
- [x] Admin gateway secured with salted scrypt hashing (`ADMIN_PASSWORD_HASH`).
- [x] Customer sessions use encrypted AES-256-GCM cookies with revocation lists.
- [x] Prototype pollution defense active across input handlers (`safe-sanitize.ts`).
- [x] Live order SSE stream and WhatsApp dispatch defaults configured (`ADMIN_WHATSAPP_NUMBER` via private env).
- [ ] Deployed hostname checks verified per [`docs/DEPLOYMENT-RELIABILITY-CHECKLIST.md`](docs/DEPLOYMENT-RELIABILITY-CHECKLIST.md) and [`docs/FINAL_PRE_DEPLOYMENT_CHECKLIST.md`](docs/FINAL_PRE_DEPLOYMENT_CHECKLIST.md).

### Deployment Environment Configuration
Before launching to production, configure these secrets in your hosting environment (and note that GitHub `Prashant44-cell/Gorkhacart` uses `object-format=sha256`—deploy via Vercel CLI or recreate the GitHub repository with SHA-1 if a downstream CI integration requires SHA-1):
1. `SESSION_SECRET`: 48+ character high-entropy secret string.
2. `ADMIN_EMAIL` & `ADMIN_PASSWORD_HASH`: Verified store owner email and scrypt hash.
3. `DATABASE_URL` & `REDIS_URL`: Managed PostgreSQL (`sslmode=require`) and TLS Redis (`rediss://`) connection strings.
4. `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, & `NEXT_PUBLIC_SITE_URL`.
5. `ADMIN_WHATSAPP_NUMBER` (`Confidential`) and optional Meta Cloud API / Twilio / Webhook secrets for unattended server-side WhatsApp delivery.
6. Payment & API secrets: `JWT_SECRET`, `ESEWA_MERCHANT_CODE`, `ESEWA_SECRET_KEY`, `KHALTI_SECRET_KEY`, `NEXT_PUBLIC_KHALTI_PUBLIC_KEY`, `FONEPAY_MERCHANT_CODE`, `GOOGLE_CLIENT_ID` (`apps/api`), and `TRUST_PROXY="false"` unless behind a verified reverse proxy.

---

## 17. Documentation References & External Links

### Committed Repository Documentation ([`docs/`](docs/))
- **Logistics & Security Master Blueprint:** [`docs/IMPLEMENTATION_PLAN_LOGISTICS_AND_SECURITY.md`](docs/IMPLEMENTATION_PLAN_LOGISTICS_AND_SECURITY.md)
- **Final Pre-Deployment Checklist (6 Gates):** [`docs/FINAL_PRE_DEPLOYMENT_CHECKLIST.md`](docs/FINAL_PRE_DEPLOYMENT_CHECKLIST.md)
- **Deployment Reliability Checklist:** [`docs/DEPLOYMENT-RELIABILITY-CHECKLIST.md`](docs/DEPLOYMENT-RELIABILITY-CHECKLIST.md)
- **Reliability & Security Audit:** [`docs/RELIABILITY-SECURITY-AUDIT.md`](docs/RELIABILITY-SECURITY-AUDIT.md)
- **Nepal E-Commerce Compliance Audit:** [`docs/NEPAL_ECOMMERCE_COMPLIANCE_AUDIT.md`](docs/NEPAL_ECOMMERCE_COMPLIANCE_AUDIT.md)
- **UI Design System Spec:** [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md)
- **Security Handover Notes:** [`docs/security-handover.md`](docs/security-handover.md)
- **Policy Review Draft (Counsel):** [`docs/POLICY_REVIEW_DRAFT.md`](docs/POLICY_REVIEW_DRAFT.md)

### Official Nepal Regulatory Portals
- [Nepal Law Commission](https://lawcommission.gov.np)
- [Department of Commerce, Supplies and Consumer Protection (DoCSCP)](https://doc.gov.np)
- [DoCSCP E-Commerce Registration Portal](https://online.doc.gov.np)
- [Inland Revenue Department (IRD)](https://ird.gov.np)
- [Nepal Rastra Bank (NRB)](https://nrb.org.np)
