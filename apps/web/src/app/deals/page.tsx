import { Metadata } from "next";
import { ProductCard } from "@/components/ProductCard";
import { Product } from "@gorkhakart/shared";
import { Zap, Clock, ShieldCheck, Truck } from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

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
      <div className="rounded-3xl bg-gradient-to-r from-surface-info-soft via-surface-primary to-surface-accent-soft text-text-primary border border-border-default p-6 sm:p-10 shadow-2xs flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-3 max-w-xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-surface-accent-soft text-text-accent border border-border-default">
            <Zap size={14} className="text-text-accent" />
            <span>Limited-Time Flash Deals</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-text-primary">
            Best Discounts & Prices in Nepal 🇳🇵
          </h1>
          <p className="text-xs sm:text-sm text-text-secondary">
            Discover verified marketplace discounts and curated specials at competitive flash sale rates.
          </p>
        </div>

        {/* Live Timer Box */}
        <div className="bg-surface-primary p-4 rounded-2xl border border-border-default shrink-0 text-center space-y-2 shadow-2xs">
          <p className="text-xs font-medium text-text-accent uppercase tracking-wider flex items-center justify-center gap-1">
            <Clock size={13} /> Sale Closes In:
          </p>
          <div className="flex items-center gap-2 text-xl sm:text-2xl font-semibold text-text-primary">
            <div className="bg-surface-info-soft text-text-info border border-border-default px-2.5 py-1 rounded-lg">06</div>
            <span>:</span>
            <div className="bg-surface-info-soft text-text-info border border-border-default px-2.5 py-1 rounded-lg">42</div>
            <span>:</span>
            <div className="bg-surface-info-soft text-text-info border border-border-default px-2.5 py-1 rounded-lg">19</div>
          </div>
          <p className="text-[10px] text-text-muted">Refreshes every 24 hours</p>
        </div>
      </div>

      {/* Trust Badges Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-3.5 bg-surface-primary rounded-2xl border border-border-default flex items-center gap-3 shadow-2xs">
          <Truck size={18} className="text-text-info" aria-hidden="true" />
          <span className="text-xs font-semibold text-text-primary">
            Delivery Rates Calculated by Zone at Checkout
          </span>
        </div>
        <div className="p-3.5 bg-surface-primary rounded-2xl border border-border-default flex items-center gap-3 shadow-2xs">
          <ShieldCheck size={18} className="text-text-success" aria-hidden="true" />
          <span className="text-xs font-semibold text-text-primary">
            100% Genuine & All Taxes Included
          </span>
        </div>
        <div className="p-3.5 bg-surface-primary rounded-2xl border border-border-default flex items-center gap-3 shadow-2xs">
          <Zap size={18} className="text-text-warning" aria-hidden="true" />
          <span className="text-xs font-semibold text-text-primary">
            Up to 60% OFF Daily Verified Markdown
          </span>
        </div>
      </div>


      {/* Deals Products Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-border-default">
          <h2 className="text-lg font-bold text-text-primary">
            Active Flash Deals ({products.length})
          </h2>
          <span className="text-xs text-text-secondary">Prices in Nepalese Rupees (NPR)</span>
        </div>

        {products.length === 0 ? (
          <div className="p-10 rounded-3xl bg-surface-primary border border-border-default text-center space-y-3">
            <h3 className="font-extrabold text-text-primary text-base">
              No Flash Deals Currently Active
            </h3>
            <p className="text-xs text-text-secondary max-w-sm mx-auto">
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
