"use client";

import { useMemo } from "react";
import { useCartStore, calculateCartTotals } from "@/store/cart-store";
import { ShoppingCart } from "lucide-react";

export function CartIcon() {
  const { items, isRestoring, hasHydrated, toggleDrawer } = useCartStore();

  const { totalQuantity } = useMemo(() => calculateCartTotals(items), [items]);

  return (
    <button
      onClick={() => toggleDrawer(true)}
      className="text-text-secondary hover:text-white transition-colors relative"
      aria-label="Open Cart"
    >
      <ShoppingCart size={20} />
      {!isRestoring && hasHydrated && totalQuantity > 0 && (
        <span className="absolute -top-2 -right-2 bg-brand-500 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center shadow-[0_0_10px_rgba(99,102,241,0.6)]">
          {totalQuantity > 99 ? "99+" : totalQuantity}
        </span>
      )}
    </button>
  );
}
