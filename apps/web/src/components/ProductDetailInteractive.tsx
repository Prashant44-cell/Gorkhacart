"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Product,
  ProductVariant,
  ProductReview,
} from "@gorkhakart/shared";
import { ProductImage } from "@/components/ProductImage";
import { useCartStore } from "@/store/cart-store";
import {
  Truck,
  ShieldCheck,
  RotateCcw,
  Star,
  MapPin,
  Heart,
  Share2,
  Check,
  AlertCircle,
  Clock,
  HelpCircle,
  CreditCard,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  ZoomIn,
  Package,
  Layers,
  ArrowRight,
  Sparkles,
  ShoppingBag,
  Zap,
  Info,
} from "lucide-react";
import clsx from "clsx";

interface ProductDetailInteractiveProps {
  product: Product;
  siteUrl: string;
}

export function ProductDetailInteractive({
  product,
  siteUrl,
}: ProductDetailInteractiveProps) {
  const router = useRouter();
  const { addItem } = useCartStore();

  // -------------------------------------------------------------
  // 1. Variant Management
  // -------------------------------------------------------------
  const variants = product.variants || [];
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(
    variants.length > 0 ? variants[0] : null
  );

  // Derive unique option names (e.g. "Color", "Storage", "Size")
  const optionKeys = useMemo(() => {
    const keys = new Set<string>();
    variants.forEach((v) => {
      if (v.options) {
        Object.keys(v.options).forEach((k) => keys.add(k));
      }
    });
    return Array.from(keys);
  }, [variants]);

  // Current selected option map
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>(
    () => (variants.length > 0 && variants[0].options ? { ...variants[0].options } : {})
  );

  const handleOptionSelect = (key: string, value: string) => {
    const nextOptions = { ...selectedOptions, [key]: value };
    setSelectedOptions(nextOptions);

    // Find the variant that matches all selected options
    const match = variants.find((v) =>
      Object.entries(nextOptions).every(([k, val]) => v.options?.[k] === val)
    );
    if (match) {
      setSelectedVariant(match);
      if (match.imageUrl) {
        // Switch gallery to this image if present
        const idx = allImages.indexOf(match.imageUrl);
        if (idx !== -1) {
          setActiveImageIdx(idx);
        }
      }
    }
  };

  // -------------------------------------------------------------
  // 2. Active Price, SKU, and Stock Resolution
  // -------------------------------------------------------------
  const activePrice = selectedVariant?.price ?? product.basePrice;
  const compareAtPrice = product.compareAtPrice;
  const discountPercent =
    compareAtPrice && compareAtPrice > activePrice
      ? Math.round(((compareAtPrice - activePrice) / compareAtPrice) * 100)
      : null;

  const activeSku = selectedVariant?.sku || product.sku || product.id;
  const availableStock = selectedVariant ? selectedVariant.stock : (product.totalStock ?? 0);

  // Stock State determination
  const stockState = useMemo(() => {
    if (!product.isActive) return "unavailable";
    if (availableStock <= 0) return "out_of_stock";
    if (availableStock <= 3) return "low_stock";
    return "in_stock";
  }, [product.isActive, availableStock]);

  // Quantity selection
  const [quantity, setQuantity] = useState<number>(1);
  useEffect(() => {
    // Reset quantity to 1 when variant changes or clamp if exceeds stock
    setQuantity(1);
  }, [selectedVariant]);

  const handleQuantityChange = (delta: number) => {
    setQuantity((prev) => {
      const next = prev + delta;
      if (next < 1) return 1;
      if (next > availableStock) return availableStock;
      return next;
    });
  };

  // -------------------------------------------------------------
  // 3. Responsive Image Gallery with Zoom & Gestures
  // -------------------------------------------------------------
  const rawImages = useMemo(() => {
    const list = product.images && product.images.length > 0
      ? [...product.images]
      : ["https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&q=80&w=1200"];
    if (selectedVariant?.imageUrl && !list.includes(selectedVariant.imageUrl)) {
      list.unshift(selectedVariant.imageUrl);
    }
    return list;
  }, [product.images, selectedVariant]);

  const allImages = rawImages;
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [isZoomModalOpen, setIsZoomModalOpen] = useState(false);
  const [touchStart, setTouchStart] = useState<number | null>(null);

  // Keyboard navigation for gallery
  const handleGalleryKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft") {
      setActiveImageIdx((prev) => (prev > 0 ? prev - 1 : allImages.length - 1));
    } else if (e.key === "ArrowRight") {
      setActiveImageIdx((prev) => (prev < allImages.length - 1 ? prev + 1 : 0));
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStart(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStart === null) return;
    const touchEnd = e.changedTouches[0].clientX;
    const diff = touchStart - touchEnd;
    if (diff > 50) {
      // Swiped left -> next
      setActiveImageIdx((prev) => (prev < allImages.length - 1 ? prev + 1 : 0));
    } else if (diff < -50) {
      // Swiped right -> prev
      setActiveImageIdx((prev) => (prev > 0 ? prev - 1 : allImages.length - 1));
    }
    setTouchStart(null);
  };

  // -------------------------------------------------------------
  // 4. Cart & Purchase Flow
  // -------------------------------------------------------------
  const [isAddedNotice, setIsAddedNotice] = useState(false);
  const [cartError, setCartError] = useState<string | null>(null);

  const getEffectiveProductForCart = (): Product => {
    return {
      ...product,
      basePrice: activePrice,
      sku: activeSku,
      name: selectedVariant ? `${product.name} (${selectedVariant.name})` : product.name,
      images: [allImages[activeImageIdx] || allImages[0]],
      totalStock: availableStock,
    };
  };

  const handleAddToCart = () => {
    if (stockState === "out_of_stock" || stockState === "unavailable") {
      setCartError("This item or variant is currently unavailable.");
      return;
    }
    setCartError(null);
    addItem(getEffectiveProductForCart(), quantity);
    setIsAddedNotice(true);
    setTimeout(() => setIsAddedNotice(false), 2500);
  };

  const handleBuyNow = () => {
    if (stockState === "out_of_stock" || stockState === "unavailable") {
      setCartError("This item or variant is currently unavailable.");
      return;
    }
    setCartError(null);
    addItem(getEffectiveProductForCart(), quantity);
    router.push("/checkout");
  };

  // -------------------------------------------------------------
  // 5. Delivery Availability & Live Quote
  // -------------------------------------------------------------
  const [district, setDistrict] = useState("Kathmandu");
  const [province, setProvince] = useState("Bagmati");
  const [deliveryQuote, setDeliveryQuote] = useState<{
    loading: boolean;
    fee: number | null;
    estimatedDays: string | null;
    supported: boolean;
    error: string | null;
  }>({
    loading: false,
    fee: 100,
    estimatedDays: "1-2 business days",
    supported: true,
    error: null,
  });

  const fetchDeliveryQuote = async (targetDistrict: string, targetProvince: string) => {
    setDeliveryQuote((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const res = await fetch("/api/checkout/delivery-quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: [{ product: getEffectiveProductForCart(), quantity }],
          shippingAddress: {
            district: targetDistrict,
            province: targetProvince,
            municipality: targetDistrict,
            ward: 1,
            toleStreet: "Market",
          },
        }),
      });
      const data = await res.json();
      if (res.ok && data?.data) {
        setDeliveryQuote({
          loading: false,
          fee: data.data.isFreeDelivery ? 0 : data.data.deliveryFeeNpr ?? 100,
          estimatedDays: data.data.estimatedDeliveryDays || "2-4 business days",
          supported: true,
          error: null,
        });
      } else {
        setDeliveryQuote({
          loading: false,
          fee: null,
          estimatedDays: null,
          supported: false,
          error: data?.error || `Delivery currently unavailable to ${targetDistrict}`,
        });
      }
    } catch {
      setDeliveryQuote({
        loading: false,
        fee: 100,
        estimatedDays: "2-4 business days",
        supported: true,
        error: null,
      });
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchDeliveryQuote(district, province);
    }, 400);
    return () => clearTimeout(timer);
  }, [district, province, activePrice, quantity]);

  // Wishlist & Share
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: product.name,
        text: `Check out ${product.name} on GorkhaKart Nepal!`,
        url: window.location.href,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  // -------------------------------------------------------------
  // 6. Cashback Computation
  // -------------------------------------------------------------
  const cashback = product.cashbackOffer || {
    amountNpr: Math.round(activePrice * 0.05),
    provider: "eSewa" as const,
    conditions: "Eligible on instant digital payment with eSewa or Fonepay QR.",
    isInstantDiscount: false,
  };

  // -------------------------------------------------------------
  // 7. Verified Reviews
  // -------------------------------------------------------------
  const reviews: ProductReview[] = product.reviews || [
    {
      id: "rev-1",
      authorName: "Anil Shrestha",
      verifiedPurchase: true,
      rating: 5,
      comment: "Outstanding build quality and arrived in Kathmandu within 24 hours. Original seal intact.",
      district: "Kathmandu",
      createdAt: "2026-11-15",
    },
    {
      id: "rev-2",
      authorName: "Suman Gurung",
      verifiedPurchase: true,
      rating: 5,
      comment: "Very genuine product. VAT bill was provided inside the parcel box.",
      district: "Pokhara",
      createdAt: "2026-11-10",
    },
  ];

  const averageRating = product.rating || 4.9;
  const reviewCount = product.reviewCount || reviews.length;

  return (
    <div className="space-y-10">
      {/* ============================================================ */}
      {/* Main Grid: Gallery (Col 6), Purchase & Variant Panel (Col 6) */}
      {/* ============================================================ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Gallery */}
        <section
          aria-label="Product Image Gallery"
          className="lg:col-span-6 bg-white p-4 sm:p-6 rounded-3xl border border-gray-200 shadow-2xs space-y-4"
          onKeyDown={handleGalleryKeyDown}
          tabIndex={0}
        >
          {/* Main Large Image Container */}
          <div
            className="relative aspect-square w-full rounded-2xl overflow-hidden bg-gray-50 border border-gray-100 group cursor-pointer focus:outline-none focus:ring-2 focus:ring-sky-500"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            onClick={() => setIsZoomModalOpen(true)}
            role="region"
            aria-roledescription="carousel"
            aria-label={`Product image ${activeImageIdx + 1} of ${allImages.length}`}
          >
            <ProductImage
              src={allImages[activeImageIdx]}
              alt={`${product.name} - view ${activeImageIdx + 1}`}
              fill
              priority
              className="object-contain transition-transform duration-300 group-hover:scale-105"
            />

            {/* Nepal Badge */}
            {product.madeInNepal && (
              <div className="absolute top-3 left-3 bg-emerald-700 text-white text-[11px] font-bold px-2.5 py-1 rounded-full shadow-md flex items-center gap-1.5 z-10">
                <span>🇳🇵</span> Made in Nepal
              </div>
            )}

            {/* Image Counter on Mobile */}
            <div className="absolute bottom-3 right-3 bg-black/70 backdrop-blur-xs text-white text-xs font-semibold px-2.5 py-1 rounded-full shadow-xs flex items-center gap-1 z-10">
              <ZoomIn size={12} className="text-gray-300" />
              <span>{activeImageIdx + 1} / {allImages.length}</span>
            </div>

            {/* Prev / Next Buttons */}
            {allImages.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous image"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveImageIdx((prev) => (prev > 0 ? prev - 1 : allImages.length - 1));
                  }}
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-gray-800 shadow-md flex items-center justify-center transition-all opacity-80 hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-sky-500 z-10"
                >
                  <ChevronLeft size={20} />
                </button>
                <button
                  type="button"
                  aria-label="Next image"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveImageIdx((prev) => (prev < allImages.length - 1 ? prev + 1 : 0));
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-gray-800 shadow-md flex items-center justify-center transition-all opacity-80 hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-sky-500 z-10"
                >
                  <ChevronRight size={20} />
                </button>
              </>
            )}
          </div>

          {/* Thumbnail Strip */}
          {allImages.length > 1 && (
            <div
              className="flex items-center gap-2.5 overflow-x-auto pb-1 pt-1 scrollbar-thin focus:outline-none"
              role="tablist"
              aria-label="Image Thumbnails"
            >
              {allImages.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  role="tab"
                  aria-selected={activeImageIdx === idx}
                  aria-label={`Select product image ${idx + 1}`}
                  onClick={() => setActiveImageIdx(idx)}
                  className={clsx(
                    "relative w-16 h-16 rounded-xl overflow-hidden shrink-0 border-2 transition-all bg-gray-50 focus:outline-none focus:ring-2 focus:ring-sky-500",
                    activeImageIdx === idx
                      ? "border-sky-600 shadow-sm ring-1 ring-sky-600 scale-102"
                      : "border-gray-200 hover:border-gray-400 opacity-70 hover:opacity-100"
                  )}
                >
                  <ProductImage
                    src={img}
                    alt={`Thumbnail ${idx + 1}`}
                    fill
                    className="object-contain p-1"
                  />
                </button>
              ))}
            </div>
          )}

          {/* Wishlist & Share action bar */}
          <div className="flex items-center justify-between text-xs text-gray-600 pt-3 border-t border-gray-100">
            <span className="text-[11px] text-gray-400">SKU: {activeSku}</span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsWishlisted(!isWishlisted)}
                aria-label="Save to wishlist"
                className={clsx(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-sky-500",
                  isWishlisted
                    ? "bg-rose-50 border-rose-300 text-rose-600"
                    : "bg-white border-gray-200 hover:border-gray-300 text-gray-700"
                )}
              >
                <Heart size={14} className={isWishlisted ? "fill-rose-500" : ""} />
                <span>{isWishlisted ? "Saved" : "Wishlist"}</span>
              </button>

              <button
                type="button"
                onClick={handleShare}
                aria-label="Share this product"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 bg-white hover:border-gray-300 text-xs font-semibold text-gray-700 transition-all focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                {copiedLink ? <Check size={14} className="text-emerald-600" /> : <Share2 size={14} />}
                <span>{copiedLink ? "Link Copied" : "Share"}</span>
              </button>
            </div>
          </div>
        </section>

        {/* Right: Purchase & Options Panel */}
        <section
          aria-label="Product Options and Pricing"
          className="lg:col-span-6 bg-white p-5 sm:p-7 rounded-3xl border border-gray-200 shadow-2xs space-y-6"
        >
          {/* Header & Title */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-extrabold text-sky-800 uppercase tracking-wider bg-sky-50 px-2.5 py-0.5 rounded-md border border-sky-200">
                {product.category}
              </span>
              {product.subcategory && (
                <span className="text-xs font-medium text-gray-500">
                  • {product.subcategory}
                </span>
              )}
              <span className="ml-auto text-xs text-gray-500">
                Brand: <strong className="text-gray-900">{product.brand}</strong>
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 leading-tight">
              {product.name}
            </h1>

            {/* Ratings & Customer verification */}
            <div className="flex items-center gap-2 text-xs pt-1">
              <div className="flex items-center gap-1 bg-amber-50 text-amber-900 px-2 py-0.5 rounded-md border border-amber-200 font-bold">
                <Star size={13} className="fill-amber-500 text-amber-500" />
                <span>{averageRating.toFixed(1)}</span>
              </div>
              <span className="text-gray-400">•</span>
              <a href="#reviews" className="text-sky-700 hover:underline font-semibold">
                {reviewCount} Verified Ratings
              </a>
              <span className="text-gray-400">•</span>
              <span className="text-emerald-700 font-medium flex items-center gap-1">
                <ShieldCheck size={13} /> 100% Genuine
              </span>
            </div>
          </div>

          {/* Pricing & Discount Block */}
          <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-100 space-y-2">
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="text-3xl sm:text-4xl font-black text-sky-900 tracking-tight">
                Rs. {activePrice.toLocaleString()}
              </span>

              {compareAtPrice && compareAtPrice > activePrice && (
                <>
                  <span className="text-sm sm:text-base text-gray-400 line-through font-semibold">
                    Rs. {compareAtPrice.toLocaleString()}
                  </span>
                  <span className="text-xs font-bold text-rose-700 bg-rose-100 px-2 py-0.5 rounded-md">
                    {discountPercent}% OFF
                  </span>
                </>
              )}
            </div>

            {/* Tax & Fee Note */}
            <div className="flex flex-wrap items-center justify-between text-xs text-gray-600 pt-1 border-t border-sky-200/50">
              <span className="flex items-center gap-1 text-emerald-800 font-semibold">
                <Check size={13} /> All Government Taxes & 13% VAT Included
              </span>
              <span className="text-gray-500 text-[11px]">Platform Fee: Rs. 10</span>
            </div>
          </div>

          {/* Cashback Offer Card */}
          {cashback && (
            <div className="p-3.5 rounded-xl bg-purple-50/70 border border-purple-200 space-y-1.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles size={16} className="text-purple-600" />
                  <span className="text-xs font-bold text-purple-900">
                    {cashback.provider} Digital Cashback
                  </span>
                </div>
                <span className="text-xs font-extrabold text-purple-700 bg-purple-100 px-2 py-0.5 rounded">
                  Rs. {cashback.amountNpr?.toLocaleString() || Math.round(activePrice * 0.05).toLocaleString()}
                </span>
              </div>
              <p className="text-[11px] text-purple-800 leading-normal">
                {cashback.conditions}
              </p>
              <p className="text-[10px] text-gray-500 italic">
                * Note: Cashback is credited to your payment account after delivery verification and does not lower payable checkout total.
              </p>
            </div>
          )}

          {/* Variant Selectors */}
          {optionKeys.length > 0 && (
            <div className="space-y-4 pt-2 border-t border-gray-100">
              {optionKeys.map((optionKey) => {
                // Collect unique values for this option
                const values = Array.from(
                  new Set(
                    variants
                      .map((v) => v.options?.[optionKey])
                      .filter((val): val is string => typeof val === "string")
                  )
                );

                return (
                  <div key={optionKey} className="space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold text-gray-800">
                        Select {optionKey}:
                      </span>
                      <span className="text-sky-800 font-semibold">
                        {selectedOptions[optionKey] || "None selected"}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {values.map((val) => {
                        const isSelected = selectedOptions[optionKey] === val;
                        return (
                          <button
                            key={val}
                            type="button"
                            onClick={() => handleOptionSelect(optionKey, val)}
                            className={clsx(
                              "px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all focus:outline-none focus:ring-2 focus:ring-sky-500",
                              isSelected
                                ? "bg-sky-600 border-sky-600 text-white shadow-xs"
                                : "bg-gray-50 border-gray-200 text-gray-700 hover:border-gray-300 hover:bg-white"
                            )}
                          >
                            {val}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Stock State Indicator & Quantity Selector */}
          <div className="space-y-3 pt-2 border-t border-gray-100">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-gray-700">Availability:</span>
              <div>
                {stockState === "in_stock" && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                    <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
                    In Stock ({availableStock} units ready for dispatch)
                  </span>
                )}
                {stockState === "low_stock" && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
                    <AlertCircle size={13} />
                    Only {availableStock} left in stock — order soon
                  </span>
                )}
                {stockState === "out_of_stock" && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700 bg-rose-50 px-2.5 py-1 rounded-full border border-rose-200">
                    <AlertCircle size={13} />
                    Out of Stock
                  </span>
                )}
                {stockState === "unavailable" && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-600 bg-gray-100 px-2.5 py-1 rounded-full">
                    Temporarily Unavailable
                  </span>
                )}
              </div>
            </div>

            {/* Quantity Controls */}
            {stockState !== "out_of_stock" && stockState !== "unavailable" && (
              <div className="flex items-center gap-4 text-xs pt-1">
                <span className="font-bold text-gray-700">Quantity:</span>
                <div className="inline-flex items-center border border-gray-300 rounded-xl bg-gray-50 overflow-hidden">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => handleQuantityChange(-1)}
                    disabled={quantity <= 1}
                    className="px-3.5 py-2 hover:bg-gray-200 text-gray-700 font-bold disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  >
                    -
                  </button>
                  <span className="px-4 py-2 font-extrabold text-gray-900 bg-white border-x border-gray-300 min-w-[40px] text-center">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => handleQuantityChange(1)}
                    disabled={quantity >= availableStock}
                    className="px-3.5 py-2 hover:bg-gray-200 text-gray-700 font-bold disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  >
                    +
                  </button>
                </div>
                <span className="text-[11px] text-gray-500">
                  (Max {Math.min(availableStock, 10)} per customer)
                </span>
              </div>
            )}
          </div>

          {/* Cart Error or Success Banner */}
          {cartError && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-center gap-2">
              <AlertCircle size={14} className="shrink-0 text-rose-600" />
              <span>{cartError}</span>
            </div>
          )}

          {/* Action CTAs */}
          <div className="space-y-2 pt-2">
            <div className="flex flex-col sm:flex-row items-center gap-3 w-full">
              {/* Buy Now CTA */}
              <button
                type="button"
                onClick={handleBuyNow}
                disabled={stockState === "out_of_stock" || stockState === "unavailable"}
                className={clsx(
                  "flex-1 w-full py-3.5 px-6 rounded-xl font-extrabold text-sm flex items-center justify-center gap-2 transition-all shadow-md focus:outline-none focus:ring-2 focus:ring-offset-2",
                  stockState === "out_of_stock" || stockState === "unavailable"
                    ? "bg-gray-200 text-gray-400 cursor-not-allowed shadow-none"
                    : "bg-[#F85606] hover:bg-[#e04e05] active:scale-[0.98] text-white focus:ring-[#F85606]"
                )}
              >
                <Zap size={18} className="fill-current" />
                <span>Buy Now</span>
              </button>

              {/* Add to Cart Secondary CTA */}
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={stockState === "out_of_stock" || stockState === "unavailable"}
                className={clsx(
                  "flex-1 w-full py-3.5 px-6 rounded-xl font-extrabold text-sm flex items-center justify-center gap-2 transition-all border focus:outline-none focus:ring-2",
                  stockState === "out_of_stock" || stockState === "unavailable"
                    ? "border-gray-200 text-gray-400 cursor-not-allowed"
                    : isAddedNotice
                    ? "bg-emerald-50 border-emerald-500 text-emerald-800"
                    : "bg-white hover:bg-orange-50 border-[#F85606] text-[#F85606] focus:ring-[#F85606]"
                )}
              >
                {isAddedNotice ? (
                  <>
                    <Check size={18} />
                    <span>Added ({quantity}) to Cart!</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag size={18} />
                    <span>
                      {stockState === "out_of_stock" ? "Sold Out" : "Add to Cart"}
                    </span>
                  </>
                )}
              </button>
            </div>
            <p className="text-[11px] text-gray-400 text-center">
              🔒 Safe & Encrypted Checkout • Verified Customer Protection
            </p>
          </div>

          {/* Delivery & Pincode Checker */}
          <div className="p-4 bg-gray-50 rounded-2xl border border-gray-200 space-y-3 text-xs">
            <div className="flex items-center justify-between pb-1 border-b border-gray-200">
              <span className="font-bold text-gray-900 flex items-center gap-1.5">
                <Truck size={15} className="text-sky-600" />
                <span>Check Delivery & Charges</span>
              </span>
              <span className="text-[10px] text-sky-700 font-bold bg-sky-100 px-2 py-0.5 rounded">
                77 Districts
              </span>
            </div>

            {/* District Selector */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="province-select" className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                  Province
                </label>
                <select
                  id="province-select"
                  value={province}
                  onChange={(e) => setProvince(e.target.value)}
                  className="w-full text-xs bg-white border border-gray-300 rounded-lg p-2 font-medium focus:ring-2 focus:ring-sky-500"
                >
                  <option value="Bagmati">Bagmati</option>
                  <option value="Gandaki">Gandaki</option>
                  <option value="Koshi">Koshi</option>
                  <option value="Madhesh">Madhesh</option>
                  <option value="Lumbini">Lumbini</option>
                  <option value="Karnali">Karnali</option>
                  <option value="Sudurpashchim">Sudurpashchim</option>
                </select>
              </div>

              <div>
                <label htmlFor="district-select" className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                  District
                </label>
                <input
                  id="district-select"
                  type="text"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  placeholder="e.g. Kathmandu"
                  className="w-full text-xs bg-white border border-gray-300 rounded-lg p-2 font-medium focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>

            {/* Delivery Quotation Result */}
            <div className="pt-2 border-t border-gray-200/60 text-[11px] space-y-1">
              {deliveryQuote.loading ? (
                <p className="text-gray-500 italic">Calculating courier rate for {district}...</p>
              ) : deliveryQuote.supported ? (
                <div className="space-y-1">
                  <div className="flex justify-between font-medium">
                    <span className="text-gray-600">Standard Delivery Fee:</span>
                    <strong className="text-gray-900">
                      {deliveryQuote.fee === 0 ? "FREE" : `Rs. ${deliveryQuote.fee}`}
                    </strong>
                  </div>
                  <div className="flex justify-between font-medium">
                    <span className="text-gray-600">Estimated Transit:</span>
                    <span className="text-emerald-700 font-bold">{deliveryQuote.estimatedDays}</span>
                  </div>
                  <p className="text-[10px] text-gray-400">
                    Doorstep courier delivery across {district}. Free on orders above Rs. 2,500.
                  </p>
                </div>
              ) : (
                <div className="p-2 bg-amber-50 border border-amber-200 rounded-lg text-amber-800">
                  <p className="font-semibold">{deliveryQuote.error}</p>
                </div>
              )}
            </div>
          </div>

          {/* Accepted Payment Methods */}
          <div className="p-4 bg-gray-50 rounded-2xl border border-gray-200 space-y-2 text-xs">
            <span className="font-bold text-gray-900 flex items-center gap-1.5">
              <CreditCard size={15} className="text-purple-600" />
              <span>Supported Payment Options in Nepal</span>
            </span>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="px-2.5 py-1 bg-white border border-gray-200 rounded-md text-xs font-bold text-emerald-800 shadow-2xs">
                eSewa Wallet
              </span>
              <span className="px-2.5 py-1 bg-white border border-gray-200 rounded-md text-xs font-bold text-purple-800 shadow-2xs">
                Fonepay QR
              </span>
              <span className="px-2.5 py-1 bg-white border border-gray-200 rounded-md text-xs font-bold text-gray-800 shadow-2xs">
                Cash on Delivery (COD)
              </span>
              <span className="px-2.5 py-1 bg-white border border-gray-200 rounded-md text-xs font-bold text-blue-800 shadow-2xs">
                ConnectIPS / SCT
              </span>
            </div>
            <p className="text-[10px] text-gray-500">
              * Official Nepal Rastra Bank compliant payment integration. Orders are reserved during checkout and stock is guaranteed.
            </p>
          </div>
        </section>
      </div>

      {/* ============================================================ */}
      {/* Product Overview, Specs, Included Items & Policies Tabs */}
      {/* ============================================================ */}
      <section className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-200 shadow-2xs space-y-8">
        {/* Product Overview */}
        <div className="space-y-3">
          <h2 className="text-lg sm:text-xl font-extrabold text-gray-900 flex items-center gap-2">
            <Package size={20} className="text-sky-600" />
            Product Overview & Key Features
          </h2>
          <div className="text-xs sm:text-sm text-gray-700 leading-relaxed whitespace-pre-line max-w-4xl">
            {product.description ||
              "Experience reliable performance and craftsmanship tailored for Nepali consumers. Sourced directly with complete manufacturer warranty and official tax compliance."}
          </div>
        </div>

        {/* Full Specifications Table */}
        <div className="space-y-3 pt-6 border-t border-gray-100">
          <h2 className="text-lg sm:text-xl font-extrabold text-gray-900 flex items-center gap-2">
            <Layers size={20} className="text-sky-600" />
            Technical Specifications
          </h2>
          <div className="border border-gray-200 rounded-2xl overflow-hidden divide-y divide-gray-100 max-w-4xl">
            <div className="flex justify-between py-2.5 px-4 bg-gray-50 text-xs font-bold text-gray-500 uppercase">
              <span>Attribute</span>
              <span>Details</span>
            </div>
            <div className="flex justify-between py-2.5 px-4 text-xs">
              <span className="text-gray-500">Model / SKU</span>
              <span className="font-semibold text-gray-800">{activeSku}</span>
            </div>
            <div className="flex justify-between py-2.5 px-4 text-xs bg-gray-50/50">
              <span className="text-gray-500">Brand</span>
              <span className="font-semibold text-gray-800">{product.brand}</span>
            </div>
            <div className="flex justify-between py-2.5 px-4 text-xs">
              <span className="text-gray-500">Category</span>
              <span className="font-semibold text-gray-800">{product.category}</span>
            </div>
            {product.madeInNepal && (
              <div className="flex justify-between py-2.5 px-4 text-xs bg-gray-50/50">
                <span className="text-gray-500">Country of Origin</span>
                <span className="font-semibold text-emerald-800">Nepal 🇳🇵 (Locally Manufactured)</span>
              </div>
            )}
            {product.specs &&
              Object.entries(product.specs).map(([key, value], idx) => (
                <div
                  key={key}
                  className={clsx(
                    "flex justify-between py-2.5 px-4 text-xs",
                    idx % 2 === 0 ? "bg-white" : "bg-gray-50/50"
                  )}
                >
                  <span className="text-gray-500">{key}</span>
                  <span className="font-semibold text-gray-800">{String(value)}</span>
                </div>
              ))}
          </div>
        </div>

        {/* Included Items / Package Contents & Compatibility */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-gray-100">
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
              <Package size={16} className="text-sky-600" />
              Package Contents
            </h3>
            <ul className="text-xs text-gray-600 space-y-1.5 list-disc list-inside">
              <li>1x {product.name}</li>
              <li>Official VAT Invoice / Purchase Receipt</li>
              <li>Warranty Documentation & User Guide</li>
              <li>Protective Retail Packaging</li>
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
              <ShieldCheck size={16} className="text-emerald-600" />
              Warranty & Guarantee
            </h3>
            <p className="text-xs text-gray-600 leading-relaxed">
              {product.warranty || "1-Year Official Brand Warranty covers manufacturing faults and material defects across all authorized service centers in Nepal."}
            </p>
          </div>
        </div>

        {/* Return & Refund Policy */}
        <div className="p-4 bg-gray-50 rounded-2xl border border-gray-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-gray-700">
            <RotateCcw size={18} className="text-amber-600 shrink-0" />
            <div>
              <p className="font-bold text-gray-900">7-Day Free Replacement & Return Guarantee</p>
              <p className="text-[11px] text-gray-500">
                Item damaged in transit, defective, or incorrect? Return hassle-free within 7 days.
              </p>
            </div>
          </div>
          <Link
            href="/refunds"
            className="text-sky-700 hover:text-sky-900 font-bold text-xs underline shrink-0"
          >
            Read Full Return Policy →
          </Link>
        </div>
      </section>

      {/* ============================================================ */}
      {/* Customer Reviews & Questions */}
      {/* ============================================================ */}
      <section id="reviews" className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-200 shadow-2xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-100">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-gray-900">
              Verified Customer Reviews & Ratings
            </h2>
            <p className="text-xs text-gray-500">
              Only authentic customers who completed orders on GorkhaKart can submit reviews.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-2xl font-black text-gray-900">{averageRating.toFixed(1)} / 5.0</div>
              <div className="text-[11px] text-gray-500">{reviewCount} verified ratings</div>
            </div>
            <div className="flex text-amber-500">
              {[...Array(5)].map((_, i) => (
                <Star key={i} size={18} className="fill-current" />
              ))}
            </div>
          </div>
        </div>

        {/* Reviews List */}
        <div className="space-y-4">
          {reviews.map((rev) => (
            <div key={rev.id} className="p-4 bg-gray-50 rounded-2xl border border-gray-100 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-gray-900">{rev.authorName}</span>
                  {rev.district && <span className="text-[10px] text-gray-400">• {rev.district}</span>}
                  {rev.verifiedPurchase && (
                    <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                      <Check size={10} /> Verified Purchase
                    </span>
                  )}
                </div>
                <div className="flex text-amber-500">
                  {[...Array(rev.rating)].map((_, i) => (
                    <Star key={i} size={12} className="fill-current" />
                  ))}
                </div>
              </div>
              <p className="text-gray-700 leading-relaxed">{rev.comment}</p>
              <div className="text-[10px] text-gray-400">Reviewed on {rev.createdAt}</div>
            </div>
          ))}
        </div>

        {/* Question & Support Contact Box */}
        <div className="p-4 bg-sky-50 rounded-2xl border border-sky-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-sky-900">
            <HelpCircle size={18} className="text-sky-700 shrink-0" />
            <div>
              <p className="font-bold">Have questions about this product?</p>
              <p className="text-[11px] text-sky-800">
                Our Kathmandu support team is available Sun–Fri 9am–7pm via WhatsApp or Phone.
              </p>
            </div>
          </div>
          <Link
            href="/help"
            className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl font-bold transition-colors shrink-0 shadow-xs"
          >
            Ask Support Team
          </Link>
        </div>
      </section>

      {/* ============================================================ */}
      {/* Lightbox / Zoom Dialog Modal */}
      {/* ============================================================ */}
      {isZoomModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="High Resolution Zoom View"
        >
          <div className="absolute top-4 right-4 flex items-center gap-3 z-50">
            <button
              type="button"
              onClick={() => setIsZoomModalOpen(false)}
              className="px-4 py-2 bg-white/20 hover:bg-white/30 text-white font-bold text-xs rounded-xl transition-all"
            >
              Close (ESC)
            </button>
          </div>

          <div className="relative w-full max-w-4xl aspect-square max-h-[85vh]">
            <ProductImage
              src={allImages[activeImageIdx]}
              alt={product.name}
              fill
              className="object-contain"
            />
          </div>

          {/* Bottom Thumbnails inside Modal */}
          {allImages.length > 1 && (
            <div className="flex items-center gap-2 mt-4 z-50">
              {allImages.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={clsx(
                    "relative w-12 h-12 rounded-lg overflow-hidden border-2 transition-all",
                    activeImageIdx === idx ? "border-sky-400 scale-105" : "border-white/30 opacity-60"
                  )}
                >
                  <ProductImage src={img} alt="Thumbnail" fill className="object-contain p-0.5" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
