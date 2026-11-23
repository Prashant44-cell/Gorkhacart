# Gorkhacart — Backend API Service (`apps/api`)

The **Gorkhacart API** is an Express-based REST API service providing business logic, authentication, tax engines, multi-vendor management, and order orchestration for the marketplace.

---

## 🛠️ Architecture & Core Modules

- **Authentication Module (`src/modules/auth`)**:
  - Customer JWT session handling, password hashing via `bcryptjs`.
  - Google and Facebook social token validation.
  - Web3 MetaMask Sign-In with Ethereum (SIWE / EIP-4361) cryptographic signature verification.
  - Administrator challenge-response OTP distribution via `nodemailer`.
- **Tax Engine (`src/modules/tax`)**:
  - **Nepal VAT Act 2052** calculation engine.
  - Automatic categorization of standard goods (13% VAT), agricultural commodities (Schedule 1: 0% VAT Exempt), and telecommunication hardware (5% Tech Cess).
- **Catalog & Inventory Engine (`src/modules/catalog`)**:
  - Multi-vendor product creation and automated category keyword classification.
  - Stock movement and adjustment ledgers for audit transparency.
- **Order & Payment Pipeline (`src/modules/orders`)**:
  - Multi-vendor order splits and payment gateways (Cash on Delivery, eSewa, Khalti).
  - Order status state machine (`PENDING` → `CONFIRMED` → `PROCESSING` → `SHIPPED` → `DELIVERED`).
- **Admin & Analytics Module (`src/modules/admin`)**:
  - Real-time Gross Merchandise Value (GMV), daily order volume, seller approval workflows, and PostgreSQL database health checks.

---

## 🚀 Running the API

```bash
# Start API in development mode on port 4000
pnpm --filter @gorkhakart/api dev

# Compile TypeScript
pnpm --filter @gorkhakart/api build

# Run unit tests
pnpm --filter @gorkhakart/api test
```

---

## 📡 Key Endpoints

- `GET /api/health` — Service health check
- `POST /api/auth/login` — Customer/Seller email login
- `POST /api/auth/google` — Customer Google login
- `POST /api/auth/facebook` — Customer Facebook login
- `POST /api/auth/admin/challenge` — MetaMask Web3 challenge generation
- `POST /api/auth/admin/verify` — MetaMask signature verification
- `GET /api/catalog/products` — Catalog product listing with filters
- `POST /api/catalog/classify` — Automatic category classification
- `POST /api/catalog/tax-calculate` — Nepal VAT Act 2052 tax computation
- `POST /api/checkout/orders` — Order placement
- `GET /api/admin/stats` — Executive admin KPI metrics
