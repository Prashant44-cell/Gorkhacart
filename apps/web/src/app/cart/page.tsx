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
import {
  useCartStore,
  calculateCartTotals,
  getCartLineKey,
  getCartLineUnitPrice,
  isCartItemUnavailable,
} from "@/store/cart-store";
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
  const unavailableItems = items.filter(isCartItemUnavailable);
  const hasUnavailableItems = unavailableItems.length > 0;
  const platformCharge = 10;
  const grandTotal = subtotal + platformCharge;

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl space-y-8">
      {/* Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-text-secondary">
        <Link href="/" className="hover:text-text-info transition-colors">
          Home
        </Link>
        <ChevronRight size={13} className="text-text-muted" />
        <span className="text-text-primary font-semibold" aria-current="page">
          Shopping Cart
        </span>
      </nav>

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border-default">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-text-primary tracking-tight flex items-center gap-2.5">
            <ShoppingBag className="text-text-info" size={28} />
            <span>Shopping Cart</span>
            {!showRestoring && items.length > 0 && (
              <span className="text-sm font-semibold bg-surface-info-soft text-text-info px-2.5 py-0.5 rounded-full border border-border-default">
                {totalQuantity} {totalQuantity === 1 ? "item" : "items"}
              </span>
            )}
          </h1>
          <p className="text-xs sm:text-sm text-text-secondary mt-1">
            Review your selected items, apply delivery thresholds, and proceed to secure checkout.
          </p>
        </div>

        {!showRestoring && items.length > 0 && (
          <button
            type="button"
            onClick={clearCart}
            className="text-xs font-semibold text-text-secondary hover:text-text-danger flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border-default hover:bg-surface-danger-soft transition-colors self-start sm:self-auto"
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
                className="p-5 bg-surface-primary rounded-2xl border border-border-default animate-pulse flex gap-4"
              >
                <div className="w-24 h-24 rounded-xl bg-surface-secondary shrink-0" />
                <div className="flex-1 space-y-3 py-1">
                  <div className="h-4 bg-surface-secondary rounded w-2/3" />
                  <div className="h-4 bg-surface-secondary rounded w-1/4" />
                  <div className="h-6 bg-surface-secondary rounded w-1/3 pt-2" />
                </div>
              </div>
            ))}
          </div>
          <div className="lg:col-span-4">
            <div className="p-6 bg-surface-primary rounded-2xl border border-border-default animate-pulse space-y-4">
              <div className="h-5 bg-surface-secondary rounded w-1/2" />
              <div className="h-4 bg-surface-secondary rounded w-full" />
              <div className="h-4 bg-surface-secondary rounded w-3/4" />
              <div className="h-10 bg-surface-secondary rounded w-full pt-4" />
            </div>
          </div>
        </div>
      ) : items.length === 0 ? (
        /* Empty Cart State */
        <div className="bg-surface-primary rounded-3xl border border-border-default p-8 sm:p-14 text-center max-w-2xl mx-auto shadow-2xs space-y-6">
          <div className="w-24 h-24 rounded-full bg-surface-info-soft text-text-info border border-border-default flex items-center justify-center mx-auto shadow-inner">
            <ShoppingBag size={44} />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl sm:text-2xl font-bold text-text-primary">
              Your Shopping Cart is Empty
            </h2>
            <p className="text-xs sm:text-sm text-text-secondary max-w-md mx-auto leading-relaxed">
              Explore authentic Nepali handlooms, organic spices, latest electronics, and everyday grocery essentials delivered across 77 districts of Nepal.
            </p>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/catalog"
              className="w-full sm:w-auto px-6 py-3 btn-primary-orange font-bold text-xs sm:text-sm rounded-xl transition-colors shadow-sm flex items-center justify-center gap-2"
            >
              <span>Explore Catalog</span>
              <ArrowRight size={16} />
            </Link>
            <Link
              href="/deals"
              className="w-full sm:w-auto px-6 py-3 bg-surface-secondary border border-border-default hover:bg-surface-elevated text-text-primary font-bold text-xs sm:text-sm rounded-xl transition-colors flex items-center justify-center gap-2"
            >
              <Sparkles size={16} className="text-text-warning" />
              <span>Flash Deals ⚡</span>
            </Link>
          </div>

          <div className="pt-6 border-t border-border-subtle grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
            <div className="p-3 rounded-xl bg-surface-secondary border border-border-default">
              <span className="text-[11px] font-bold text-text-primary block">🇳🇵 Made in Nepal</span>
              <span className="text-[11px] text-text-secondary">Verified domestic artisans and zero-counterfeit policy.</span>
            </div>
            <div className="p-3 rounded-xl bg-surface-secondary border border-border-default">
              <span className="text-[11px] font-bold text-text-primary block">🚚 Fast 77 Districts</span>
              <span className="text-[11px] text-text-secondary">24–48h Valley, 3–5 days across all provinces.</span>
            </div>
            <div className="p-3 rounded-xl bg-surface-secondary border border-border-default">
              <span className="text-[11px] font-bold text-text-primary block">🔄 7-Day Returns</span>
              <span className="text-[11px] text-text-secondary">Free pickup &amp; instant reimbursement guarantee.</span>
            </div>
          </div>
        </div>
      ) : (
        /* Populated Cart Content */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Cart Items List */}
          <div className="lg:col-span-8 space-y-4">
            {/* Delivery Notice */}
            <div className="bg-surface-info-soft rounded-2xl p-4 sm:p-5 border border-border-default space-y-1">
              <div className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-text-primary">
                <Truck size={17} className="text-text-info" />
                <span>Delivery Across Nepal</span>
              </div>
              <p className="text-xs text-text-secondary">
                Delivery charge will be calculated after you select your address at checkout.
              </p>
            </div>

            {/* Cart Items List */}
            <div className="bg-surface-primary rounded-2xl border border-border-default divide-y divide-border-subtle overflow-hidden shadow-2xs">
              {items.map((item) => {
                const lineKey = getCartLineKey(item);
                const unitPrice = getCartLineUnitPrice(item);
                const itemTotal = unitPrice * (Number(item.quantity) || 1);

                return (
                  <div
                    key={lineKey}
                    className={`p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4 transition-colors ${
                      isCartItemUnavailable(item) ? "bg-surface-warning-soft" : "hover:bg-surface-secondary"
                    }`}
                  >
                    {/* Product Image */}
                    <Link
                      href={`/catalog/${item.product.id}`}
                      className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl bg-surface-secondary border border-border-default overflow-hidden shrink-0 relative group block"
                    >
                      <ProductImage
                        src={item.selectedVariant?.imageUrl || item.product.images?.[0] || "/product-placeholder.svg"}
                        alt={item.product.name}
                        fill
                        className="object-contain group-hover:scale-105 transition-transform"
                      />
                    </Link>

                    {/* Details */}
                    <div className="flex-1 min-w-0 space-y-1">
                      <Link
                        href={`/catalog/${item.product.id}`}
                        className="font-bold text-sm sm:text-base text-text-primary hover:text-text-info transition-colors line-clamp-2 leading-snug block"
                      >
                        {item.product.name}
                      </Link>
                      {item.selectedVariant && (
                        <p className="text-xs text-text-secondary">
                          Variant: <span className="font-semibold text-text-primary">{item.selectedVariant.name}</span>{" "}
                          (<span className="font-mono">{item.sku || item.selectedVariant.sku}</span>)
                        </p>
                      )}
                      <p className="text-xs text-text-secondary">
                        Category: <span className="font-medium text-text-primary capitalize">{item.product.category || "General"}</span>
                      </p>
                      <p className="text-text-accent font-bold text-sm sm:text-base">
                        Rs. {unitPrice.toLocaleString()}
                      </p>
                      {isCartItemUnavailable(item) && (
                        <p className="text-xs font-bold text-text-warning mt-1" role="status">
                          This product is no longer available. Remove it to continue.
                        </p>
                      )}
                    </div>

                    {/* Controls & Subtotal */}
                    <div className="w-full sm:w-auto flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-border-subtle">
                      <div className="flex items-center bg-surface-secondary rounded-lg p-0.5 border border-border-default">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(lineKey, Math.max(1, item.quantity - 1), item.variantId)
                          }
                          disabled={isCartItemUnavailable(item)}
                          className="p-1.5 text-text-secondary hover:text-text-primary hover:bg-surface-elevated rounded transition-colors"
                          aria-label={`Decrease quantity of ${item.product.name}`}
                        >
                          <Minus size={14} />
                        </button>
                        <span className="w-8 text-center text-xs font-bold text-text-primary">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(lineKey, item.quantity + 1, item.variantId)
                          }
                          disabled={isCartItemUnavailable(item)}
                          className="p-1.5 text-text-secondary hover:text-text-primary hover:bg-surface-elevated rounded transition-colors"
                          aria-label={`Increase quantity of ${item.product.name}`}
                        >
                          <Plus size={14} />
                        </button>
                      </div>

                      <div className="text-right">
                        <span className="text-xs text-text-secondary block sm:hidden">Item Total</span>
                        <span className="font-extrabold text-sm sm:text-base text-text-primary">
                          Rs. {itemTotal.toLocaleString()}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(lineKey, item.variantId)}
                        className="text-xs text-text-danger hover:underline flex items-center gap-1 font-medium transition-colors"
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
                className="text-xs sm:text-sm font-semibold text-text-info hover:underline flex items-center gap-1.5 hover:underline"
              >
                <ArrowLeft size={16} />
                <span>Continue Shopping in Catalog</span>
              </Link>
            </div>
          </div>

          {/* Right Column: Order Summary Card */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-surface-primary rounded-2xl border border-border-default p-6 shadow-2xs space-y-5 sticky top-24">
              <h2 className="text-lg font-bold text-text-primary pb-3 border-b border-border-subtle">
                Order Summary
              </h2>

              <div className="space-y-2.5 text-xs sm:text-sm text-text-secondary">
                <div className="flex justify-between">
                  <span>Subtotal ({totalQuantity} items)</span>
                  <span className="font-semibold text-text-primary">
                    Rs. {subtotal.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Platform Charge</span>
                  <span className="font-semibold text-text-primary">
                    Rs. {platformCharge}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span>Estimated Delivery</span>
                  <span className="font-semibold text-text-secondary text-xs">
                    Calculated at checkout
                  </span>
                </div>
                <p className="text-[11px] text-text-muted">
                  Delivery charge will be calculated after you select your address at checkout.
                </p>

                <div className="pt-4 border-t border-border-default flex justify-between items-baseline">
                  <div>
                    <span className="font-bold text-base text-text-primary block">Total Amount</span>
                    <span className="text-[10px] text-text-secondary">VAT &amp; taxes included</span>
                  </div>
                  <span className="text-2xl font-extrabold text-text-accent">
                    Rs. {grandTotal.toLocaleString()}
                  </span>
                </div>
              </div>

              <Link
                href="/checkout"
                aria-disabled={hasUnavailableItems}
                onClick={(event) => {
                  if (hasUnavailableItems) event.preventDefault();
                }}
                className={`w-full py-3.5 btn-primary-orange rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-md transition-all text-center ${
                  hasUnavailableItems ? "opacity-50 cursor-not-allowed" : ""
                }`}
              >
                <span>Proceed to Checkout</span>
                <ArrowRight size={18} />
              </Link>

              {hasUnavailableItems && (
                <p className="text-xs font-semibold text-text-warning bg-surface-warning-soft border border-border-default rounded-lg p-2" role="alert">
                  Remove unavailable products before proceeding to checkout.
                </p>
              )}

              <div className="pt-4 border-t border-border-subtle space-y-2.5 text-xs text-text-secondary">
                <div className="flex items-center gap-2">
                  <ShieldCheck size={16} className="text-text-success shrink-0" />
                  <span>100% Genuine Guarantee &amp; Secure Billing</span>
                </div>
                <div className="flex items-center gap-2">
                  <RotateCcw size={16} className="text-text-warning shrink-0" />
                  <span>7-Day Return Policy on Eligible Items</span>
                </div>
                <div className="flex items-center gap-2">
                  <CreditCard size={16} className="text-text-info shrink-0" />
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
