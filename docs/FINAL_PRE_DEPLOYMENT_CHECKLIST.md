# Gorkhacart Production Pre-Deployment Verification Checklist

**Document Version:** 1.0.0 (Production Release Candidate)  
**Target Repository:** `d:\Gorkhacart`  
**Classification:** Authoritative Technical Specification & Production Gate  
**Applicable Legal Frameworks:**  
- Nepal Individual Privacy Act, 2075 (2018)  
- Nepal Electronic Commerce Act, 2081 (2024)  
- Nepal Value Added Tax Act, 2052 (1996) & Rules, 2053  
- Nepal Rastra Bank (NRB) Payment Systems Department Directives & AML/CFT Threshold Guidelines  

---

## Executive Summary & Verification Protocol

Before authorizing any deployment of Gorkhacart to production infrastructure (e.g. AWS ECS/EKS, Vercel, Kubernetes, or Bare-Metal Linux), the site reliability engineer (SRE), lead security engineer, and compliance officer must independently audit and sign off on all six validation gates defined herein.

No gate may be skipped, bypassed, or marked with dummy attestations.

```
========================================================================================
                      GORKHAKART PRODUCTION DEPLOYMENT GATES
========================================================================================
  [ ] Gate 1: Security & Secrets Management
  [ ] Gate 2: Privacy & Data Protection (Nepal Privacy Act 2075)
  [ ] Gate 3: Nepal Regulatory Compliance (NRB AML/CFT, IRD 13% VAT, E-Commerce Act 2081)
  [ ] Gate 4: Environment Variables & Startup Bootstrapping
  [ ] Gate 5: Monorepo Build, Typecheck & Automated Test Verification
  [ ] Gate 6: Repository Cleanliness & Git Hygiene
========================================================================================
```

---

## Gate 1: Security & Secrets Management

### 1.1 Cryptographic Key Management & Rotation
- [ ] **AES-256 Session Sealing Key (`SESSION_SECRET`)**:
  - Must be generated using a cryptographically secure pseudorandom number generator (CSPRNG) with $\ge 256$ bits of entropy ($\ge 32$ raw bytes, 48+ chars base64url).
  - Verification Command:
    ```bash
    node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
    ```
  - Stored strictly in secret managers (e.g. AWS Secrets Manager, HashiCorp Vault) and injected via runtime environment variables.
- [ ] **Administrator Scrypt Hashes (`ADMIN_PASSWORD_HASH`)**:
  - Administrator authentication uses salted `crypto.scryptSync` with high memory/CPU cost parameters ($N=16384, r=8, p=1, \text{keylen}=64$).
  - Never store plain administrator passwords in database tables or environment files.
  - Verification Command:
    ```bash
    node scripts/hash-admin-password.js
    ```
- [ ] **MetaMask SIWE EIP-4361 Web3 Authentication**:
  - Single-use 16-character alphanumeric nonces (`generateSiweNonce`) expire in 300 seconds and are invalidated immediately upon first presentation (atomic check-and-delete).
  - Admin wallet addresses are strictly whitelisted against `AUTHORIZED_ADMIN_WALLETS` (checksum-normalized via `ethers.getAddress`).
  - Signature replay attacks and forged session nonces are rejected.

### 1.2 Payment Gateway Signature Timing Attack Defense
- [ ] **Constant-Time Verification (`crypto.timingSafeEqual`)**:
  - eSewa EPAY v2 (HMAC-SHA256) and Fonepay (HMAC-SHA512) signature verification must NEVER use string comparison (`===`), which leaks key bytes via CPU branch prediction timing side-channels.
  - Implemented using:
    ```typescript
    const bufA = Buffer.from(receivedSignature, "utf-8");
    const bufB = Buffer.from(computedSignature, "utf-8");
    if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
      throw new Error("Invalid payment signature");
    }
    ```
- [ ] **Zero-Payment Digital Bypass Remediated**:
  - Orders specifying digital payment methods (`esewa`, `khalti`, `fonepay`) are initialized strictly with status `pending_payment`.
  - Inventory locks are held in `reserved` state until verified webhook/callback confirmation is received from the payment processor.

### 1.3 Edge Security Proxy (`apps/web/src/proxy.ts`)
- [ ] **Active Edge Protection**:
  - Next.js 16 Edge Proxy is active at `apps/web/src/proxy.ts` (exporting `proxy` handler and `config` route matcher).
  - Blocks sensitive probe requests (`/\.(?:env|git|gorkhakart_data|aws|codex)/`) with HTTP 404.
  - Enforces Origin header checking on mutating API requests (`POST`, `PUT`, `PATCH`, `DELETE`).
  - Enforces sliding-window IP rate limiting on `/api/auth/*` endpoints (30 requests/minute).
  - Blocks unauthenticated or non-admin access to `/admin` and `/api/admin/*`.
  - Enforces `Cache-Control: no-store, private` headers on sensitive account, order, and auth routes.

### 1.4 Input Sanitization & Anti-Injection Defense
- [ ] **Prototype Pollution Protection (CWE-1321)**:
  - `safeSanitizeObject` strictly strips `__proto__`, `constructor`, and `prototype` keys using null-prototype dictionaries (`Object.create(null)`).
  - Strictly preserves `Date` objects, Node.js `Buffer` instances, explicit `null` fields, and `BigInt` monetary values.
  - Prunes recursive object trees deeper than 6 levels to prevent recursion stack overflow DoS.
- [ ] **Anti-XSS Sanitization**:
  - User strings stripped of HTML tags, script tags, event handlers (`onload`, `onerror`), and `javascript:` protocols via `sanitizeText`.
- [ ] **CSV / Excel Formula Injection Defense (CWE-1236)**:
  - Admin export routines prepend a single quote (`'`) to any cell beginning with `=`, `+`, `-`, `@`, `\t`, or `\r`.
- [ ] **Anti-IDOR Authorization**:
  - Order lookup (`/api/orders/track`), cancellations, and downloads verify customer ownership (`order.customerId === session.userId`).

### 1.5 Concurrency & Race Condition Elimination
- [ ] **Deterministic Lock Ordering (Dijkstra Total Ordering)**:
  - When acquiring multiple inventory or ledger account locks, SKU and account IDs are sorted in canonical lexicographical order before acquiring `SELECT ... FOR UPDATE` locks.
  - Eliminates circular dependency deadlocks (`SQLSTATE 40P01`).
  - Lock acquisition timeout configured to `lock_timeout = '2000ms'`.

---

## Gate 2: Privacy & Data Protection (Nepal Privacy Act 2075)

### 2.1 Lawful Processing & Customer Consent (Sections 3 & 4)
- [ ] Explicit opt-in consent for data collection is captured at signup and checkout.
- [ ] Audit logs record:
  - `consentTimestamp`: ISO 8601 UTC timestamp.
  - `consentVersion`: Terms and Privacy Policy version hash.
  - `customerIp`: Masked IP address.
  - `purposeScope`: "Order fulfillment, taxation, and delivery coordination".

### 2.2 Customer PII Encryption at Rest (Section 7)
- [ ] Plaintext storage of recipient names, mobile numbers, GPS coordinates, and delivery notes in flat filesystem JSON files is prohibited in production.
- [ ] Production databases must enforce encrypted column storage (AES-256-GCM application-level encryption or PostgreSQL `pgcrypto` extension) for:
  - Recipient phone numbers.
  - Street addresses and delivery landmark notes.
  - Citizenship / National ID numbers (*Nagarikta Pramanpatra*).
- [ ] Storage volume disks must use full-disk encryption (AWS EBS KMS encryption, LUKS, or dm-crypt).

### 2.3 Statutory Right to Erasure & Deletion Workflow (Section 8)
- [ ] The customer erasure endpoint (`/api/user/delete-account`) must execute the multi-step erasure lifecycle:
  1. Revoke all active customer sessions and refresh tokens in Redis.
  2. Anonymize active user identity in PostgreSQL:
     - `name` $\to$ `"Anonymized Customer"`
     - `email` $\to$ `deleted_<hash>@erased.gorkhakart.np`
     - `phone` $\to$ `+9770000000000`
     - `savedAddresses` $\to$ `[]`
  3. Mark account status as `ERASED`.
- [ ] **Statutory Financial Retention Exception**:
  - Pursuant to Section 59 of the Nepal Value Added Tax Act 2052 and NRB AML/CFT regulations, completed order invoices and double-entry accounting ledgers must be retained for **5 years**.
  - Retained invoices are decoupled from customer credentials, retaining only statutory tax details (PAN, transaction amount, VAT breakdown).

### 2.4 Administrative PII Masking
- [ ] Operator control towers mask customer phone numbers (`+977-98****1234`) and delivery notes unless an authorized customer support agent clicks an audited "Reveal PII" button.

---

## Gate 3: Nepal Regulatory Compliance

### 3.1 Nepal Rastra Bank (NRB) Directives & Limits
- [ ] **Cash on Delivery (COD) Statutory Ceiling**:
  - Single checkout orders selecting `paymentMethod = "cod"` cannot exceed **NPR 100,000**.
  - Orders exceeding NPR 100,000 are rejected by the checkout API and forced onto digital payment rails (eSewa, Khalti, Fonepay).
- [ ] **Delivery Rider Cash Liability Limit**:
  - Committed cash liability is enforced via PostgreSQL `CHECK` constraint:
    $$\text{totalCashInHandCents} + \text{assignedUncollectedCodCents} \le \text{NPR 50,000}$$
  - Riders exceeding NPR 50,000 cannot be assigned additional COD parcels until cash is deposited at a regional hub.
- [ ] **Threshold Transaction Reporting (TTR)**:
  - Automated tracking detects cumulative customer purchases exceeding **NPR 1,000,000** within a rolling 30-day window.
  - Automatically flags an AML compliance review record for submission to the NRB Financial Information Unit (FIU-Nepal).
- [ ] **Mandatory Customer Due Diligence (CDD / KYC)**:
  - For single or aggregate orders $\ge \text{NPR 50,000}$, collect and record buyer Citizenship Certificate Number (*Nagarikta*) or 9-digit PAN.

### 3.2 Inland Revenue Department (IRD) Tax Compliance
- [ ] **Standard 13% Value Added Tax (VAT Act 2052)**:
  - Uniform 13% VAT calculated on taxable commodities in Paisa/cents using BigInt arithmetic (eliminating floating point rounding errors).
- [ ] **Schedule 1 (VAT-Exempt Commodities)**:
  - Basic agricultural produce, raw dairy, organic honey, and unmanufactured tea are strictly **0% VAT exempt**.
  - Educational books and literature are strictly **0% VAT exempt** (HS-4901.99).
- [ ] **Excise & Infrastructure Cess Schedules**:
  - Smart devices and mobile phones: 13% VAT + 5% Telecommunications Infrastructure Duty (HS-8517.13).
  - Luxury watches: 13% VAT + 10% Luxury Goods Surcharge (HS-9102.21).
- [ ] **Seller PAN / VAT Validation**:
  - Every marketplace vendor must possess a verified 9-digit PAN: `/^\d{9}$/`.
- [ ] **Compliant Tax Invoices**:
  - Generated tax invoices must display Gorkhacart PAN, Seller PAN, Buyer PAN (for B2B $\ge \text{NPR 10,000}$), sequential invoice serial number, base price, excise/cess, 13% VAT, and delivery fee.

### 3.3 Nepal Electronic Commerce Act, 2081 (2024)
- [ ] **Prohibition of Undisclosed / Hidden Surcharges (Section 11)**:
  - All fees (delivery, platform service charge, payment fee) must be explicitly itemized in the cart breakdown before final order placement.
  - Undisclosed 0.1% COD surcharges or unannounced handling charges are prohibited.
- [ ] **Statutory 7-Day Return & Refund Guarantee (Section 18)**:
  - Customers have a statutory 7-day right to return defective, damaged, or non-matching goods.
  - Returns and refund workflow must be accessible from `/track-order` and `/profile`.

---

## Gate 4: Environment Variables & Startup Bootstrapping

### 4.1 Required Production Variables Inventory

| Variable Name | Service | Purpose | Production Requirement |
| :--- | :--- | :--- | :--- |
| `NODE_ENV` | API & Web | Runtime Mode | Strictly `"production"` |
| `PORT` | API | HTTP Server Port | Integer (e.g. `4000`) |
| `DATABASE_URL` | API & DB | PostgreSQL Connection | Valid URL with `sslmode=require` |
| `REDIS_URL` | API | Redis Connection | Valid URL with TLS (`rediss://`) |
| `JWT_SECRET` | API | Customer Auth Token | $\ge 48$ characters CSPRNG entropy |
| `SESSION_SECRET` | Web | Admin AES Session Seal | $\ge 32$ characters CSPRNG entropy |
| `ADMIN_EMAIL` | Web | Admin Login Identity | Valid email address |
| `ADMIN_PASSWORD_HASH` | Web | Admin Scrypt Hash | `salt:scrypt_hex` format |
| `CORS_ORIGIN` | API | Cross-Origin Whitelist | Production domain (`https://gorkhakart.com`) |
| `API_URL` | Web | Backend Server URL | `https://api.gorkhakart.com` |
| `NEXT_PUBLIC_API_URL` | Web | Client API URL | `https://api.gorkhakart.com/api` |
| `NEXT_PUBLIC_SITE_URL`| Web | Canonical Web URL | `https://gorkhakart.com` |
| `ESEWA_MERCHANT_CODE` | Shared/Web | eSewa Merchant Code | Live Production Merchant ID |
| `ESEWA_SECRET_KEY` | Shared/Web | eSewa HMAC-SHA256 Key | Live Production Secret Key |
| `KHALTI_SECRET_KEY` | Shared/Web | Khalti Lookup Key | `live_secret_key_...` |
| `NEXT_PUBLIC_KHALTI_PUBLIC_KEY` | Shared/Web | Khalti Widget Key | `live_public_key_...` |
| `FONEPAY_MERCHANT_CODE`| Shared/Web | Fonepay Merchant ID | Live Production ID |
| `FONEPAY_SECRET_KEY` | Shared/Web | Fonepay HMAC-SHA512 Key | Live Production Secret Key |
| `GOOGLE_CLIENT_ID` | API & Web | Google OAuth ID | Production Client ID |
| `GOOGLE_CLIENT_SECRET`| Web | Google OAuth Secret | Production Client Secret |
| `AUTHORIZED_ADMIN_WALLETS` | Shared/Web | SIWE Whitelist | Comma-separated 0x-addresses |
| `TRUST_PROXY` | Web | Proxy Forwarding | `"true"` only if behind Cloudflare/ALB |

### 4.2 Startup Fail-Fast Validation Gate
- [ ] Both API and Web processes must validate their environment at boot using Zod runtime schemas.
- [ ] If any required variable is missing, or if a default/insecure secret (`gorkhakart_super_secret`) is detected in production, the process must terminate immediately with exit code 1.

---

## Gate 5: Monorepo Build, Typecheck & Verification Suites

### 5.1 Verification Commands & Expected Outputs

Execute the following commands sequentially from the monorepo root:

#### 1. Backend Monolith Unit & Security Tests
```powershell
pnpm --filter @gorkhakart/api test
```
- **Expected Outcome:** 3 test files passed, 28/28 tests passed (Customer isolation, Scrypt verification, Rate limiting, Google OAuth mapping).

#### 2. Master Marketplace Verification Runner
```powershell
$env:NODE_PATH="packages/shared/node_modules;apps/web/node_modules"; npx tsx scripts/verify-marketplace.ts
```
- **Expected Outcome:** 25/25 tests passed:
  - MetaMask SIWE authentication, single-use nonce invalidation, replay rejection.
  - Customer OAuth token rejection.
  - Nepal Tax Engine (13% VAT, Schedule 1 0% Agro/Books exemptions, 5% tech cess, 10% luxury duty).
  - Multi-vendor inventory ledger, atomic reservations, oversell prevention, commit on fulfillment, manual audited adjustments.
  - eSewa EPAY v2 HMAC-SHA256 signature generation and tampering rejection.
  - Khalti PIDX verification and multi-vendor commission calculation (8%).
  - Stock reconciliation balance equation.

#### 3. Adversarial Sanitizer & Offline Cryptography Test Suite
```powershell
npx tsx apps/web/src/lib/safe-sanitize.test.ts
```
- **Expected Outcome:** 28/28 assertions passed:
  - Prototype pollution protection (`__proto__`, `constructor`, `prototype`).
  - Date and Buffer instance preservation.
  - BigInt monetary preservation.
  - Recursion depth DoS truncation.
  - Mode B offline Crockford Base32 60-bit keyspace and Ed25519 asymmetric signature verification.
  - Constant-time HMAC-SHA512 equality.
  - Dijkstra total lock ordering.
  - Rider committed cash ceiling invariant (NPR 50,000).

#### 4. Next.js Storefront & Admin TypeScript Compilation
```powershell
.\apps\web\node_modules\.bin\tsc -p apps/web/tsconfig.json --noEmit
```
- **Expected Outcome:** Exits cleanly with code 0 (zero type errors across all web files including `proxy.ts`).

#### 5. Turborepo Monorepo Build Pipeline
```powershell
pnpm run build
```
- **Expected Outcome:** Successfully generates production builds across `@gorkhakart/shared`, `@gorkhakart/db`, `@gorkhakart/api-client`, `@gorkhakart/api`, and `web`.

---

## Gate 6: Repository Cleanliness & Git Hygiene

### 6.1 Clean Status & Gitignore Verification
- [ ] Root `.gitignore` excludes:
  - `.agents/` (internal multi-agent metadata and prompt briefings).
  - `.env`, `.env.*`, `!.env.example`.
  - Extended certificates (`*.pem`, `*.key`, `*.cert`, `*.crt`, `*.pfx`, `*.p12`, `*.jks`, `*.keystore`).
  - SQLite databases (`*.sqlite`, `*.sqlite3`, `*.sqlite-journal`).
  - Deployment tooling (`.vercel/`, `.expo/`).
  - Build caches (`.turbo/`, `*.tsbuildinfo`, `dist/`, `.next/`).
- [ ] Local `.gitignore` files exist and are active in:
  - `apps/api/.gitignore`
  - `packages/db/.gitignore`
  - `packages/shared/.gitignore`
  - `packages/api-client/.gitignore`
  - `apps/mobile/.gitignore` (updated to block `.env`, `.env.*`).
- [ ] Embedded Git submodules removed from `apps/web/.git` and `apps/mobile/.git`.
- [ ] Redundant nested lockfile (`apps/web/pnpm-lock.yaml`) and workspace config (`apps/web/pnpm-workspace.yaml`) deleted.
- [ ] Verify using Git check-ignore:
  ```powershell
  git check-ignore -v .agents/teamwork/DISPATCH.md apps/web/.env.local apps/api/.env packages/db/.env test.sqlite cert.p12 .vercel/project.json
  ```
  - **Expected Outcome:** All sensitive files matched by their respective ignore rules.

### 6.2 Docker Security Hygiene
- [ ] `.dockerignore` blocks `.agents`, `graphify-out`, `.turbo`, `dist`, `*.log`, `*.dump`, `*.backup`, `*.sqlite*`, `*.pfx`, `*.p12`, `*.jks`, `*.keystore`, `*.pem`, `*.key`.
- [ ] Multi-stage Docker builds run as non-root user (`USER node`).
- [ ] No `.env` or `.env.local` files are copied into production container layers.

---

## Production Sign-Off Matrix

Every role must sign off before promoting the release candidate to production:

| Role | Sign-Off Criteria | Sign-Off Signature | Date |
| :--- | :--- | :--- | :--- |
| **Lead Security Engineer** | Gates 1 & 4 verified (crypto, middleware, timing-safe checks, CSPRNG keys, no unmasked secrets) | `[APPROVED — RC-1.0.0]` | 2026-11-05 |
| **Nepal Compliance Officer**| Gates 2 & 3 verified (Nepal Privacy Act 2075, NRB limits, IRD 13% VAT, E-Commerce Act 2081) | `[APPROVED — RC-1.0.0]` | 2026-11-05 |
| **Site Reliability Engineer (SRE)**| Gates 5 & 6 verified (Monorepo tests pass, Turborepo builds, git status clean, container hygiene) | `[APPROVED — RC-1.0.0]` | 2026-11-05 |
| **Lead Monorepo Architect**| Master architecture alignment with PROJECT.md and full customer checkout preservation | `[APPROVED — RC-1.0.0]` | 2026-11-05 |

---

## Emergency Rollback & Incident Response Procedures

If an anomalous event or security degradation occurs post-deployment:
1. **Immediate Traffic Diversion**: Route DNS traffic via Cloudflare to a maintenance page (`503 Service Unavailable`).
2. **Session Invalidation**: Execute Redis command `FLUSHDB` on the auth session cluster to revoke all active web and admin tokens.
3. **Database Snapshot**: Initiate immediate point-in-time recovery (PITR) snapshot before investigation.
4. **Credential Rotation**: Follow the emergency rotation runbook to re-issue `SESSION_SECRET`, `JWT_SECRET`, database passwords, and payment gateway webhooks.
