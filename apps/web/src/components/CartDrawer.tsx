"use client";

import { useMemo } from "react";
import {
  useCartStore,
  calculateCartTotals,
  getCartLineKey,
  getCartLineUnitPrice,
  isCartItemUnavailable,
} from "@/store/cart-store";
import { X, Minus, Plus, Trash2, ArrowRight, ShoppingBag } from "lucide-react";
import clsx from "clsx";
import { ProductImage as Image } from "@/components/ProductImage";
import { useRouter } from "next/navigation";

export function CartDrawer() {
  const {
    isDrawerOpen,
    toggleDrawer,
    items,
    updateQuantity,
    removeItem,
    isRestoring,
    hasHydrated,
  } = useCartStore();
  const router = useRouter();

  const {
    subtotal,
    totalQuantity: totalItems,
    isFreeDeliveryQualified,
    amountToFreeDelivery,
  } = useMemo(() => calculateCartTotals(items), [items]);

  const handleCheckout = () => {
    toggleDrawer(false);
    router.push("/checkout");
  };

  const showRestoring = isRestoring || !hasHydrated;
  const hasUnavailableItems = items.some(isCartItemUnavailable);

  return (
    <>
      {/* Backdrop */}
      <div
        className={clsx(
          "fixed inset-0 bg-[var(--surface-overlay)] backdrop-blur-xs z-[60] transition-opacity duration-300",
          isDrawerOpen ? "opacity-100 visible" : "opacity-0 invisible"
        )}
        onClick={() => toggleDrawer(false)}
      />

      {/* Drawer */}
      <div
        className={clsx(
          "fixed top-0 right-0 h-full w-full sm:w-[420px] bg-surface-primary z-[70] shadow-2xl flex flex-col transform transition-transform duration-300 ease-out border-l border-border-default",
          isDrawerOpen ? "translate-x-0" : "translate-x-full"
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-border-default bg-surface-secondary">
          <div className="flex items-center gap-2">
            <ShoppingBag size={20} className="text-text-info" />
            <h2 className="text-lg font-bold text-text-primary">
              Shopping Cart ({totalItems})
            </h2>
          </div>
          <button
            onClick={() => toggleDrawer(false)}
            className="p-1.5 text-text-muted hover:text-text-primary rounded-full hover:bg-surface-elevated transition-colors"
            aria-label="Close Cart"
          >
            <X size={20} />
          </button>
        </div>

        {/* Nepal Delivery Notice */}
        <div className="bg-surface-info-soft px-5 py-2.5 border-b border-border-default text-xs text-text-primary flex items-center justify-between">
          <span>🚚 Delivery Across Nepal</span>
          <span className="font-medium text-text-info">
            {showRestoring ? (
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-accent-info animate-pulse" />
                <span>Checking cart...</span>
              </span>
            ) : (
              "Calculated at checkout"
            )}
          </span>
        </div>

        {/* Cart Item List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {showRestoring ? (
            <div className="space-y-4" data-testid="cart-loading-skeleton">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="flex gap-3.5 p-3.5 rounded-xl border border-border-subtle bg-surface-secondary animate-pulse"
                >
                  <div className="w-20 h-20 rounded-lg bg-surface-elevated" />
                  <div className="flex-1 space-y-2 py-1">
                    <div className="h-4 bg-surface-elevated rounded w-3/4" />
                    <div className="h-4 bg-surface-elevated rounded w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center space-y-4 py-12">
              <div className="w-20 h-20 rounded-full bg-surface-info-soft text-text-info border border-border-default flex items-center justify-center">
                <ShoppingBag size={32} />
              </div>
              <div>
                <p className="font-bold text-text-primary text-base">Your Cart is Empty</p>
                <p className="text-xs text-text-secondary mt-1 max-w-[240px]">
                  Explore best deals, tech gadgets, and authentic Nepali products!
                </p>
              </div>
              <button
                onClick={() => toggleDrawer(false)}
                className="px-6 py-2.5 rounded-lg btn-primary-orange text-xs font-bold shadow-2xs"
              >
                Start Shopping Deals
              </button>
            </div>
          ) : (
            items.map((item) => {
              const lineKey = getCartLineKey(item);
              const unitPrice = getCartLineUnitPrice(item);
              return (
              <div
                key={lineKey}
                className={clsx(
                  "flex gap-3.5 p-3.5 rounded-xl border bg-surface-primary transition-colors",
                  isCartItemUnavailable(item)
                    ? "border-accent-warning bg-surface-warning-soft"
                    : "border-border-default hover:border-accent-info"
                )}
              >
                <div className="w-20 h-20 rounded-lg bg-surface-secondary overflow-hidden shrink-0 border border-border-subtle relative">
                  <Image
                    src={item.selectedVariant?.imageUrl || item.product.images?.[0] || "/product-placeholder.svg"}
                    alt={item.product.name}
                    fill
                    className="object-contain"
                  />
                </div>
                <div className="flex-1 flex flex-col justify-between min-w-0">
                  <div>
                    <h3 className="font-medium text-xs text-text-primary line-clamp-2 leading-tight">
                      {item.product.name}
                    </h3>
                    {item.selectedVariant && (
                      <p className="text-[11px] text-text-secondary mt-0.5 truncate">
                        {item.selectedVariant.name} · <span className="font-mono">{item.sku || item.selectedVariant.sku}</span>
                      </p>
                    )}
                    <p className="text-text-accent font-bold mt-1 text-sm">
                      Rs. {unitPrice.toLocaleString()}
                    </p>
                    {isCartItemUnavailable(item) && (
                      <p className="text-xs font-bold text-text-warning mt-1" role="status">
                        This product is no longer available. Remove it to continue.
                      </p>
                    )}
                  </div>
                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-border-subtle">
                    <div className="flex items-center bg-surface-secondary rounded-lg p-0.5 border border-border-default">
                      <button
                        onClick={() =>
                          updateQuantity(lineKey, Math.max(1, item.quantity - 1), item.variantId)
                        }
                        disabled={isCartItemUnavailable(item)}
                        className="p-1 text-text-secondary hover:text-text-primary transition-colors"
                        aria-label="Decrease quantity"
                      >
                        <Minus size={13} />
                      </button>
                      <span className="w-7 text-center text-xs font-bold text-text-primary">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() =>
                          updateQuantity(lineKey, item.quantity + 1, item.variantId)
                        }
                        disabled={isCartItemUnavailable(item)}
                        className="p-1 text-text-secondary hover:text-text-primary transition-colors"
                        aria-label="Increase quantity"
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                    <button
                      onClick={() => removeItem(lineKey, item.variantId)}
                      className="text-xs text-text-danger hover:underline flex items-center gap-1 font-medium transition-colors"
                      aria-label="Remove item"
                    >
                      <Trash2 size={13} />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              </div>
              );
            })
          )}
        </div>

        {/* Footer Checkout Summary */}
        {!showRestoring && items.length > 0 && (
          <div className="p-5 border-t border-border-default bg-surface-secondary space-y-4">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-text-secondary">
                <span>Subtotal ({totalItems} items)</span>
                <span className="font-semibold text-text-primary">
                  Rs. {subtotal.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between text-text-secondary">
                <span>Platform Charge</span>
                <span className="font-semibold text-text-primary">Rs. 10</span>
              </div>
              <div className="flex justify-between text-text-secondary">
                <span>Delivery Charge</span>
                <span className="text-text-secondary font-medium text-xs">
                  Calculated at checkout
                </span>
              </div>
              <div className="flex justify-between items-baseline pt-2 border-t border-border-default text-sm font-bold text-text-primary">
                <div>
                  <span>Total Amount</span>
                  <span className="block text-[11px] font-normal text-text-muted">
                    Excludes delivery until address selected
                  </span>
                </div>
                <span className="text-xl text-text-accent">
                  Rs. {(subtotal + 10).toLocaleString()}
                </span>
              </div>
            </div>

            {hasUnavailableItems && (
              <p className="text-xs font-semibold text-text-warning bg-surface-warning-soft border border-border-default rounded-lg p-2" role="alert">
                Remove unavailable products before proceeding to checkout.
              </p>
            )}
            <button
              onClick={handleCheckout}
              disabled={hasUnavailableItems}
              className="w-full py-3.5 btn-primary-orange rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight size={18} />
            </button>
          </div>
        )}
      </div>
    </>
  );
}
