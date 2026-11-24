import { Metadata } from "next";
import { ProductCard } from "@/components/ProductCard";
import { Product } from "@gorkhakart/shared";
import { Search, SlidersHorizontal } from "lucide-react";
import Link from "next/link";

interface CatalogPageProps {
  searchParams: Promise<{
    q?: string;
    category?: string;
    sub?: string;
    tag?: string;
    minPrice?: string;
    maxPrice?: string;
    sort?: string;
  }>;
}

export async function generateMetadata({ searchParams }: CatalogPageProps): Promise<Metadata> {
  const params = await searchParams;
  let title = "Buy Online in Nepal | Gorkhacart Catalog 🇳🇵";
  let description = "Browse authentic electronics, fashion, groceries, and Made in Nepal items from verified sellers with fast Cash on Delivery nationwide.";

  if (params.q) {
    const cleanQ = params.q.slice(0, 25);
    title = `"${cleanQ}" — Shop on Gorkhacart Nepal 🇳🇵`;
    description = `Find best deals and verified prices for "${cleanQ}" on Gorkhacart Nepal. Official warranties and fast Cash on Delivery across Nepal.`;
  } else if (params.category) {
    const cleanCat = params.category.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 25);
    title = `Buy ${cleanCat} in Nepal | Gorkhacart 🇳🇵`;
    description = `Shop genuine ${cleanCat} from verified merchants across Nepal with 7-day returns, official warranties, and Cash on Delivery.`;
  } else if (params.tag === "made-in-nepal") {
    title = "Authentic Made in Nepal Goods | Gorkhacart 🇳🇵";
    description = "Support local Nepali artisans and producers. Shop certified Palpali Dhaka, organic foods, and handcrafted Nepali products online.";
  }

  return {
    title,
    description,
    alternates: {
      canonical: "/catalog",
    },
  };
}

async function getProducts(): Promise<Product[]> {
  try {
    const { webCatalogStore } = await import("@/lib/catalog-store");
    const localItems = webCatalogStore.getProducts();
    if (localItems && localItems.length > 0) {
      return localItems;
    }
  } catch (e) {
    // continue to network fallback
  }

  try {
    const port = process.env.PORT || "3000";
    const API_URL = process.env.NEXT_PUBLIC_API_URL || `http://localhost:${port}/api`;
    const res = await fetch(`${API_URL}/catalog/products`, { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data?.data?.items && data.data.items.length > 0) {
        return data.data.items;
      }
    }
  } catch (error) {
    // fallback
  }

  return [];
}

export default async function CatalogPage({ searchParams }: CatalogPageProps) {
  const params = await searchParams;
  const rawProducts = await getProducts();

  const query = (params.q || "").toLowerCase().trim();
  const categorySlug = params.category || "";
  const tag = params.tag || "";
  const minPrice = params.minPrice ? parseFloat(params.minPrice) : 0;
  const maxPrice = params.maxPrice ? parseFloat(params.maxPrice) : Infinity;
  const sort = params.sort || "relevance";

  // Dynamically extract categories from actual products
  const categoryMap = new Map<string, { name: string; slug: string; count: number }>();
  for (const p of rawProducts) {
    if (!p.category) continue;
    const catName = p.category.trim();
    const slug = catName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    if (!categoryMap.has(catName)) {
      categoryMap.set(catName, { name: catName, slug, count: 0 });
    }
    categoryMap.get(catName)!.count += 1;
  }
  const dynamicCategories = Array.from(categoryMap.values());

  // Filter products
  let filtered = rawProducts.filter((product) => {
    // Search query match
    if (query) {
      const matchName = product.name.toLowerCase().includes(query);
      const matchBrand = product.brand.toLowerCase().includes(query);
      const matchDesc = product.description?.toLowerCase().includes(query);
      const matchCat = product.category.toLowerCase().includes(query);
      if (!matchName && !matchBrand && !matchDesc && !matchCat) return false;
    }

    // Category match
    if (categorySlug) {
      const catObj = dynamicCategories.find((c) => c.slug === categorySlug);
      if (catObj) {
        if (product.category.toLowerCase() !== catObj.name.toLowerCase()) {
          return false;
        }
      } else {
        const pSlug = product.category.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
        if (pSlug !== categorySlug) {
          return false;
        }
      }
    }

    // Tag match
    if (tag === "made-in-nepal") {
      const isNepali = 
        product.madeInNepal ||
        product.name.includes("Nepal") || 
        product.name.includes("Himalayan") || 
        product.brand.includes("Palpali") || 
        product.brand.includes("Danfe") || 
        product.brand.includes("Gorkha");
      if (!isNepali) return false;
    }

    // Price range match
    if (product.basePrice < minPrice || product.basePrice > maxPrice) {
      return false;
    }

    return true;
  });

  // Sort products
  if (sort === "price-asc") {
    filtered.sort((a, b) => a.basePrice - b.basePrice);
  } else if (sort === "price-desc") {
    filtered.sort((a, b) => b.basePrice - a.basePrice);
  } else if (sort === "name") {
    filtered.sort((a, b) => a.name.localeCompare(b.name));
  }

  const selectedCategoryName = dynamicCategories.find((c) => c.slug === categorySlug)?.name;

  return (
    <div className="container mx-auto px-4 py-6 space-y-6">
      {/* Breadcrumb & Header Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-gray-200 gap-3">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-gray-500 mb-1 flex-wrap">
            <Link href="/" className="hover:text-sky-600">Home</Link>
            <span>/</span>
            <Link href="/catalog" className="hover:text-sky-600">Catalog</Link>
            {selectedCategoryName && (
              <>
                <span>/</span>
                <span className="text-gray-800 font-semibold">{selectedCategoryName}</span>
              </>
            )}
            {tag === "made-in-nepal" && (
              <>
                <span>/</span>
                <span className="text-emerald-700 font-semibold">Made in Nepal 🇳🇵</span>
              </>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
            {query
              ? `Search Results for "${params.q}"`
              : selectedCategoryName || (tag === "made-in-nepal" ? "Authentic Made in Nepal 🇳🇵 Products" : "All Products Catalog")}
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Showing {filtered.length} products with genuine warranties & Cash on Delivery across Nepal
          </p>
        </div>

        {/* Sort Controls */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span className="text-xs text-gray-500 font-medium">Sort By:</span>
          <div className="flex gap-1.5">
            <Link
              href={`/catalog?${new URLSearchParams({ ...params, sort: "relevance" }).toString()}`}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                sort === "relevance" ? "bg-sky-500 text-white shadow-sm" : "bg-white border border-gray-200 text-gray-700 hover:bg-gray-50"
              }`}
            >
              Relevance
            </Link>
            <Link
              href={`/catalog?${new URLSearchParams({ ...params, sort: "price-asc" }).toString()}`}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                sort === "price-asc" ? "bg-sky-500 text-white shadow-sm" : "bg-white border border-gray-200 text-gray-700 hover:bg-gray-50"
              }`}
            >
              Price: Low to High
            </Link>
            <Link
              href={`/catalog?${new URLSearchParams({ ...params, sort: "price-desc" }).toString()}`}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                sort === "price-desc" ? "bg-sky-500 text-white shadow-sm" : "bg-white border border-gray-200 text-gray-700 hover:bg-gray-50"
              }`}
            >
              Price: High to Low
            </Link>
          </div>
        </div>
      </div>

      {/* Main Catalog Layout: Sidebar + Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Filter Sidebar */}
        <aside className="lg:col-span-3 bg-white p-5 rounded-2xl border border-gray-200 shadow-2xs space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <h3 className="font-bold text-sm text-gray-900 flex items-center gap-2">
              <SlidersHorizontal size={16} className="text-sky-600" />
              <span>Filters</span>
            </h3>
            {(query || categorySlug || tag) && (
              <Link
                href="/catalog"
                className="text-xs text-sky-600 hover:underline font-semibold"
              >
                Reset All
              </Link>
            )}
          </div>

          {/* Category Filter */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-gray-800 uppercase tracking-wider">
              Category
            </h4>
            <div className="space-y-1 max-h-56 overflow-y-auto pr-1">
              <Link
                href={`/catalog?${new URLSearchParams({ ...params, category: "" }).toString()}`}
                className={`block px-2.5 py-1.5 rounded text-xs transition-colors ${
                  !categorySlug ? "bg-sky-50 text-sky-700 font-bold" : "text-gray-600 hover:bg-gray-50"
                }`}
              >
                All Categories ({rawProducts.length})
              </Link>
              {dynamicCategories.length === 0 ? (
                <div className="px-2.5 py-2 text-xs text-gray-500 italic">
                  Categories will be added here based on added products.
                </div>
              ) : (
                dynamicCategories.map((c) => {
                  const isSelected = categorySlug === c.slug;

                  return (
                    <Link
                      key={c.slug}
                      href={`/catalog?category=${c.slug}`}
                      className={`block px-2.5 py-1.5 rounded text-xs transition-colors flex items-center justify-between ${
                        isSelected ? "bg-sky-50 text-sky-700 font-bold" : "text-gray-600 hover:bg-gray-50"
                      }`}
                    >
                      <span className="truncate">{c.name}</span>
                      <span className="text-[10px] text-gray-400">({c.count})</span>
                    </Link>
                  );
                })
              )}
            </div>
          </div>

          {/* Quick Nepali Origin Filter */}
          <div className="pt-2 border-t border-gray-100">
            <Link
              href="/catalog?tag=made-in-nepal"
              className={`flex items-center justify-between p-2.5 rounded-xl border text-xs font-bold transition-all ${
                tag === "made-in-nepal"
                  ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                  : "bg-gray-50 border-gray-200 text-gray-700 hover:border-emerald-300"
              }`}
            >
              <span className="flex items-center gap-1.5">
                <span>🇳🇵</span> Only Made in Nepal
              </span>
              <span className="text-[10px] bg-white px-1.5 py-0.5 rounded border border-gray-200">
                Verified
              </span>
            </Link>
          </div>

          {/* Delivery & Payment Badges */}
          <div className="pt-4 border-t border-gray-100 space-y-2 text-xs text-gray-600">
            <h4 className="font-bold text-gray-800 text-xs">Customer Protection</h4>
            <p className="text-[11px] leading-relaxed">
              ✓ Cash on Delivery (COD) available<br />
              ✓ 7-Day Hassle-Free Returns<br />
              ✓ 100% Genuine Warranty in Nepal
            </p>
          </div>
        </aside>

        {/* Right Products Grid */}
        <div className="lg:col-span-9 space-y-4">
          {filtered.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 border border-gray-200 text-center space-y-4 shadow-2xs">
              <div className="w-16 h-16 rounded-full bg-sky-100 text-sky-600 flex items-center justify-center mx-auto">
                <Search size={28} />
              </div>
              <div className="space-y-1">
                <h3 className="font-extrabold text-gray-900 text-lg">
                  {rawProducts.length === 0 ? "No Products in Marketplace Yet" : "No products found matching your search"}
                </h3>
                <p className="text-xs text-gray-500 max-w-md mx-auto">
                  {rawProducts.length === 0
                    ? "The marketplace is clean and ready. Explore categories to discover our products."
                    : "Try checking your spelling, using more general keywords, or browsing our categories."}
                </p>
              </div>
              <div className="pt-2 flex flex-wrap justify-center gap-3">
                
                <Link
                  href="/catalog"
                  className="px-5 py-2.5 rounded-xl bg-gray-100 text-gray-700 text-xs font-bold hover:bg-gray-200 transition-colors"
                >
                  Clear Filters
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {filtered.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
