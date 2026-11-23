# 🛒 Gorkhacart Web Application (`apps/web`)

> **Frontend Architecture & Handoff Guide for Senior Developers**  
> **Framework:** Next.js 16 (App Router) • React 19 • Tailwind CSS v4 • Zustand  

---

## 🧭 Architecture Highlights

The **`apps/web`** package contains the complete storefront, customer portal, multi-seller item publisher, and executive administration console.

### Key Invariants for Incoming Developers
1. **Dynamic Categories**: Never hardcode categories! Categories are dynamically derived from listed products via [`getActiveCategories()`](file:///d:/Gorkhacart/apps/web/src/lib/catalog-store.ts) and served at `/api/catalog/categories`.
2. **Silent 0.1% COD Pricing**: When Cash on Delivery is selected, 0.1% is folded into product prices and subtotal silently. Never display this as an addon fee.
3. **Admin Isolation**: Public `/login` strictly serves customers and sellers. The Admin portal lives at `/admin-login` and `/admin`.
4. **Zero Technical Language**: UI text must remain strictly consumer-friendly. Avoid words like *API, schema, endpoint, payload, IRD, HS Code, VAT Act 2052*.
5. **Nepal Legal Compliance**: 
   - Dedicated legal routes: `/privacy`, `/terms`, `/refunds`, `/cookies`, `/accessibility`.
   - Consent checkboxes on Signup, Checkout, AuthPortal, and Seller registration.
   - Interactive [`CookieConsentBanner.tsx`](file:///d:/Gorkhacart/apps/web/src/components/CookieConsentBanner.tsx) with localStorage persistence.
   - Account deletion & Right to Erasure at `/api/user/delete-account` and in `/profile`.

---

## 📁 Source Tree (`apps/web/src/`)

```
src/
├── app/
│   ├── layout.tsx                # Root layout (Navigation, Footer, CartDrawer, CookieConsentBanner)
│   ├── page.tsx                  # Storefront Homepage
│   ├── globals.css               # Design tokens, @theme, 60-30-10 palette, card glow
│   │
│   ├── catalog/                  # Browsable catalog with filters and live search
│   │   ├── page.tsx              # Grid view with dynamic category filters
│   │   └── [id]/page.tsx         # Product detail page, specs, seller info
│   │
│   ├── checkout/page.tsx         # Checkout form, delivery range, silent COD engine
│   ├── profile/page.tsx          # User profile, orders, account deletion modal
│   │
│   ├── seller/
│   │   ├── page.tsx              # Seller registration & onboarding
│   │   └── add-item/page.tsx     # Product listing workspace with live card preview
│   │
│   ├── admin-login/page.tsx      # Isolated dark-themed executive console login
│   ├── admin/page.tsx            # Executive control center (GMV, orders, inventory)
│   │
│   ├── login/page.tsx            # Customer / seller authentication
│   ├── signup/page.tsx           # Customer signup with terms consent
│   │
│   ├── privacy/page.tsx          # Privacy Policy (The Privacy Act, 2075)
│   ├── terms/page.tsx            # Terms & Conditions (Electronic Transactions Act 2063)
│   ├── refunds/page.tsx          # 7-Day Return Policy (Consumer Protection Act 2075)
│   ├── cookies/page.tsx          # Storage & Cookies policy (No 3rd-party trackers)
│   ├── accessibility/page.tsx    # WCAG 2.1 AA Accessibility Statement
│   ├── track-order/page.tsx      # Live shipment tracking
│   │
│   └── api/                      # Next.js Route Handlers
│       ├── auth/login/route.ts   # Consumer/seller login (admin blocked)
│       ├── auth/signup/route.ts  # Account creation
│       ├── auth/admin/login/route.ts # Isolated admin verification
│       ├── catalog/products/route.ts # Product CRUD & filtering
│       ├── catalog/categories/route.ts # Dynamic active categories
│       ├── checkout/orders/route.ts # Order creation & silent COD calculation
│       ├── sellers/route.ts      # Seller shop registration
│       └── user/delete-account/route.ts # Nepal Privacy Act 2075 deletion handler
│
├── components/
│   ├── navigation/               # MainHeader, CategoryNavBar, MobileNavigationDrawer
│   ├── footer/Footer.tsx         # Compliant footer with real business address & PAN
│   ├── ProductCard.tsx           # Exclusive glow hover card
│   ├── CartDrawer.tsx            # Slide-over cart drawer with pricing breakdown
│   ├── AuthPortal.tsx            # Modal login / registration with consent checkbox
│   └── CookieConsentBanner.tsx   # Floating privacy consent banner
│
├── lib/
│   └── catalog-store.ts          # File/database abstraction layer for catalog data
│
└── store/
    ├── authStore.ts              # Zustand: User state, JWT, active seller shop
    ├── useCartStore.ts           # Zustand: Cart items, delivery rules, subtotal
    └── language-store.ts         # Zustand: English / Nepali localization
```

---

## 🎨 Design System: The 60–30–10 Rule

- **60% Crisp White (`#FFFFFF`)**: Primary page background, card surfaces, form inputs.
- **30% Soft Blue (`#EAF5FF`, `#F5FAFF`, `#D6EBFF`)**: Header surfaces, category navigation bar, borders.
- **10% High-Contrast Orange (`#F85606`)**: Purchase action buttons (`.btn-primary-orange`), cart badge, discount tags.
- **Special Motion Tokens**:
  - `.product-card-exclusive`: Restrained to product cards only. Produces soft light-blue diffused glow and 1.035x image zoom on hover.
  - Global `:focus-visible`: High-contrast `2px solid #0f136d` ring for keyboard navigation.

---

## ⚙️ Development Commands

```bash
# Start Next.js dev server on port 3000
pnpm --filter web dev

# Run TypeScript typechecks
pnpm --filter web exec tsc --noEmit

# Production build
pnpm --filter web build
```

---

## 🔐 Credentials & Secrets

Store in `apps/web/.env.local`:
```env
NEXT_PUBLIC_APP_URL=http://localhost:3000
API_URL=http://localhost:4000
ADMIN_EMAIL=prashantvyahut.work@gmail.com
ADMIN_PASSWORD_HASH=123456789
SESSION_SECRET=e7b4c91a82f34e5d6c7b8a9f0e1d2c3b4a5f6e7d8c9b0a1f2e3d4c5b6a7f8e9d
```
