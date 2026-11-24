import { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ProductCard } from "@/components/ProductCard";
import { Product } from "@gorkhakart/shared";
import { 
  ShieldCheck, 
  Truck, 
  Flame,
  Store,
  Plus
} from "lucide-react";

export const metadata: Metadata = {
  title: "Online Shopping in Nepal | Gorkhacart Best Deals 🇳🇵",
  description: "Shop authentic Nepali handicrafts, electronics, organic foods, and fashion. Best prices, official warranties, and Cash on Delivery across all 77 districts.",
  alternates: {
    canonical: "/",
  },
};

async function getCatalogProducts(): Promise<Product[]> {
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
    const res = await fetch(`${API_URL}/catalog/products`, { 
      cache: 'no-store',
      next: { revalidate: 0 }
    });
    if (res.ok) {
      const json = await res.json();
      if (json?.data?.items && json.data.items.length > 0) {
        return json.data.items;
      }
    }
  } catch (err) {
    // fallback
  }

  return [];
}

export default async function Home() {
  const products = await getCatalogProducts();

  const flashDeals = products.slice(0, 4);
  const madeInNepalProducts = products.filter(
    (p) => p.madeInNepal !== false
  );

  return (
    <div className="flex flex-col gap-8 pb-16">
      {/* ── 1. Hero Promo Banner Slider ──────────────────────────────────── */}
      <section className="container mx-auto px-4 pt-4">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          {/* Main Hero Banner */}
          <div className="lg:col-span-3 rounded-3xl overflow-hidden bg-gradient-to-r from-[#0284c7] via-[#0ea5e9] to-[#075985] text-white p-6 sm:p-10 relative flex flex-col justify-between min-h-[320px] shadow-md">
            <div className="relative z-10 max-w-xl space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-white/20 backdrop-blur-md text-white border border-white/20">
                <span>🇳🇵</span>
                <span>Online Shopping in Nepal</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
                Shop Anywhere in Nepal, Delivered to Your Door
              </h1>
              <p className="text-white/90 text-sm sm:text-base leading-relaxed">
                Explore products from across Nepal, with clear pricing and convenient local delivery.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/catalog"
                  className="px-6 py-3.5 rounded-xl bg-white text-sky-700 font-extrabold text-sm hover:bg-sky-50 transition-all hover:scale-105 shadow-md flex items-center gap-2"
                >
                  <Plus size={18} />
                  <span>Browse Products</span>
                </Link>
                <Link
                  href="/login"
                  className="px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/30 text-white font-bold text-sm transition-all flex items-center gap-2"
                >
                  <Store size={16} />
                  <span>Customer Sign In</span>
                </Link>
              </div>
            </div>

            {/* Bottom Delivery Highlight Tag */}
            <div className="relative z-10 pt-6 flex flex-wrap items-center gap-4 text-xs font-semibold text-white/80">
              <span className="flex items-center gap-1.5">
                <Truck size={14} /> Delivery Rates Calculated by Zone at Checkout
              </span>
              <span>•</span>
              <span className="flex items-center gap-1.5">
                <ShieldCheck size={14} /> 100% Genuine & All Taxes Included
              </span>
            </div>

            {/* Background Glow */}
            <div className="absolute -right-10 -bottom-10 w-96 h-96 bg-white/10 rounded-full blur-3xl pointer-events-none" />
          </div>

          {/* Right Side Category Promo Cards */}
          <div className="hidden lg:flex flex-col gap-4">
            <div className="flex-1 p-5 rounded-3xl bg-gradient-to-br from-sky-500 to-sky-700 text-white flex flex-col justify-between shadow-sm relative overflow-hidden">
              <div className="relative z-10">
                <span className="text-[10px] font-bold uppercase tracking-wider bg-black/20 px-2 py-0.5 rounded">
                  Made in Nepal
                </span>
                <h3 className="font-bold text-lg mt-2 leading-tight">
                  Gifts & Souvenirs
                </h3>
                <p className="text-xs text-white/90 mt-1">Handicrafts, Statues & Gift Hampers</p>
              </div>
              <Link
                href="/catalog"
                className="relative z-10 text-xs font-extrabold underline decoration-white/60 hover:decoration-white flex items-center gap-1 pt-4"
              >
                Explore Gift Items →
              </Link>
              <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-white/15 rounded-full blur-lg" />
            </div>

            <div className="flex-1 p-5 rounded-3xl bg-gradient-to-br from-emerald-600 to-teal-800 text-white flex flex-col justify-between shadow-sm relative overflow-hidden">
              <div className="relative z-10">
                <span className="text-[10px] font-bold uppercase tracking-wider bg-black/20 px-2 py-0.5 rounded">
                  Agro & Organic
                </span>
                <h3 className="font-bold text-lg mt-2 leading-tight">
                  Organic Nepal Foods
                </h3>
                <p className="text-xs text-white/90 mt-1">Fresh Organic Honey, Tea & Ghee</p>
              </div>
              <Link
                href="/catalog"
                className="relative z-10 text-xs font-extrabold underline decoration-white/60 hover:decoration-white flex items-center gap-1 pt-4"
              >
                Browse Organic Produce →
              </Link>
              <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-white/15 rounded-full blur-lg" />
            </div>
          </div>
        </div>
      </section>


      {/* ── 3. Products Section or Clean Marketplace State ────────────────── */}
      {products.length === 0 ? (
        /* Clean Zero-Items State Banner */
        <section className="container mx-auto px-4">
          <div className="bg-white rounded-3xl p-8 sm:p-14 border-2 border-sky-200/80 text-center space-y-6 shadow-xs relative overflow-hidden">
            <div className="w-20 h-20 rounded-3xl bg-sky-100 text-sky-600 flex items-center justify-center mx-auto shadow-sm">
              <Store size={40} />
            </div>

            <div className="max-w-lg mx-auto space-y-2">
              <span className="inline-block text-xs font-bold px-3 py-1 bg-emerald-50 text-emerald-800 rounded-full border border-emerald-200">
                New products coming soon
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight">
                No Items Listed Yet on Gorkhacart
              </h2>
              <p className="text-xs sm:text-sm text-gray-500 leading-relaxed">
                Products will appear here as our catalogue grows. Browse, shop, and enjoy the best of Nepal — from handcrafted gifts to everyday essentials!
              </p>
            </div>

            {/* Quick Action Buttons */}
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href="/catalog"
                className="px-6 py-3.5 bg-sky-500 hover:bg-sky-600 text-white font-extrabold text-sm rounded-2xl shadow-md transition-all flex items-center gap-2 hover:scale-105"
              >
                <Plus size={18} />
                <span>Browse the Catalogue</span>
              </Link>
              <Link
                href="/login"
                className="px-6 py-3.5 bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold text-sm rounded-2xl transition-all flex items-center gap-2"
              >
                <Store size={18} />
                <span>Sign In to Your Account</span>
              </Link>
            </div>

          </div>
        </section>
      ) : (
        /* Live Products Display */
        <>
          {/* Flash Sale Section */}
          <section className="container mx-auto px-4">
            <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-2xs space-y-5">
              <div className="flex items-center justify-between pb-4 border-b border-gray-100">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5 text-sky-700 font-extrabold text-xl">
                    <Flame size={24} className="fill-sky-500 text-sky-500" />
                    <span>Active Marketplace Items</span>
                  </div>
                </div>
                <Link
                  href="/catalog"
                  className="text-xs font-bold text-sky-600 hover:text-sky-800 hover:underline flex items-center gap-1"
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

          {/* Made in Nepal Products */}
          {madeInNepalProducts.length > 0 && (
            <section className="container mx-auto px-4">
              <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-sky-50 rounded-3xl p-6 border border-emerald-200/60 shadow-2xs space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 bg-emerald-100/70 px-2.5 py-0.5 rounded-full mb-1">
                      <span>🇳🇵</span> Certified Made in Nepal
                    </span>
                    <h2 className="text-xl font-extrabold text-gray-900">
                      Proudly Made in Nepal Products
                    </h2>
                  </div>
                  <Link
                    href="/catalog?tag=made-in-nepal"
                    className="text-xs font-bold text-emerald-700 hover:text-emerald-900"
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
