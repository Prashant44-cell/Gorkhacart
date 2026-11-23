"use client";

import { Product } from "@gorkhakart/shared";
import { useCartStore } from "@/store/cart-store";
import { ShoppingCart } from "lucide-react";
import { ProductImage as Image } from "@/components/ProductImage";
import Link from "next/link";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const addItem = useCartStore((state) => state.addItem);

  const imageUrl =
    product.images && product.images.length > 0
      ? product.images[0]
      : "/product-placeholder.svg";

  return (
    <div className="product-card-exclusive min-w-0 flex flex-col group relative overflow-hidden">
      {/* Product Image Box with Exclusive Glow & Zoom */}
      <Link href={`/catalog/${product.id}`} className="product-image-container block relative w-full pt-[100%] overflow-hidden bg-gray-50">
        <Image
          src={imageUrl}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
          className="product-image-zoom object-contain"
        />
        
        {/* Discount & Stock Badges */}
        <div className="absolute top-2 left-2 flex flex-col gap-1 items-start z-10">
          {product.category && (
            <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-gray-900/80 text-white rounded backdrop-blur-xs">
              {product.category}
            </span>
          )}
        </div>

        {product.totalStock < 10 && product.totalStock > 0 && (
          <div className="absolute bottom-2 left-2 right-2 bg-amber-500/95 text-white text-[10px] font-bold py-0.5 px-2 rounded text-center backdrop-blur-xs shadow-xs">
            Only {product.totalStock} left in stock
          </div>
        )}
      </Link>
      
        {/* Product Details */}
        <div className="p-3.5 flex flex-col flex-1">
          {/* Brand Attribution */}
          <div className="flex items-center justify-between text-[10px] text-gray-500 mb-1">
            <span className="font-semibold text-gray-600 truncate max-w-[150px]">
              🏬 {product.brand || "Gorkhacart"}
            </span>
          </div>

          <Link href={`/catalog/${product.id}`}>
            <h3 className="text-xs md:text-sm font-medium text-gray-800 hover:text-[#2997E8] transition-colors duration-150 line-clamp-2 min-h-[2.5em] leading-tight mb-1.5">
              {product.name}
            </h3>
          </Link>
          
          {/* Nepali Price Lockup */}
          <div className="space-y-0.5 mb-2 mt-auto">
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="text-base md:text-lg font-bold text-[#F85606]">
                Rs. {Math.round(product.basePrice).toLocaleString()}
              </span>
            </div>
          </div>


        {/* Add to Cart CTA with Orange Purchase Action Token */}
        <button
          onClick={() => addItem(product)}
          disabled={!product.isActive || product.totalStock === 0}
          className="btn-primary-orange w-full py-2 px-3 rounded-md text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed"
          aria-label={`Add ${product.name} to Cart`}
        >
          <ShoppingCart size={14} />
          <span>{product.totalStock === 0 ? "Out of Stock" : "Add to Cart"}</span>
        </button>
      </div>
    </div>
  );
}
