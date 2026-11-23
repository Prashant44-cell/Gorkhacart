# Gorkhacart Database Package (`@gorkhakart/db`)

This package manages the PostgreSQL database schema, Prisma client generation, migrations, and seed data for Gorkhacart.

## Database Architecture & Requirements

- **Engine**: PostgreSQL 16
- **Default Port**: `5432`
- **Default Database**: `gorkhakart`
- **Schema Management**: Prisma ORM (`prisma/schema.prisma`)
- **Key Tables**:
  - `users`: Core identity table with bcrypt password hashes, roles (`CUSTOMER`, `SELLER`, `ADMIN`), and active status.
  - `customers`: Customer profiles linked to Nepal addresses and orders.
  - `products` & `categories`: Spec-first e-commerce catalog with hybrid typed columns and JSONB.
  - `inventory` & `inventory_locks`: Stock tracking with two-phase locking.
  - `orders` & `order_items`: Full order lifecycle tracking with immutable spec snapshots.

## Environment Configuration

Copy `.env.example` to `.env` (or configure your deployment environment variables):

```env
DATABASE_URL="postgresql://<DB_USER>:<DB_PASSWORD>@<DB_HOST>:5432/gorkhakart?schema=public"
```

*Placeholders*: Replace `<DB_USER>`, `<DB_PASSWORD>`, and `<DB_HOST>` with your actual PostgreSQL credentials. Never commit plaintext secrets to version control.

## Migration State & Non-Destructive Schema Synchronization

### 1. Fresh Database Setup (Initial Deployment)
When setting up a fresh PostgreSQL database instance:
The migration directory `prisma/migrations` contains incremental migrations (e.g. `20261103000000_google_identity`). To push the complete schema into a new or existing database non-destructively:

```bash
# Push full Prisma schema without dropping existing tables or records
pnpm --filter @gorkhakart/db push
# or from root:
pnpm db:push
```

### 2. Client Generation
After modifying `prisma/schema.prisma` or pulling updates:

```bash
pnpm --filter @gorkhakart/db generate
# or from root:
pnpm db:generate
```

### 3. Non-Destructive Migrations
For production migration workflows:
- **Never run** `prisma migrate reset` in staging or production as it drops the database.
- Use `pnpm --filter @gorkhakart/db push` for safe, declarative synchronization that preserves all existing rows and tables.
- If generating versioned migrations:
  ```bash
  pnpm --filter @gorkhakart/db migrate dev --name <migration_name>
  ```

### 4. Optional Database Seeding
To populate base categories, sample products, and default spec definitions:

```bash
pnpm --filter @gorkhakart/db seed
# or from root:
pnpm db:seed
```

## Troubleshooting & Diagnostics

- **Database Offline / Port 5432 Unreachable (`P1001` / `ECONNREFUSED`)**:
  - Check if PostgreSQL service is running:
    - Docker: `docker compose up -d postgres`
    - Windows Service: `Get-Service *postgres*`
    - Linux: `sudo systemctl status postgresql`
  - When PostgreSQL is offline, `apps/api` runs in standalone fallback mode and returns HTTP 503 for authentication requests.
- **Table Missing Error (`P2021`)**:
  - Run `pnpm db:push` to ensure all models defined in `schema.prisma` are created in the database.
