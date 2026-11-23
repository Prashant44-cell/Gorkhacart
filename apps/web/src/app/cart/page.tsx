"use client";

import { useMemo } from "react";
import Link from "next/link";
import { 
  ShoppingBag, 
  ArrowRight, 
  ArrowLeft, 
  Minus, 
  Plus, 
  Trash2, 
  ShieldCheck, 
  Truck, 
  RotateCcw, 
  CreditCard,
  ChevronRight,
  Sparkles
} from "lucide-react";
import { useCartStore, calculateCartTotals } from "@/store/cart-store";
import { ProductImage } from "@/components/ProductImage";

export default function CartPage() {
  const {
    items,
    updateQuantity,
    removeItem,
    clearCart,
    isRestoring,
    hasHydrated,
  } = useCartStore();

  const {
    subtotal,
    totalQuantity,
    isFreeDeliveryQualified,
    amountToFreeDelivery,
  } = useMemo(() => calculateCartTotals(items), [items]);

  const showRestoring = isRestoring || !hasHydrated;
  const platformCharge = 10;
  const grandTotal = subtotal + platformCharge;

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl space-y-8">
      {/* Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-gray-500">
        <Link href="/" className="hover:text-sky-600 transition-colors">
          Home
        </Link>
        <ChevronRight size={13} className="text-gray-400" />
        <span className="text-gray-900 font-semibold" aria-current="page">
          Shopping Cart
        </span>
      </nav>

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight flex items-center gap-2.5">
            <ShoppingBag className="text-sky-600" size={28} />
            <span>Shopping Cart</span>
            {!showRestoring && items.length > 0 && (
              <span className="text-sm font-semibold bg-sky-100 text-sky-800 px-2.5 py-0.5 rounded-full border border-sky-200">
                {totalQuantity} {totalQuantity === 1 ? "item" : "items"}
              </span>
            )}
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Review your selected items, apply delivery thresholds, and proceed to secure checkout.
          </p>
        </div>

        {!showRestoring && items.length > 0 && (
          <button
            type="button"
            onClick={clearCart}
            className="text-xs font-semibold text-gray-500 hover:text-red-600 flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 hover:border-red-200 hover:bg-red-50 transition-colors self-start sm:self-auto"
            aria-label="Clear all items from cart"
          >
            <Trash2 size={13} />
            <span>Clear Cart</span>
          </button>
        )}
      </div>

      {/* Loading Skeleton */}
      {showRestoring ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8" data-testid="cart-loading-skeleton">
          <div className="lg:col-span-8 space-y-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="p-5 bg-white rounded-2xl border border-gray-200 animate-pulse flex gap-4"
              >
                <div className="w-24 h-24 rounded-xl bg-gray-200 shrink-0" />
                <div className="flex-1 space-y-3 py-1">
                  <div className="h-4 bg-gray-200 rounded w-2/3" />
                  <div className="h-4 bg-gray-200 rounded w-1/4" />
                  <div className="h-6 bg-gray-200 rounded w-1/3 pt-2" />
                </div>
              </div>
            ))}
          </div>
          <div className="lg:col-span-4">
            <div className="p-6 bg-white rounded-2xl border border-gray-200 animate-pulse space-y-4">
              <div className="h-5 bg-gray-200 rounded w-1/2" />
              <div className="h-4 bg-gray-200 rounded w-full" />
              <div className="h-4 bg-gray-200 rounded w-3/4" />
              <div className="h-10 bg-gray-200 rounded w-full pt-4" />
            </div>
          </div>
        </div>
      ) : items.length === 0 ? (
        /* Empty Cart State */
        <div className="bg-white rounded-3xl border border-gray-200 p-8 sm:p-14 text-center max-w-2xl mx-auto shadow-2xs space-y-6">
          <div className="w-24 h-24 rounded-full bg-sky-50 text-sky-600 flex items-center justify-center mx-auto shadow-inner">
            <ShoppingBag size={44} />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
              Your Shopping Cart is Empty
            </h2>
            <p className="text-xs sm:text-sm text-gray-600 max-w-md mx-auto leading-relaxed">
              Explore authentic Nepali handlooms, organic spices, latest electronics, and everyday grocery essentials delivered across 77 districts of Nepal.
            </p>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/catalog"
              className="w-full sm:w-auto px-6 py-3 bg-sky-500 hover:bg-sky-600 text-white font-bold text-xs sm:text-sm rounded-xl transition-colors shadow-sm flex items-center justify-center gap-2"
            >
              <span>Explore Catalog</span>
              <ArrowRight size={16} />
            </Link>
            <Link
              href="/deals"
              className="w-full sm:w-auto px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold text-xs sm:text-sm rounded-xl transition-colors flex items-center justify-center gap-2"
            >
              <Sparkles size={16} className="text-amber-500" />
              <span>Flash Deals ⚡</span>
            </Link>
          </div>

          <div className="pt-6 border-t border-gray-100 grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
            <div className="p-3 rounded-xl bg-gray-50 border border-gray-200/60">
              <span className="text-[11px] font-bold text-gray-900 block">🇳🇵 Made in Nepal</span>
              <span className="text-[11px] text-gray-500">Verified domestic artisans and zero-counterfeit policy.</span>
            </div>
            <div className="p-3 rounded-xl bg-gray-50 border border-gray-200/60">
              <span className="text-[11px] font-bold text-gray-900 block">🚚 Fast 77 Districts</span>
              <span className="text-[11px] text-gray-500">24–48h Valley, 3–5 days across all provinces.</span>
            </div>
            <div className="p-3 rounded-xl bg-gray-50 border border-gray-200/60">
              <span className="text-[11px] font-bold text-gray-900 block">🔄 7-Day Returns</span>
              <span className="text-[11px] text-gray-500">Free pickup &amp; instant reimbursement guarantee.</span>
            </div>
          </div>
        </div>
      ) : (
        /* Populated Cart Content */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Cart Items List */}
          <div className="lg:col-span-8 space-y-4">
            {/* Delivery Notice */}
            <div className="bg-sky-50/80 rounded-2xl p-4 sm:p-5 border border-sky-200/80 space-y-1">
              <div className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-sky-950">
                <Truck size={17} className="text-sky-600" />
                <span>Delivery Across Nepal</span>
              </div>
              <p className="text-xs text-slate-600">
                Delivery charge will be calculated after you select your address at checkout.
              </p>
            </div>

            {/* Cart Items List */}
            <div className="bg-white rounded-2xl border border-gray-200 divide-y divide-gray-100 overflow-hidden shadow-2xs">
              {items.map((item) => {
                const itemTotal = (Number(item.product.basePrice) || 0) * (Number(item.quantity) || 1);

                return (
                  <div
                    key={item.product.id}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4 hover:bg-gray-50/50 transition-colors"
                  >
                    {/* Product Image */}
                    <Link
                      href={`/catalog/${item.product.id}`}
                      className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl bg-gray-50 border border-gray-200/80 overflow-hidden shrink-0 relative group block"
                    >
                      <ProductImage
                        src={item.product.images?.[0] || "/product-placeholder.svg"}
                        alt={item.product.name}
                        fill
                        className="object-contain group-hover:scale-105 transition-transform"
                      />
                    </Link>

                    {/* Details */}
                    <div className="flex-1 min-w-0 space-y-1">
                      <Link
                        href={`/catalog/${item.product.id}`}
                        className="font-bold text-sm sm:text-base text-gray-900 hover:text-sky-600 transition-colors line-clamp-2 leading-snug block"
                      >
                        {item.product.name}
                      </Link>
                      <p className="text-xs text-gray-500">
                        Category: <span className="font-medium text-gray-700 capitalize">{item.product.category || "General"}</span>
                      </p>
                      <p className="text-[#F85606] font-bold text-sm sm:text-base">
                        Rs. {(Number(item.product.basePrice) || 0).toLocaleString()}
                      </p>
                    </div>

                    {/* Controls & Subtotal */}
                    <div className="w-full sm:w-auto flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-100">
                      <div className="flex items-center bg-gray-100 rounded-lg p-0.5 border border-gray-200">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.product.id, Math.max(1, item.quantity - 1))
                          }
                          className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-white rounded transition-colors"
                          aria-label={`Decrease quantity of ${item.product.name}`}
                        >
                          <Minus size={14} />
                        </button>
                        <span className="w-8 text-center text-xs font-bold text-gray-900">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.product.id, item.quantity + 1)
                          }
                          className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-white rounded transition-colors"
                          aria-label={`Increase quantity of ${item.product.name}`}
                        >
                          <Plus size={14} />
                        </button>
                      </div>

                      <div className="text-right">
                        <span className="text-xs text-gray-500 block sm:hidden">Item Total</span>
                        <span className="font-extrabold text-sm sm:text-base text-gray-900">
                          Rs. {itemTotal.toLocaleString()}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(item.product.id)}
                        className="text-xs text-red-500 hover:text-red-700 flex items-center gap-1 font-medium transition-colors"
                        aria-label={`Remove ${item.product.name} from cart`}
                      >
                        <Trash2 size={13} />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Back to Shopping Action */}
            <div className="pt-2 flex items-center justify-between">
              <Link
                href="/catalog"
                className="text-xs sm:text-sm font-semibold text-sky-700 hover:text-sky-800 flex items-center gap-1.5 hover:underline"
              >
                <ArrowLeft size={16} />
                <span>Continue Shopping in Catalog</span>
              </Link>
            </div>
          </div>

          {/* Right Column: Order Summary Card */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-2xs space-y-5 sticky top-24">
              <h2 className="text-lg font-bold text-gray-900 pb-3 border-b border-gray-100">
                Order Summary
              </h2>

              <div className="space-y-2.5 text-xs sm:text-sm text-gray-600">
                <div className="flex justify-between">
                  <span>Subtotal ({totalQuantity} items)</span>
                  <span className="font-semibold text-gray-900">
                    Rs. {subtotal.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Platform Charge</span>
                  <span className="font-semibold text-gray-900">
                    Rs. {platformCharge}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span>Estimated Delivery</span>
                  <span className="font-semibold text-slate-500 text-xs">
                    Calculated at checkout
                  </span>
                </div>
                <p className="text-[11px] text-gray-400">
                  Delivery charge will be calculated after you select your address at checkout.
                </p>

                <div className="pt-4 border-t border-gray-200 flex justify-between items-baseline">
                  <div>
                    <span className="font-bold text-base text-gray-900 block">Total Amount</span>
                    <span className="text-[10px] text-gray-500">VAT &amp; taxes included</span>
                  </div>
                  <span className="text-2xl font-extrabold text-[#F85606]">
                    Rs. {grandTotal.toLocaleString()}
                  </span>
                </div>
              </div>

              <Link
                href="/checkout"
                className="w-full py-3.5 btn-primary-orange rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-md transition-all text-center"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight size={18} />
              </Link>

              <div className="pt-4 border-t border-gray-100 space-y-2.5 text-xs text-gray-500">
                <div className="flex items-center gap-2">
                  <ShieldCheck size={16} className="text-emerald-600 shrink-0" />
                  <span>100% Genuine Guarantee &amp; Secure Billing</span>
                </div>
                <div className="flex items-center gap-2">
                  <RotateCcw size={16} className="text-amber-600 shrink-0" />
                  <span>7-Day Return Policy on Eligible Items</span>
                </div>
                <div className="flex items-center gap-2">
                  <CreditCard size={16} className="text-sky-600 shrink-0" />
                  <span>Cash on Delivery, eSewa, Khalti &amp; Fonepay QR</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
