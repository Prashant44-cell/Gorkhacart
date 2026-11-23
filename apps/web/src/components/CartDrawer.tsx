"use client";

import { useMemo } from "react";
import { useCartStore, calculateCartTotals } from "@/store/cart-store";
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

  return (
    <>
      {/* Backdrop */}
      <div
        className={clsx(
          "fixed inset-0 bg-black/60 backdrop-blur-xs z-[60] transition-opacity duration-300",
          isDrawerOpen ? "opacity-100 visible" : "opacity-0 invisible"
        )}
        onClick={() => toggleDrawer(false)}
      />

      {/* Drawer */}
      <div
        className={clsx(
          "fixed top-0 right-0 h-full w-full sm:w-[420px] bg-white z-[70] shadow-2xl flex flex-col transform transition-transform duration-300 ease-out border-l border-gray-200",
          isDrawerOpen ? "translate-x-0" : "translate-x-full"
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-gray-200 bg-gray-50">
          <div className="flex items-center gap-2">
            <ShoppingBag size={20} className="text-sky-600" />
            <h2 className="text-lg font-bold text-gray-900">
              Shopping Cart ({totalItems})
            </h2>
          </div>
          <button
            onClick={() => toggleDrawer(false)}
            className="p-1.5 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-200 transition-colors"
            aria-label="Close Cart"
          >
            <X size={20} />
          </button>
        </div>

        {/* Nepal Delivery Notice */}
        <div className="bg-sky-50 px-5 py-2.5 border-b border-sky-100 text-xs text-sky-950 flex items-center justify-between">
          <span>🚚 Delivery Across Nepal</span>
          <span className="font-medium text-sky-700">
            {showRestoring ? (
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-sky-400 animate-pulse" />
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
                  className="flex gap-3.5 p-3.5 rounded-xl border border-gray-100 bg-gray-50/50 animate-pulse"
                >
                  <div className="w-20 h-20 rounded-lg bg-gray-200" />
                  <div className="flex-1 space-y-2 py-1">
                    <div className="h-4 bg-gray-200 rounded w-3/4" />
                    <div className="h-4 bg-gray-200 rounded w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center space-y-4 py-12">
              <div className="w-20 h-20 rounded-full bg-sky-50 text-sky-600 flex items-center justify-center">
                <ShoppingBag size={32} />
              </div>
              <div>
                <p className="font-bold text-gray-900 text-base">Your Cart is Empty</p>
                <p className="text-xs text-gray-500 mt-1 max-w-[240px]">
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
            items.map((item) => (
              <div
                key={item.product.id}
                className="flex gap-3.5 p-3.5 rounded-xl border border-gray-200 bg-white hover:border-gray-300 transition-colors"
              >
                <div className="w-20 h-20 rounded-lg bg-gray-50 overflow-hidden shrink-0 border border-gray-100 relative">
                  <Image
                    src={item.product.images?.[0] || "/product-placeholder.svg"}
                    alt={item.product.name}
                    fill
                    className="object-contain"
                  />
                </div>
                <div className="flex-1 flex flex-col justify-between min-w-0">
                  <div>
                    <h3 className="font-medium text-xs text-gray-800 line-clamp-2 leading-tight">
                      {item.product.name}
                    </h3>
                    <p className="text-[#F85606] font-bold mt-1 text-sm">
                      Rs. {item.product.basePrice.toLocaleString()}
                    </p>
                  </div>
                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-100">
                    <div className="flex items-center bg-gray-100 rounded-lg p-0.5 border border-gray-200">
                      <button
                        onClick={() =>
                          updateQuantity(item.product.id, Math.max(1, item.quantity - 1))
                        }
                        className="p-1 text-gray-600 hover:text-black transition-colors"
                        aria-label="Decrease quantity"
                      >
                        <Minus size={13} />
                      </button>
                      <span className="w-7 text-center text-xs font-bold text-gray-800">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() =>
                          updateQuantity(item.product.id, item.quantity + 1)
                        }
                        className="p-1 text-gray-600 hover:text-black transition-colors"
                        aria-label="Increase quantity"
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                    <button
                      onClick={() => removeItem(item.product.id)}
                      className="text-xs text-red-500 hover:text-red-700 flex items-center gap-1 font-medium transition-colors"
                      aria-label="Remove item"
                    >
                      <Trash2 size={13} />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Checkout Summary */}
        {!showRestoring && items.length > 0 && (
          <div className="p-5 border-t border-gray-200 bg-gray-50 space-y-4">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal ({totalItems} items)</span>
                <span className="font-semibold text-gray-900">
                  Rs. {subtotal.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Platform Charge</span>
                <span className="font-semibold text-gray-900">Rs. 10</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Delivery Charge</span>
                <span className="text-slate-500 font-medium text-xs">
                  Calculated at checkout
                </span>
              </div>
              <div className="flex justify-between items-baseline pt-2 border-t border-gray-200 text-sm font-bold text-gray-900">
                <div>
                  <span>Total Amount</span>
                  <span className="block text-[10px] font-normal text-gray-400">
                    Excludes delivery until address selected
                  </span>
                </div>
                <span className="text-xl text-[#F85606]">
                  Rs. {(subtotal + 10).toLocaleString()}
                </span>
              </div>
            </div>

            <button
              onClick={handleCheckout}
              className="w-full py-3.5 btn-primary-orange rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-md"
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
