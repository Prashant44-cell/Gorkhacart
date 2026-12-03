"use client";

import { Product } from "@gorkhakart/shared";
import { useCartStore } from "@/store/cart-store";
import { ShoppingCart, Zap, Check } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";

interface AddToCartButtonProps {
  product: Product;
}

export function AddToCartButton({ product }: AddToCartButtonProps) {
  const { addItem } = useCartStore();
  const router = useRouter();
  const [isAdded, setIsAdded] = useState(false);

  const handleAddToCart = () => {
    addItem(product);
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 2000);
  };

  const handleBuyNow = () => {
    addItem(product);
    router.push("/checkout");
  };

  const isOutOfStock = !product.isActive || product.totalStock === 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-3 w-full">
      {/* Buy Now CTA */}
      <button
        onClick={handleBuyNow}
        disabled={isOutOfStock}
        className={clsx(
          "flex-1 w-full py-3.5 px-6 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all",
          isOutOfStock
            ? "bg-surface-secondary text-text-muted border border-border-default cursor-not-allowed shadow-none"
            : "btn-primary-orange shadow-md hover:shadow-lg"
        )}
      >
        <Zap size={18} className="fill-current" aria-hidden="true" />
        <span>Buy Now</span>
      </button>

      {/* Add to Cart Secondary CTA */}
      <button
        onClick={handleAddToCart}
        disabled={isOutOfStock}
        className={clsx(
          "flex-1 w-full py-3.5 px-6 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all border",
          isOutOfStock
            ? "bg-surface-secondary border-border-default text-text-muted cursor-not-allowed"
            : isAdded
              ? "bg-surface-success-soft border-accent-success text-text-success active:scale-[0.98]"
              : "bg-surface-primary hover:bg-surface-accent-soft border-accent-primary text-text-accent active:scale-[0.98]"
        )}
      >
        {isAdded ? (
          <>
            <Check size={18} aria-hidden="true" />
            <span>Added to Cart!</span>
          </>
        ) : (
          <>
            <ShoppingCart size={18} aria-hidden="true" />
            <span>{isOutOfStock ? "Sold Out" : "Add to Cart"}</span>
          </>
        )}
      </button>
    </div>
  );
}
