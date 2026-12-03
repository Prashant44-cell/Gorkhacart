"use client";

import { useMemo } from "react";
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

  const imageUrl = useMemo(() => {
    if (Array.isArray(product.productImages) && product.productImages.length > 0) {
      const sorted = [...product.productImages].sort((a, b) => {
        if (a.isPrimary && !b.isPrimary) return -1;
        if (!a.isPrimary && b.isPrimary) return 1;
        return (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
      });
      if (sorted[0]?.url) return sorted[0].url;
    }
    if (Array.isArray(product.images) && product.images.length > 0 && product.images[0]) {
      return product.images[0];
    }
    return "/product-placeholder.svg";
  }, [product.productImages, product.images]);

  return (
    <div className="product-card-exclusive min-w-0 flex flex-col group relative overflow-hidden">
      {/* Crisp High-Res Product Image Box fitting exact 1:1 Card Size */}
      <Link
        href={`/catalog/${product.slug || product.id}`}
        className="product-image-container block relative w-full aspect-square overflow-hidden bg-surface-primary border-b border-border-subtle"
      >
        <Image
          src={imageUrl}
          alt={product.productImages?.[0]?.altText || product.name}
          fill
          quality={95}
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 420px"
          className="product-image-zoom object-cover w-full h-full"
        />

        {/* Category & Low Stock Badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1 items-start z-10">
          {product.category && (
            <span className="px-2 py-0.5 text-[10px] font-medium bg-surface-info-soft text-text-info border border-border-default rounded-md shadow-2xs">
              {product.category}
            </span>
          )}
        </div>

        {product.totalStock < 10 && product.totalStock > 0 && (
          <div className="absolute bottom-2.5 left-2.5 right-2.5 bg-surface-warning-soft text-text-warning border border-border-default text-[10px] font-medium py-1 px-2 rounded-md text-center shadow-2xs">
            Only {product.totalStock} left in stock
          </div>
        )}
      </Link>

      {/* Product Details */}
      <div className="p-3.5 sm:p-4 flex flex-col flex-1 bg-surface-primary">
        <div className="flex items-center justify-between text-[11px] text-text-muted mb-1">
          <span className="font-medium text-text-secondary truncate max-w-[160px]">
            {product.brand || "Gorkhacart"}
          </span>
        </div>

        <Link href={`/catalog/${product.slug || product.id}`}>
          <h3 className="text-xs md:text-sm font-medium text-text-primary hover:text-text-info transition-colors duration-150 line-clamp-2 min-h-[2.5em] leading-snug mb-2">
            {product.name}
          </h3>
        </Link>

        {/* Price Lockup */}
        <div className="space-y-0.5 mb-3 mt-auto">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="text-base md:text-lg font-semibold text-text-accent">
              Rs. {Math.round(product.basePrice).toLocaleString()}
            </span>
            {product.compareAtPrice && product.compareAtPrice > product.basePrice && (
              <span className="text-xs text-text-muted line-through">
                Rs. {Math.round(product.compareAtPrice).toLocaleString()}
              </span>
            )}
          </div>
        </div>

        {/* Add to Cart CTA */}
        <button
          onClick={() => addItem(product)}
          disabled={!product.isActive || product.totalStock === 0}
          className="btn-primary-orange w-full py-2.5 px-3 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 shadow-2xs disabled:bg-surface-secondary disabled:text-text-muted disabled:cursor-not-allowed"
          aria-label={`Add ${product.name} to Cart`}
        >
          <ShoppingCart size={14} />
          <span>{product.totalStock === 0 ? "Out of Stock" : "Add to Cart"}</span>
        </button>
      </div>
    </div>
  );
}
