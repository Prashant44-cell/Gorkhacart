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
          "flex-1 w-full py-3.5 px-6 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-md",
          isOutOfStock
            ? "bg-gray-200 text-gray-400 cursor-not-allowed shadow-none"
            : "bg-[#F85606] hover:bg-[#e04e05] active:scale-[0.98] text-white shadow-md hover:shadow-lg transition-all"
        )}
      >
        <Zap size={18} className="fill-current" />
        <span>Buy Now</span>
      </button>

      {/* Add to Cart Secondary CTA */}
      <button
        onClick={handleAddToCart}
        disabled={isOutOfStock}
        className={clsx(
          "flex-1 w-full py-3.5 px-6 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all border",
          isOutOfStock
            ? "border-gray-200 text-gray-400 cursor-not-allowed"
            : isAdded
            ? "bg-emerald-50 border-emerald-500 text-emerald-700 active:scale-[0.98]"
            : "bg-white hover:bg-orange-50 border-[#F85606] text-[#F85606] active:scale-[0.98]"
        )}
      >
        {isAdded ? (
          <>
            <Check size={18} />
            <span>Added to Cart!</span>
          </>
        ) : (
          <>
            <ShoppingCart size={18} />
            <span>{isOutOfStock ? "Sold Out" : "Add to Cart"}</span>
          </>
        )}
      </button>
    </div>
  );
}
