import { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { ProductImage } from "@/components/ProductImage";
import { Product } from "@gorkhakart/shared";
import {
  ShieldCheck,
  Truck,
  Flame,
  Store,
  Plus,
  HeartHandshake,
  Gift,
  ArrowRight,
  CreditCard,
  Tag,
} from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Online Shopping in Nepal | Gorkhacart Best Deals",
  description:
    "Shop authentic Made in Nepal products and everyday essentials with verified quality, fair prices, and delivery across all 77 districts.",
  alternates: {
    canonical: "/",
  },
};

async function getCatalogData(): Promise<{
  products: Product[];
  categories: Array<{ name: string; slug: string; count: number }>;
}> {
  try {
    const { webCatalogStore } = await import("@/lib/catalog-store");
    const localItems = webCatalogStore.getProducts();
    const localCats = webCatalogStore.getActiveCategories();
    if (localItems && localItems.length > 0) {
      return { products: localItems, categories: localCats };
    }
  } catch {
    // continue to network fallback
  }

  try {
    const port = process.env.PORT || "3000";
    const API_URL = process.env.NEXT_PUBLIC_API_URL || `http://localhost:${port}/api`;
    const [prodRes, catRes] = await Promise.all([
      fetch(`${API_URL}/catalog/products`, {
        cache: "no-store",
        next: { revalidate: 0 },
      }),
      fetch(`${API_URL}/catalog/categories`, {
        cache: "no-store",
        next: { revalidate: 0 },
      }),
    ]);
    if (prodRes.ok) {
      const json = await prodRes.json();
      const catJson = catRes.ok ? await catRes.json() : null;
      if (json?.data?.items && json.data.items.length > 0) {
        return {
          products: json.data.items,
          categories: Array.isArray(catJson?.data) ? catJson.data : [],
        };
      }
    }
  } catch {
    // fallback
  }

  return { products: [], categories: [] };
}

export default async function Home() {
  const { products, categories } = await getCatalogData();
  const madeInNepalProducts = products.filter((p) => p.madeInNepal !== false);

  return (
    <div className="relative min-h-screen isolate overflow-x-clip flex flex-col gap-8 pb-16">
      {/* ── Single High-Resolution Non-Repeating Light Storefront Page Background ── */}
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 pointer-events-none select-none overflow-hidden bg-surface-page"
      >
        <Image
          src="/images/storefront-backdrop.jpg"
          alt=""
          fill
          unoptimized
          priority
          sizes="100vw"
          className="object-cover object-center opacity-55 dark:opacity-25"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-surface-page/35 via-surface-page/40 to-surface-page/70 dark:from-surface-page/65 dark:via-surface-page/75 dark:to-surface-page/90" />
      </div>

      {/* ── 1. Blended Light Hero Card Matching Storefront Backdrop ── */}
      <section className="container mx-auto px-4 pt-5">
        <div className="rounded-2xl overflow-hidden bg-gradient-to-r from-surface-page/85 via-surface-info-soft/65 to-surface-accent-soft/30 dark:from-surface-info-soft/90 dark:via-surface-primary/90 dark:to-surface-accent-soft/85 text-text-primary p-7 sm:p-12 border border-border-default/80 shadow-2xs relative min-h-[300px] flex flex-col justify-between">
          <div className="relative z-10 max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-medium bg-surface-accent-soft/90 text-text-accent border border-border-default/80 shadow-2xs">
              <span>🇳🇵</span>
              <span>Online Shopping in Nepal</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight leading-tight text-text-primary">
              Authentic Nepali Products &amp; Everyday Deals
            </h1>
            <p className="text-text-secondary text-sm sm:text-base leading-relaxed max-w-xl">
              Discover genuine Made in Nepal products and everyday essentials with clear pricing and nationwide delivery across 77 districts.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/catalog"
                className="btn-primary-orange px-6 py-3 rounded-xl font-medium text-sm flex items-center gap-2 shadow-xs"
              >
                <span>Shop Now</span>
                <ArrowRight size={16} />
              </Link>
              <Link
                href="/catalog?tag=made-in-nepal"
                className="px-6 py-3 rounded-xl bg-surface-primary/85 text-text-primary hover:bg-surface-secondary border border-border-default/80 font-medium text-sm transition-colors flex items-center gap-2"
              >
                <Store size={16} className="text-text-info" />
                <span>Explore Made in Nepal</span>
              </Link>
            </div>
          </div>

          <div className="relative z-10 pt-6 flex flex-wrap items-center gap-4 text-xs font-medium text-text-primary/90">
            <span className="flex items-center gap-1.5">
              <Truck size={14} className="text-text-info" /> Delivery Rates Calculated by Zone at Checkout
            </span>
            <span>•</span>
            <span className="flex items-center gap-1.5">
              <ShieldCheck size={14} className="text-text-success" /> 100% Genuine &amp; All Taxes Included
            </span>
          </div>
        </div>
      </section>

      {/* ── 2. 4-Item Trust & Value Proposition Bar ──────────────────────────── */}
      <section className="container mx-auto px-4">
        <div className="bg-surface-primary/85 dark:bg-surface-primary/90 rounded-2xl border border-border-default/80 px-6 py-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 shadow-2xs">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-surface-info-soft text-text-info border border-border-default flex items-center justify-center shrink-0">
              <Truck size={20} />
            </div>
            <div>
              <h2 className="text-xs sm:text-sm font-semibold text-text-primary">
                Nationwide Delivery
              </h2>
              <p className="text-xs text-text-secondary">Across 77 districts in Nepal</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-surface-success-soft text-text-success border border-border-default flex items-center justify-center shrink-0">
              <ShieldCheck size={20} />
            </div>
            <div>
              <h2 className="text-xs sm:text-sm font-semibold text-text-primary">
                Authentic &amp; Verified
              </h2>
              <p className="text-xs text-text-secondary">Genuine quality inspection</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-surface-accent-soft text-text-accent border border-border-default flex items-center justify-center shrink-0">
              <HeartHandshake size={20} />
            </div>
            <div>
              <h2 className="text-xs sm:text-sm font-semibold text-text-primary">
                Support Local Artisans
              </h2>
              <p className="text-xs text-text-secondary">Empowering Nepali craft</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-surface-warning-soft text-text-warning border border-border-default flex items-center justify-center shrink-0">
              <CreditCard size={20} />
            </div>
            <div>
              <h2 className="text-xs sm:text-sm font-semibold text-text-primary">
                Secure Payment Options
              </h2>
              <p className="text-xs text-text-secondary">Cash on Delivery &amp; digital</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── 3. Dynamic Categories Grid (Rendered Only When Products Decide Categories) ─ */}
      {categories.length > 0 && (
        <section className="container mx-auto px-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl sm:text-2xl font-semibold text-text-primary tracking-tight">
              Shop by Category
            </h2>
            <Link
              href="/catalog"
              className="text-xs font-medium text-text-accent hover:underline inline-flex items-center gap-1"
            >
              <span>View All</span>
              <ArrowRight size={14} />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {categories.map((cat) => {
              const sampleProduct = products.find(
                (p) => p.category?.trim().toLowerCase() === cat.name.trim().toLowerCase()
              );
              const sampleImage =
                sampleProduct?.productImages?.[0]?.url || sampleProduct?.images?.[0] || null;
              return (
                <Link
                  key={cat.slug}
                  href={`/catalog?category=${encodeURIComponent(cat.slug)}`}
                  className="group bg-surface-primary rounded-xl border border-border-default overflow-hidden hover:border-accent-info transition-all shadow-2xs"
                >
                  <div className="relative aspect-square bg-surface-secondary overflow-hidden border-b border-border-subtle flex items-center justify-center">
                    {sampleImage ? (
                      <ProductImage
                        src={sampleImage}
                        alt={cat.name}
                        fill
                        quality={95}
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 220px"
                        className="object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <Tag size={28} className="text-text-info" aria-hidden="true" />
                    )}
                  </div>
                  <div className="p-3 text-center bg-surface-primary">
                    <span className="text-xs font-medium text-text-primary group-hover:text-text-accent transition-colors block truncate">
                      {cat.name}
                    </span>
                    <span className="text-[11px] text-text-muted">{cat.count} items</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* ── 4. Storefront Highlights & Deals Banner ──────────────────────────── */}
      <section className="container mx-auto px-4">
        <div className="rounded-2xl border border-border-default/80 bg-surface-primary/85 dark:bg-surface-primary/90 p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center shadow-2xs">
          <div className="md:col-span-7 space-y-2.5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider px-2.5 py-1 rounded-full bg-surface-accent-soft text-text-accent border border-border-default">
              <Gift size={13} /> Koseli &amp; Curated Picks
            </span>
            <h2 className="text-2xl sm:text-3xl font-semibold text-text-primary tracking-tight">
              Quality Nepali Creations Delivered Nationwide
            </h2>
            <p className="text-xs sm:text-sm text-text-secondary max-w-xl leading-relaxed">
              Browse newly listed products across Nepal with verified quality inspection, clear pricing, and safe doorstep delivery.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/catalog"
                className="btn-primary-orange px-5 py-2.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 shadow-2xs"
              >
                <span>Explore Catalog</span>
                <ArrowRight size={14} />
              </Link>
              <Link
                href="/deals"
                className="px-5 py-2.5 rounded-xl bg-surface-secondary hover:bg-surface-info-soft text-text-primary border border-border-default text-xs font-medium transition-colors"
              >
                View Flash Deals
              </Link>
            </div>
          </div>

          <div className="md:col-span-5 grid grid-cols-2 gap-3">
            <div className="p-4 rounded-xl bg-surface-info-soft border border-border-default space-y-1">
              <span className="text-xs font-semibold text-text-info block">Verified Merchants</span>
              <span className="text-[11px] text-text-secondary block">Direct quality-checked listings</span>
            </div>
            <div className="p-4 rounded-xl bg-surface-success-soft border border-border-default space-y-1">
              <span className="text-xs font-semibold text-text-success block">77 Districts</span>
              <span className="text-[11px] text-text-secondary block">Transparent zone-based shipping</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── 5. Live Storefront Products (Real Data Only, Tokenized Surfaces) ── */}
      {products.length === 0 ? (
        <section className="container mx-auto px-4">
          <div className="bg-surface-primary/85 dark:bg-surface-primary/90 rounded-2xl p-8 sm:p-14 border border-border-default/80 text-center space-y-5 shadow-2xs">
            <div className="w-16 h-16 rounded-2xl bg-surface-info-soft text-text-info border border-border-default flex items-center justify-center mx-auto">
              <Store size={32} />
            </div>

            <div className="max-w-lg mx-auto space-y-2">
              <span className="inline-block text-xs font-medium px-3 py-1 bg-surface-success-soft text-text-success rounded-full border border-border-default">
                Marketplace Ready
              </span>
              <h2 className="text-2xl sm:text-3xl font-semibold text-text-primary tracking-tight">
                No Items Listed Yet on Gorkhacart
              </h2>
              <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
                Products listed by store administrators will appear here automatically along with their assigned categories, live stock, and pricing.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href="/catalog"
                className="btn-primary-orange px-6 py-3 font-medium text-sm rounded-xl shadow-2xs flex items-center gap-2"
              >
                <Plus size={18} />
                <span>Browse Catalog</span>
              </Link>
              <Link
                href="/login"
                className="px-6 py-3 bg-surface-secondary hover:bg-surface-info-soft border border-border-default text-text-primary font-medium text-sm rounded-xl transition-colors flex items-center gap-2"
              >
                <Store size={18} />
                <span>Sign In to Account</span>
              </Link>
            </div>
          </div>
        </section>
      ) : (
        <>
          <section className="container mx-auto px-4">
            <div className="bg-surface-primary/85 dark:bg-surface-primary/90 rounded-2xl p-6 border border-border-default/80 shadow-2xs space-y-5">
              <div className="flex items-center justify-between pb-4 border-b border-border-subtle">
                <div className="flex items-center gap-2 text-text-primary font-semibold text-xl">
                  <Flame size={22} className="text-text-accent" />
                  <span>Active Marketplace Items</span>
                </div>
                <Link
                  href="/catalog"
                  className="text-xs font-medium text-text-info hover:underline flex items-center gap-1"
                >
                  <Plus size={14} /> Browse All Products
                </Link>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </div>
          </section>

          {madeInNepalProducts.length > 0 && (
            <section className="container mx-auto px-4">
              <div className="bg-surface-primary/85 dark:bg-surface-primary/90 rounded-2xl p-6 border border-border-default/80 shadow-2xs space-y-5">
                <div className="flex items-center justify-between pb-4 border-b border-border-subtle">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-text-success bg-surface-success-soft border border-border-default px-2.5 py-0.5 rounded-full mb-1">
                      <span>🇳🇵</span> Certified Made in Nepal
                    </span>
                    <h2 className="text-xl font-semibold text-text-primary">
                      Proudly Made in Nepal Products
                    </h2>
                  </div>
                  <Link
                    href="/catalog?tag=made-in-nepal"
                    className="text-xs font-medium text-text-accent hover:underline"
                  >
                    View All →
                  </Link>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {madeInNepalProducts.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
