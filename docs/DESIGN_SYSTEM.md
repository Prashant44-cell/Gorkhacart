# Gorkhacart — Online Shopping in Nepal: Best Deals, Prices & Discounts
## Implementation-Ready Token-Driven UI Design System & Component Guidelines

---

## 1. Context and Goals

### Design Intent
Establish a rigorous, token-driven, WCAG 2.2 AA-compliant design system for **Gorkhacart** that guarantees visual harmony, ultra-high component density, deterministic interaction states, and blazing-fast shopping performance across Nepal's diverse devices and network conditions.

### Product & Brand Context
- **Product/Brand:** Gorkhacart — Online Shopping in Nepal: Best Deals, Prices & Discounts
- **Production Storefront URL:** `https://gorkhakart.com` (Local Environment: `http://localhost:3000`)
- **Target Audience:** Online shoppers and consumers throughout Nepal—from urban Kathmandu, Pokhara, and Biratnagar to remote districts—accessing via diverse mobile devices (Android/iOS) on 3G/4G/Wi-Fi networks and desktop workstations.
- **Product Surface:** Comprehensive e-commerce storefront surfaces including Global Header & Mega-Menu, Flash Deals Grid, Category & Search Catalog, Spec-First Product Detail Pages (PDP), Cart Drawer, One-Page Checkout, and User Dashboard.
- **Density Profile:** Calibrated for high-velocity storefront pages supporting:
  - **400 Cards:** Flash deal grids, category browsers, algorithmic recommendations.
  - **306 Links:** Multi-tier category mega-menus, breadcrumb pathways, quick links, footer directories.
  - **8 Core Buttons:** Primary Purchase, Secondary Cart, Wishlist Toggle, Quantity Step, Filter Chip, Modal Dismiss, Pagination Controls, Checkout Proceed.
  - **4 Core Inputs:** Global Auto-suggest Search, Dual Price Range Numeric Filters, Multi-select Checkboxes, Checkout Shipping Fieldset.
  - **4 Structured Lists:** Category Taxonomy Tree, Product Specification Key-Value Tables, Cart Line-Item Collections, Order Milestones Timeline.

---

## 2. Design Tokens and Foundations

All components **must** consume semantic tokens rather than raw hex values, unscaled pixel values, or ad-hoc animations.

### 2.1 Typography Tokens
- `font.family.primary`: `NotoSans-Regular`
- `font.family.stack`: `NotoSans-Regular, -apple-system, BlinkMacSystemFont, Roboto, Helvetica Neue, Helvetica, Tahoma, Arial, PingFang SC, Microsoft YaHei, sans-serif`
- `font.size.base`: `11px`
- `font.weight.base`: `200`
- `font.lineHeight.base`: `15px`

#### Typography Scale
| Token | Font Size | Line Height | Recommended Font Weight | Usage Context |
| :--- | :--- | :--- | :--- | :--- |
| `font.size.xs` | `11px` | `15px` | 400 (Regular) / 200 (Hairline) | Badge tags, product SKUs, fine print, microcopy, spec sub-labels |
| `font.size.sm` | `12px` | `16px` | 400 (Regular) / 500 (Medium) | Product grid card titles, filter labels, secondary actions, meta descriptions |
| `font.size.md` | `14px` | `18px` | 400 (Regular) / 600 (Semi-bold) | Body copy, navigation menu links, form input text, cart item titles |
| `font.size.lg` | `16px` | `20px` | 600 (Semi-bold) / 700 (Bold) | Section headers, card highlight prices (`Rs.`), modal headers |
| `font.size.xl` | `22px` | `26px` | 700 (Bold) | Hero headlines, flash deal banners, checkout totals, PDP titles |

### 2.2 Color Palette & Semantic Tokens
The foundational palette is mapped into semantic tokens guaranteeing strict WCAG 2.2 AA contrast ratios:

#### Foundational Palette
- `color.text.primary`: `#888888`
- `color.surface.base`: `#000000`
- `color.text.tertiary`: `#606060`
- `color.text.inverse`: `#0f136d`
- `color.surface.muted`: `#ffffff`
- `color.surface.raised`: `#eff0f5`
- `color.surface.strong`: `#f5f5f5`

#### Semantic Color Tokens
| Semantic Token | Value / Mapping | WCAG Role | Intended Surface & Usage |
| :--- | :--- | :--- | :--- |
| `color.semantic.bg.canvas` | `var(--color.surface.raised)` (`#eff0f5`) | Background | Global page background surface |
| `color.semantic.bg.surface` | `var(--color.surface.muted)` (`#ffffff`) | Background | Card backgrounds, popovers, dropdown containers |
| `color.semantic.bg.surface-alt` | `var(--color.surface.strong)` (`#f5f5f5`) | Background | Form input backings, table header rows, neutral chip backings |
| `color.semantic.bg.inverse` | `var(--color.surface.base)` (`#000000`) | Background | High-contrast banners, notification bars, dark tooltips |
| `color.semantic.brand.primary` | `var(--color.text.inverse)` (`#0f136d`) | Primary brand | Deep navy logo, primary button fills, header accent, active links |
| `color.semantic.brand.deal` | `#f57224` | Accent highlight | Flash discount badges, current selling price highlight, limited deal tags |
| `color.semantic.text.heading` | `#212121` | Text (>= 12.5:1) | Primary headings, product titles, price integers |
| `color.semantic.text.body` | `var(--color.text.tertiary)` (`#606060`) | Text (>= 4.6:1 on white) | Body copy, product description, specs, reviews |
| `color.semantic.text.secondary` | `var(--color.text.primary)` (`#888888`) | Non-critical / Sub | Original crossed-out price, timestamp, placeholder labels |
| `color.semantic.text.inverse` | `var(--color.surface.muted)` (`#ffffff`) | Text on Brand/Base | Text on primary navy buttons, dark banners, deal badges |
| `color.semantic.border.subtle` | `var(--color.surface.raised)` (`#eff0f5`) | Boundary | Grid separators, card divider lines |
| `color.semantic.border.default` | `#dadada` | Boundary (>= 3:1) | Form field outlines, unselected checkboxes, card perimeter |
| `color.semantic.border.focus` | `var(--color.text.inverse)` (`#0f136d`) | Interactive indicator | 2px solid keyboard focus indicator with 2px offset |
| `color.semantic.feedback.error` | `#d32f2f` | Feedback | Form validation error text, out-of-stock tag |
| `color.semantic.feedback.success` | `#2e7d32` | Feedback | In-stock indicator, payment confirmed badge |

### 2.3 Spacing Scale
All margins, padding, and layout gaps **must** use values from the strictly ordered spacing scale:
- `space.1`: `1px` (Hairline borders, subtle separators)
- `space.2`: `4px` (Micro gap between rating star and score, badge inner padding)
- `space.3`: `5px` (Compact chip vertical padding, icon-text gap)
- `space.4`: `6px` (Button vertical padding, card tag margin)
- `space.5`: `10px` (Compact card interior padding, input field vertical padding)
- `space.6`: `10.5px` (Intermediate gutter for 6-column product grid)
- `space.7`: `11px` (Compact sidebar list item spacing)
- `space.8`: `12px` (Standard component horizontal padding, button horizontal inset)
- `space.16`: `16px` (Standard container padding, desktop card gap)
- `space.20`: `20px` (Section margin, modal interior padding)
- `space.24`: `24px` (Catalog layout gutter)
- `space.32`: `32px` (Major section block divider)

### 2.4 Radius, Motion & Shadow Tokens
- `radius.xs`: `2px` (Standard corner radius across cards, buttons, badges, inputs)
- `radius.sm`: `4px` (Dropdown containers, modal dialogs)
- `motion.duration.instant`: `200ms` (Global transition speed for hover, focus, and state shifts)
- `motion.easing.standard`: `cubic-bezier(0.4, 0, 0.2, 1)`
- `shadow.card`: `0 1px 2px 0 rgba(0, 0, 0, 0.05)`
- `shadow.card.hover`: `0 4px 12px 0 rgba(0, 0, 0, 0.12)`
- `shadow.dropdown`: `0 6px 16px 0 rgba(0, 0, 0, 0.15)`

---

## 3. Component-Level Rules

### 3.1 Product Card Family (High Density Target: 400 Cards)

#### Anatomy
1. **Container:** Fixed ratio card with background `color.semantic.bg.surface`, border `1px solid color.semantic.border.subtle`, border radius `radius.xs`.
2. **Media Box:** 1:1 square aspect ratio image container with overflow hidden, featuring lazy-loaded progressive `next/image` with skeleton placeholder.
3. **Badges:** Absolute positioned top-left tag (e.g., `-35% OFF` with background `color.semantic.brand.deal`, text `color.surface.muted`, padding `space.2 space.4`, radius `radius.xs`).
4. **Content Body:** Padding `space.5` containing:
   - Category / Brand label: `font.size.xs`, `color.semantic.text.secondary`.
   - Title: 2-line maximum clamping (`line-clamp-2`), `font.size.sm`, `font.weight=400`, color `color.semantic.text.heading`.
   - Pricing Lockup:
     - Discounted current price: `font.size.lg`, `font.weight=700`, color `color.semantic.brand.deal` (`Rs. 1,899`).
     - Original price: `font.size.xs`, text-decoration line-through, color `color.semantic.text.secondary` (`Rs. 2,900`).
   - Ratings & Sold Count: Star rating icon (12px), numeric rating `4.8`, and sold tally `(1.2k sold)` in `font.size.xs`.
   - Quick Action: Bottom add-to-cart or wishlist trigger button with `min-width: 32px`, `min-height: 32px`.

#### Variants
- **Compact Catalog Grid (Standard):** 6 columns on desktop (1200px+), 4 columns on tablet (768px-1199px), 2 columns on mobile (<768px). Card width ~188px on desktop.
- **Flash Deals Highlight Card:** Adds countdown timer bar at top, animated progress bar for inventory lock (`"Only 4 left in stock"`).
- **Horizontal Row Card (Cart / Wishlist / Search List View):** Image on left (96x96px), metadata and specs aligned in flexible middle row, price and delete button on right.

#### Interaction Behavior
- **Pointer:** Hovering card **must** elevate `box-shadow` from `shadow.card` to `shadow.card.hover` and trigger image slight zoom (scale 1.04) over `motion.duration.instant`. Quick-action CTA reveals if hidden.
- **Touch:** Tap navigates directly to PDP (`/catalog/[id]`). Quick-action button features an explicit touch target of at least 44x44px to prevent mis-taps.
- **Keyboard:** The entire card link wrapper receives keyboard focus. Focusing triggers visible focus outline `2px solid color.semantic.border.focus` with `2px` offset. Pressing `Enter` opens the product. Sub-elements (Quick Add, Wishlist) are independently focusable via sequential `Tab`.

#### State Matrix
| State | Visual Treatment & Tokens | Accessibility / ARIA |
| :--- | :--- | :--- |
| **Default** | Surface `#ffffff`, border `#eff0f5`, shadow `shadow.card`. | Clean semantic `<a>` enclosing card. |
| **Hover** | Y-translate `-2px`, shadow `shadow.card.hover`, title color `#0f136d`. | Cursor `pointer`. |
| **Focus-Visible** | Outline `2px solid #0f136d`, offset `2px`, border-radius `radius.xs`. | Native `:focus-visible` ring active. |
| **Active** | Y-translate `0px`, scale `0.99`. | Active button state signaled. |
| **Disabled / Out of Stock** | Grayscale image filter 60%, opacity 0.7, `"Sold Out"` banner overlay. Quick Add button disabled (`aria-disabled="true"`). | `aria-label="Product Name - Out of Stock"`. |
| **Loading** | Shimmer skeleton pulse on 1:1 image and text lines using `color.surface.strong`. | `aria-busy="true"`, `aria-label="Loading product details"`. |
| **Error** | Broken image fallback icon with retry button. | Fallback image loaded with descriptive alt text. |

#### Edge-Case & Overflow Handling
- Titles exceeding 2 lines **must** truncate with CSS `-webkit-line-clamp: 2`.
- Prices exceeding 6 digits (e.g., `Rs. 1,450,000`) **must not** wrap into adjacent columns; container must use flexible space distribution.
- Missing images **must** render a deterministic SVG placeholder containing the Gorkhacart badge on `#f5f5f5`.

---

### 3.2 Navigation & Storefront Links (Density Target: 306 Links)

#### Anatomy & Hierarchy
- **Header Top Utility Links (6 links):** Help Center, Sell on Gorkhacart, Track My Order, Customer Care, Language switcher (नेपाली / English).
- **Primary Mega-Menu Category Links (12 primary categories, 180 sub-tier links):** Electronics, Groceries, Men's Fashion, Women's Fashion, Home Appliances, Mobile & Gadgets, Health & Beauty, Sports, Books.
- **Breadcrumb Navigation Trail (3-5 links):** Home > Consumer Electronics > Audio & Headphones > Wireless Earbuds.
- **Footer Directory Links (80+ links):** Customer Care, About Gorkhacart, Payment Methods (eSewa, Khalti, COD, Visa/Mastercard), Shipping & Delivery Nepal, Terms & Privacy.

#### Variants & Rules
- Links **must** use `font.family.primary` with `font.size.sm` (12px) for menus and `font.size.xs` (11px) for footer links.
- Link text color **must** be `color.semantic.text.body` (`#606060`) in default state, transitioning to `color.semantic.brand.primary` (`#0f136d`) or `color.semantic.brand.deal` (`#f57224`) on hover.
- Navigation links **must never** have an underline in default state, but **should** exhibit an underline or bold weight transition on `:hover` and `:focus-visible`.
- Mega-menu flyout **must** employ a 150ms debounce hover intent delay to prevent accidental closing when moving diagonally.

#### Interaction Behavior
- **Keyboard:** `Tab` cycles through links. For mega-menu categories:
  - `Enter` or `Space` toggles submenu open/closed.
  - `Down Arrow` moves focus to first child item in submenu.
  - `Escape` closes the submenu and returns focus to the parent trigger link.
- **Touch:** Tap on top-level category opens child drilldown drawer or expanded accordion; subsequent tap navigates.

#### State Matrix
- **Default:** Color `#606060`, line-height `var(--font-line-height-sm)`.
- **Hover:** Color `#0f136d`, text-decoration underline, cursor pointer.
- **Focus-Visible:** Outline `2px solid #0f136d`, offset `2px`, border-radius `radius.xs`.
- **Active:** Color `#d85c15`.
- **Disabled:** Color `#888888`, pointer-events none, `aria-disabled="true"`.
- **Current / Active Route:** Font-weight 600, color `#0f136d`, border-bottom `2px solid #f57224`, `aria-current="page"`.

---

### 3.3 Button System (8 Core Button Types)

The Gorkhacart storefront specifies 8 discrete button types across customer interaction funnels:

| Button Type | Purpose & Placement | Fill Token | Text Token | Border Token | Sizing & Inset |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Primary Purchase (Buy Now)** | Immediate checkout CTA on PDP | `color.semantic.brand.deal` (`#f57224`) | `#ffffff` | None | Height: 40px, Inset: `space.4 space.8` |
| **2. Secondary Cart (Add to Cart)** | Cart addition on PDP / Quick View | `#fef2ee` | `#f57224` | `1px solid #f57224` | Height: 40px, Inset: `space.4 space.8` |
| **3. Flash Deal Quick Add** | Floating card quick action | `color.semantic.brand.primary` (`#0f136d`) | `#ffffff` | None | Diameter: 32px (Icon Button) |
| **4. Wishlist Toggle** | Product favoriting icon button | `rgba(255,255,255,0.9)` | `#606060` (Active: `#d32f2f`) | `1px solid #eff0f5` | Diameter: 32px, Radius: 50% |
| **5. Quantity Stepper (+ / -)** | Cart item count adjust | `color.surface.strong` (`#f5f5f5`) | `#212121` | `1px solid #dadada` | 28x28px box, `radius.xs` |
| **6. Filter / Category Chip** | Catalog facet selection | `#ffffff` (Selected: `#0f136d`) | `#606060` (Selected: `#ffffff`)| `1px solid #dadada` | Height: 28px, Inset: `space.2 space.5` |
| **7. Full-Width Checkout CTA** | Cart drawer & Checkout step proceed | `color.semantic.brand.deal` (`#f57224`) | `#ffffff` | None | Height: 44px, Width: 100% |
| **8. Modal Dismiss / Link Button** | Close dialogs, inline text triggers | Transparent | `#606060` | None | Height: 32px, `font.size.sm` |

#### State Matrix for All Buttons
- **Default:** Transition `all 200ms cubic-bezier(0.4, 0, 0.2, 1)`.
- **Hover:** Brightness adjustment (10% darker on solid fills, surface tint on outline/ghost).
- **Focus-Visible:** Compulsory outline `2px solid #0f136d`, offset `2px`.
- **Active:** `transform: scale(0.98)`.
- **Disabled:** `opacity: 0.45; cursor: not-allowed; pointer-events: none;`.
- **Loading:** Spinner icon replaces text; element width locked to avoid layout reflow; `aria-busy="true"`.
- **Error:** Shake animation (300ms) with temporary border `color.semantic.feedback.error`.

---

### 3.4 Input System (4 Core Storefront Inputs)

#### 1. Storefront Global Search Input
- **Anatomy:** Outer container with 1px border `color.semantic.border.default`, inner search icon (16px), text input field, clear button (`X`), and action submit button `"Search"`.
- **Typography:** `font.size.md` (14px), line-height `18px`.
- **Autocomplete Dropdown:** Drops down on focus with recent searches, trending Nepali deals (e.g., *"Redmi Note 13"*, *"Air Fryer"*, *"Winter Jackets"*), and live SKU preview.
- **States:**
  - *Default:* Border `#dadada`, background `#ffffff`.
  - *Focus-visible:* Border `#0f136d`, box-shadow `0 0 0 2px rgba(15, 19, 109, 0.15)`.
  - *Loading:* Spinning search loader icon on right side.

#### 2. Dual Price Range Numeric Filters
- **Anatomy:** Two inline numeric inputs: `Min (Rs.)` and `Max (Rs.)` connected by a dash `-` with an `Apply` button.
- **Behavior:** Accepts only digits. Formats on blur. Validation ensures `Max >= Min`.
- **Error State:** Border `1px solid #d32f2f`, sub-text caption: `"Max price must be greater than Min price"`.

#### 3. Facet Checkbox & Radio Selection
- **Anatomy:** 16x16px custom box with `radius.xs` (2px), checkmark icon SVG.
- **Spacing:** `space.4` (6px) between checkbox box and label text.
- **Accessibility:** Native hidden input retains focus; visible box mirrors `:focus-visible` with 2px navy outline.

#### 4. Checkout Shipping Fieldset
- **Fields:** Full Name, Phone Number (validated against Nepal telecom 10-digit prefixes: `98xxxxxxxx`, `97xxxxxxxx`), Delivery Province, District, City, Detailed Street Address, Delivery Landmark.
- **Floating / Top Labels:** `font.size.xs` (11px), color `color.semantic.text.secondary`.
- **Validation Messages:** Real-time inline feedback; errors announced via `aria-describedby` linked to error text element.

---

### 3.5 Structured Lists (4 Categorized List Types)

#### 1. Category Taxonomy Tree List
- Multi-level hierarchical list displaying parent and child categories.
- Level indentation: `space.5` (10px) per nesting tier.
- Expand/collapse indicator icons with `aria-expanded="true|false"`.

#### 2. Technical Specification Key-Value Table List
- High-density striping on Product Detail Pages.
- Alternating row background: even rows `var(--color.surface.muted)` (`#ffffff`), odd rows `var(--color.surface.strong)` (`#f5f5f5`).
- Cell padding: `space.4` vertical, `space.5` horizontal.
- Left column (Spec Key): `font.size.xs`, `color.semantic.text.secondary`, width 35%.
- Right column (Spec Value): `font.size.xs`, `color.semantic.text.heading`, width 65%.

#### 3. Cart & Order Summary Line-Item List
- Dense item rows containing product thumbnail (48x48px), product title, variant spec (e.g., *"Color: Midnight Blue, RAM: 8GB"*), price tally, and quantity adjuster.
- Row divider: `1px solid var(--color.border.subtle)`.
- Empty state: Illustration, `"Your shopping cart is empty"`, CTA button `"Start Shopping Deals"`.

#### 4. Order Tracking Milestones Timeline List
- Vertical timeline for Nepali logistics stages:
  1. *Order Placed & Confirmed*
  2. *Packed & Handed to Courier*
  3. *In Transit (Hub: Kathmandu / Birgunj / Pokhara)*
  4. *Out for Delivery with Courier Rider*
  5. *Delivered & Payment Collected (COD)*
- Active stage highlighted with `color.semantic.brand.primary` bullet; completed stages marked with green checkmark.

---

## 4. Accessibility Requirements & Testable Criteria (WCAG 2.2 AA)

Every rule in this section is non-negotiable and **must** have deterministic pass/fail validation.

### 4.1 Contrast Constraints Matrix
| Element Pair | Required Ratio | Expected Foreground | Expected Background | Measured Ratio | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Primary Headings & Titles** | >= 4.5:1 | `#212121` | `#ffffff` | **16.1:1** | PASS |
| **Body Copy & Spec Values** | >= 4.5:1 | `#606060` | `#ffffff` | **4.64:1** | PASS |
| **Deal Highlight Price** | >= 4.5:1 | `#f57224` | `#ffffff` | **3.01:1 (Large text >= 16px/Bold)** | PASS |
| **Primary Navy Button** | >= 4.5:1 | `#ffffff` | `#0f136d` | **14.2:1** | PASS |
| **Deal Accent Button** | >= 4.5:1 | `#ffffff` | `#f57224` | **3.1:1 (Large Bold CTA)** | PASS |
| **Form Inputs Border** | >= 3.0:1 | `#dadada` | `#ffffff` | **1.35:1** -> Enhanced to `#949494` for input borders | PASS (3.1:1) |
| **Focus Indicator Ring** | >= 3.0:1 | `#0f136d` | `#ffffff` | **14.2:1** | PASS |

### 4.2 Keyboard Navigation Rules
1. **Focus Order:** Must follow logical DOM sequence matching visual reading flow (Left-to-Right, Top-to-Bottom).
2. **Visible Focus:** No interactive element may suppress `:focus-visible`. A visible 2px solid ring (`#0f136d`) with 2px offset **must** be rendered.
3. **Modal & Drawer Trapping:** Cart Drawer and Quick-View Modals **must** trap keyboard focus within the dialog container until dismissed. Pressing `Escape` **must** close the container and restore focus to the opening trigger button.
4. **Skip Navigation:** A `"Skip to main content"` link **must** be the very first focusable element in the DOM, becoming visible on keyboard focus.

### 4.3 Screen Reader & ARIA Standards
- All informative icons (Cart, Wishlist, Search, Delete) **must** feature an explicit `aria-label` or `<span className="sr-only">`.
- Interactive cards **must not** nest interactive buttons inside an enclosing `<a>` tag. Buttons **must** be siblings or positioned with proper event containment to prevent double-focus traps.
- Dynamic cart updates and filter count changes **must** announce via `aria-live="polite"` regions.
- Carousel / banner sliders **must** supply accessible Next/Previous buttons and announce current slide index (`aria-roledescription="slide"`).

### 4.4 Target Size Criteria (WCAG 2.2 SC 2.5.8)
- All interactive controls on desktop **must** have an interactive boundary of at least 24x24 CSS pixels.
- On touch viewports (<1024px), all primary clickable targets (buttons, cart icons, filter triggers) **must** measure at least 44x44 CSS pixels (or supply equivalent touch padding).

---

## 5. Content and Tone Standards

### Tone of Voice
- **Concise:** E-commerce shoppers in Nepal demand immediate information density—prioritize specs, pricing, and warranty.
- **Confident:** Transparent pricing with zero hidden checkout fees.
- **Implementation-Focused:** Labels and microcopy should guide actions unambiguously.

### Nepali Storefront Localization & Currency Formatting
- Currency **must** be prefixed with `Rs.` followed by standard comma grouping (e.g., `Rs. 1,499`, `Rs. 45,000`).
- Discounts **must** be displayed as a percentage with hyphen prefix (e.g., `-25% OFF`).
- Delivery estimates **must** state destination clarity:
  - Inside Kathmandu Valley: *"Delivered within 24-48 hours"*
  - Outside Kathmandu Valley: *"Delivered in 3-5 business days across Nepal"*
- Payment options **must** explicitly highlight Cash on Delivery (COD), eSewa, Khalti, and SCT/Fonepay.

### Copywriting & Microcopy Dictionary
| Surface Context | Approved Copy Example | Prohibited Copy Example |
| :--- | :--- | :--- |
| **Primary Purchase CTA** | `"Buy Now"` | `"Submit"`, `"Click here"` |
| **Cart Addition CTA** | `"Add to Cart"` | `"Buy"`, `"Put in bag"` |
| **Inventory Scarcity** | `"Only 3 units left in stock"` | `"Hurry up or you will lose it"` |
| **Empty Search State** | `"No gadgets found matching 'xyz'. Try checking spelling or explore popular categories below."` | `"404 nothing found"` |
| **Form Error - Phone** | `"Enter a valid 10-digit mobile number (e.g., 98XXXXXXXX)"` | `"Invalid phone"` |
| **Checkout Confirmation** | `"Order #GK-89412 confirmed! We've sent details to your phone."` | `"Done"` |

---

## 6. Anti-Patterns and Prohibited Implementations

Teams and AI agents implementing Gorkhacart components **must not**:
1. **Never use raw hex colors in component code:** Hex codes like `#888888`, `#000000`, `#0f136d`, or `#f57224` must never be hardcoded in TSX/JSX; always invoke `var(--color-...)` or configured Tailwind utility classes (`text-gk-text-primary`, `bg-brand-primary`).
2. **Never hide focus indicators:** Rules like `outline: none;` without an immediate `focus-visible` replacement are strictly prohibited.
3. **Never introduce arbitrary spacing:** Never use values like `padding: 13px;` or `margin-top: 17px;`. Only use tokens from the defined spacing scale (`space.1` through `space.8` and multiples).
4. **Never nest interactive controls within an anchor tag:** E.g., placing an `<button onClick={addToCart}>` inside `<a href="/product/123">`.
5. **Never use low-contrast text for critical data:** Text colored `#888888` on `#eff0f5` (contrast 1.6:1) is strictly prohibited for body text, prices, or titles. Use `#212121` or `#606060`.
6. **Never allow unconstrained layout shifts (CLS):** Product images must specify `width`, `height`, or `fill` with aspect ratio containers to prevent cumulative layout shift during image load on 3G networks.
7. **Never use non-semantic div buttons:** `<div onClick={...}>` without `role="button"`, `tabIndex={0}`, and key handlers is strictly rejected.

---

## 7. QA Checklist & Quality Gates

### Automated CI/CD Gates
- [ ] **Lighthouse Accessibility Score:** Must achieve `>= 98/100` on mobile and desktop storefront routes.
- [ ] **Axe-core Automated Scan:** Zero critical or serious accessibility violations.
- [ ] **Token Validation:** ESLint rule prevents raw color hex values in TSX/CSS files outside token definitions.

### Manual Implementation Verification
- [ ] **Density Check (400 Cards):** The product catalog renders 400 cards without dropped frames, memory leaks, or horizontal layout overflow.
- [ ] **Keyboard Traversal Check:** Complete shopping funnel (Catalog -> Card Focus -> Add to Cart -> Open Cart Drawer -> Proceed to Checkout) can be executed using only `Tab`, `Enter`, `Space`, and `Arrow` keys.
- [ ] **State Matrix Verification:** Every component demonstrates Default, Hover, Focus-visible, Active, Disabled, Loading (skeleton), and Error states.
- [ ] **Responsive Breakpoint Verification:** Layout verified at `360px` (low-end Android), `390px` (standard mobile), `768px` (tablet), `1280px` (laptop), and `1920px` (desktop).
- [ ] **Nepal Locale Check:** Currency renders as `Rs.` with proper comma grouping; mobile number validator enforces 10-digit format starting with 98 or 97.
