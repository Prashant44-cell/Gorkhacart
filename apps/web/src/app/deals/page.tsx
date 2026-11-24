import { Metadata } from "next";
import { ProductCard } from "@/components/ProductCard";
import { Product } from "@gorkhakart/shared";
import { Zap, Clock, ShieldCheck, Truck } from "lucide-react";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Flash Deals & Discounts | Gorkhacart Nepal 🇳🇵",
  description: "Limited time flash deals, highest discounts, and special offers on tech gadgets, fashion, and home appliances in Nepal.",
};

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
    const res = await fetch(`${API_URL}/catalog/products`, { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      if (json?.data?.items && json.data.items.length > 0) {
        return json.data.items;
      }
    }
  } catch (e) {
    // fallback
  }

  return [];
}

export default async function DealsPage() {
  const products = await getProducts();

  return (
    <div className="container mx-auto px-4 py-8 space-y-8">
      {/* Deals Header Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-[#0284c7] via-[#0ea5e9] to-[#075985] text-white p-6 sm:p-10 shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-3 max-w-xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/20 backdrop-blur-md">
            <Zap size={14} className="fill-yellow-300 text-yellow-300" />
            <span>Limited-Time Flash Deals</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Best Discounts & Prices in Nepal 🇳🇵
          </h1>
          <p className="text-xs sm:text-sm text-white/90">
            Grab top-tier gadgets, laptops, smartphones, and Nepali gifts at unbeatable flash sale rates.
          </p>
        </div>

        {/* Live Timer Box */}
        <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20 shrink-0 text-center space-y-2">
          <p className="text-xs font-bold text-yellow-300 uppercase tracking-wider flex items-center justify-center gap-1">
            <Clock size={13} /> Sale Closes In:
          </p>
          <div className="flex items-center gap-2 text-xl sm:text-2xl font-black">
            <div className="bg-white text-sky-700 px-2.5 py-1 rounded-lg shadow-sm">06</div>
            <span>:</span>
            <div className="bg-white text-sky-700 px-2.5 py-1 rounded-lg shadow-sm">42</div>
            <span>:</span>
            <div className="bg-white text-sky-700 px-2.5 py-1 rounded-lg shadow-sm">19</div>
          </div>
          <p className="text-[10px] text-white/80">Refreshes every 24 hours</p>
        </div>
      </div>

      {/* Trust Badges Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-3.5 bg-white rounded-2xl border border-gray-200 flex items-center gap-3 shadow-2xs">
          <Truck size={18} className="text-sky-600" />
          <span className="text-xs font-semibold text-gray-800">
            Delivery Rates Calculated by Zone at Checkout
          </span>
        </div>
        <div className="p-3.5 bg-white rounded-2xl border border-gray-200 flex items-center gap-3 shadow-2xs">
          <ShieldCheck size={18} className="text-emerald-600" />
          <span className="text-xs font-semibold text-gray-800">
            100% Genuine & All Taxes Included
          </span>
        </div>
        <div className="p-3.5 bg-white rounded-2xl border border-gray-200 flex items-center gap-3 shadow-2xs">
          <Zap size={18} className="text-amber-500" />
          <span className="text-xs font-semibold text-gray-800">
            Up to 60% OFF Daily Verified Markdown
          </span>
        </div>
      </div>


      {/* Deals Products Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-gray-200">
          <h2 className="text-lg font-bold text-gray-900">
            Active Flash Deals ({products.length})
          </h2>
          <span className="text-xs text-gray-500">Prices in Nepalese Rupees (NPR)</span>
        </div>

        {products.length === 0 ? (
          <div className="p-10 rounded-3xl bg-white border border-gray-200 text-center space-y-3">
            <h3 className="font-extrabold text-gray-900 text-base">
              No Flash Deals Currently Active
            </h3>
            <p className="text-xs text-gray-500 max-w-sm mx-auto">
              Check back regularly for special discounts and upcoming flash deals across Nepal!
            </p>
            <div className="pt-2">
              
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
