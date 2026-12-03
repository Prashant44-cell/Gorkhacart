"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Award,
  Box,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Flag,
  Heart,
  Info,
  Loader2,
  MapPin,
  Maximize2,
  Minus,
  Plus,
  RotateCcw,
  Share2,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Star,
  Truck,
  X,
  Zap,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type {
  Product,
  ProductOffer,
  ProductRatingSummary,
  ProductReview,
  ProductVariant,
} from "@gorkhakart/shared";
import { ProductImage } from "@/components/ProductImage";
import { useCartStore } from "@/store/cart-store";
import { NEPAL_77_DISTRICTS } from "@/lib/delivery-geography";
import { FloatingInput } from "@/components/ui/FloatingInput";
import { MorphingButton } from "@/components/ui/MorphingButton";

interface DeliveryCareSummary {
  deliveryEligible: boolean;
  fragile: boolean;
  insured: boolean;
  hubToDoorRequested: boolean;
  careLevel: string;
  summary: string;
}

interface ProductDetailInteractiveProps {
  product: Product;
  deliveryCare?: DeliveryCareSummary;
  siteUrl: string;
}

const FALLBACK_IMAGE = "/product-placeholder.svg";

function fireTelemetryEvent(payload: {
  productId: string;
  variantId?: string | null;
  eventType: string;
  metadata?: Record<string, string | number | boolean>;
}) {
  if (typeof window === "undefined" || typeof fetch !== "function") return;
  try {
    void fetch("/api/catalog/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }).catch(() => {});
  } catch {
    // Non-fatal telemetry
  }
}

export function ProductDetailInteractive({
  product,
  deliveryCare,
  siteUrl,
}: ProductDetailInteractiveProps) {
  const router = useRouter();
  const { addItem } = useCartStore();

  const activeVariants = useMemo(
    () => (product.variants || []).filter((v) => !v.deletedAt && v.isActive !== false),
    [product.variants]
  );

  // Initial default variant prefers first in-stock active variant, else first variant
  const defaultVariant = useMemo<ProductVariant | null>(() => {
    if (activeVariants.length === 0) return null;
    return activeVariants.find((v) => v.stock > 0) || activeVariants[0];
  }, [activeVariants]);

  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(defaultVariant);
  useEffect(() => {
    setSelectedVariant(defaultVariant);
  }, [defaultVariant]);

  // Build normalized gallery list prioritizing active variant's image if linked
  const galleryImages = useMemo(() => {
    const records = product.productImages && product.productImages.length > 0
      ? product.productImages.map((img) => ({
          url: img.url || FALLBACK_IMAGE,
          altText: img.altText || product.name,
        }))
      : (product.images && product.images.length > 0
          ? product.images
          : [FALLBACK_IMAGE]
        ).map((url, i) => ({
          url: url || FALLBACK_IMAGE,
          altText: `${product.name} image ${i + 1}`,
        }));

    if (selectedVariant?.imageUrl) {
      const idx = records.findIndex((r) => r.url === selectedVariant.imageUrl);
      if (idx === -1) {
        return [
          {
            url: selectedVariant.imageUrl,
            altText: `${product.name} - ${selectedVariant.name}`,
          },
          ...records,
        ];
      }
    }
    return records;
  }, [product.images, product.name, product.productImages, selectedVariant]);

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [imageFallbackMap, setImageFallbackMap] = useState<Record<number, boolean>>({});
  const [isZoomed, setIsZoomed] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (selectedVariant?.imageUrl) {
      const idx = galleryImages.findIndex((g) => g.url === selectedVariant.imageUrl);
      if (idx >= 0) setActiveImageIdx(idx);
    }
  }, [selectedVariant, galleryImages]);

  useEffect(() => {
    if (!isLightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsLightboxOpen(false);
      if (e.key === "ArrowRight") {
        setActiveImageIdx((prev) => (prev + 1) % galleryImages.length);
      }
      if (e.key === "ArrowLeft") {
        setActiveImageIdx((prev) => (prev - 1 + galleryImages.length) % galleryImages.length);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isLightboxOpen, galleryImages.length]);

  const activeImageObj = galleryImages[activeImageIdx] || galleryImages[0];
  const currentImgUrl = imageFallbackMap[activeImageIdx]
    ? FALLBACK_IMAGE
    : activeImageObj?.url || FALLBACK_IMAGE;

  // Pricing, SKU & Stock resolution
  const activePrice = Number(selectedVariant?.price ?? product.basePrice);
  const activeCompareAt =
    selectedVariant?.compareAtPrice ?? product.compareAtPrice ?? undefined;
  const hasValidDiscount =
    typeof activeCompareAt === "number" && activeCompareAt > activePrice;
  const discountSavedNpr = hasValidDiscount
    ? Math.round((activeCompareAt - activePrice) * 100) / 100
    : 0;
  const discountPercent = hasValidDiscount
    ? Math.round(((activeCompareAt - activePrice) / activeCompareAt) * 100)
    : 0;
  const activeSku = selectedVariant?.sku || product.sku;
  const maxStock = selectedVariant
    ? Math.max(0, Number(selectedVariant.stock) || 0)
    : Math.max(0, Number(product.totalStock) || 0);
  const isOutOfStock = !product.isActive || maxStock <= 0;
  const isLowStock = !isOutOfStock && maxStock <= 5;

  // Variant grouping by attribute key
  const optionGroups = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const v of activeVariants) {
      for (const [k, val] of Object.entries(v.options || {})) {
        if (!map.has(k)) map.set(k, []);
        const list = map.get(k)!;
        if (!list.includes(val)) list.push(val);
      }
    }
    return Array.from(map.entries());
  }, [activeVariants]);

  const selectVariantOption = (optionKey: string, optionValue: string) => {
    const match =
      activeVariants.find(
        (v) =>
          v.options?.[optionKey] === optionValue &&
          Object.entries(selectedVariant?.options || {}).every(
            ([k, val]) => k === optionKey || v.options?.[k] === val
          )
      ) || activeVariants.find((v) => v.options?.[optionKey] === optionValue);

    if (match) {
      setSelectedVariant(match);
      setQuantity(1);
      fireTelemetryEvent({
        productId: product.id,
        variantId: match.id,
        eventType: "variant_selected",
        metadata: { sku: match.sku },
      });
    }
  };

  // Quantity & Cart Feedback
  const [quantity, setQuantity] = useState(1);
  useEffect(() => {
    setQuantity((prev) => Math.max(1, Math.min(prev, Math.max(1, maxStock))));
  }, [maxStock]);

  const [cartFeedback, setCartFeedback] = useState<string | null>(null);
  const [wishlistActive, setWishlistActive] = useState(false);
  const [wishlistNotice, setWishlistNotice] = useState<string | null>(null);
  const [shareCopied, setShareCopied] = useState(false);

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    const snapshotProduct: Product = {
      ...product,
      basePrice: activePrice,
      sku: activeSku,
      images: [currentImgUrl, ...(product.images || [])].filter(Boolean),
    };
    addItem(snapshotProduct, quantity, selectedVariant);
    setCartFeedback(`Added (${quantity}) to Cart!`);
    fireTelemetryEvent({
      productId: product.id,
      variantId: selectedVariant?.id ?? null,
      eventType: "add_to_cart",
      metadata: { quantity, sku: activeSku },
    });
    setTimeout(() => setCartFeedback(null), 3500);
  };

  const handleBuyNow = () => {
    if (isOutOfStock) return;
    const snapshotProduct: Product = {
      ...product,
      basePrice: activePrice,
      sku: activeSku,
      images: [currentImgUrl, ...(product.images || [])].filter(Boolean),
    };
    addItem(snapshotProduct, quantity, selectedVariant);
    fireTelemetryEvent({
      productId: product.id,
      variantId: selectedVariant?.id ?? null,
      eventType: "checkout_started",
      metadata: { quantity, sku: activeSku },
    });
    router.push("/checkout");
  };

  const handleToggleWishlist = async () => {
    setWishlistNotice(null);
    try {
      const method = wishlistActive ? "DELETE" : "POST";
      const url = wishlistActive
        ? `/api/user/wishlist?productId=${encodeURIComponent(product.id)}`
        : "/api/user/wishlist";
      const res = await fetch(url, {
        method,
        headers: method === "POST" ? { "Content-Type": "application/json" } : undefined,
        body: method === "POST" ? JSON.stringify({ productId: product.id }) : undefined,
      });
      if (res.status === 401 || res.status === 403) {
        setWishlistNotice("Sign in with a customer account to save items to your wishlist.");
        return;
      }
      if (!res.ok) {
        setWishlistNotice("Could not update wishlist right now.");
        return;
      }
      setWishlistActive(!wishlistActive);
      if (!wishlistActive) {
        fireTelemetryEvent({
          productId: product.id,
          variantId: selectedVariant?.id ?? null,
          eventType: "wishlist_added",
        });
      }
      setWishlistNotice(!wishlistActive ? "Saved to your wishlist." : "Removed from wishlist.");
    } catch {
      setWishlistNotice("Unable to update wishlist right now.");
    }
  };

  const handleShare = async () => {
    const shareUrl = `${siteUrl}/catalog/${encodeURIComponent(product.slug || product.id)}`;
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        setShareCopied(true);
        setTimeout(() => setShareCopied(false), 2500);
      }
    } catch {
      setShareCopied(false);
    }
  };

  // Real Offers ONLY (strictly no fake defaults)
  const validOffers: ProductOffer[] = useMemo(() => {
    const raw = product.offers || [];
    const nowMs = Date.now();
    return raw.filter((o) => {
      if (!o.isActive) return false;
      const startMs = new Date(o.startsAt).getTime();
      const endMs = new Date(o.endsAt).getTime();
      if (Number.isNaN(startMs) || Number.isNaN(endMs)) return false;
      if (nowMs < startMs || nowMs > endMs) return false;
      if (o.variantId && selectedVariant && o.variantId !== selectedVariant.id) return false;
      return true;
    });
  }, [product.offers, selectedVariant]);

  // Delivery Quote Interactive Checker (OPT-IN ONLY — NEVER fetches automatically on mount)
  const [showDeliveryChecker, setShowDeliveryChecker] = useState(false);
  const [quoteProvince, setQuoteProvince] = useState("Bagmati");
  const [quoteDistrict, setQuoteDistrict] = useState("Kathmandu");
  const [quoteMunicipality, setQuoteMunicipality] = useState("Kathmandu Metro");
  const [isQuoting, setIsQuoting] = useState(false);
  const [quoteResult, setQuoteResult] = useState<any>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  const provinceDistricts = useMemo(
    () => NEPAL_77_DISTRICTS.filter((d) => d.province === quoteProvince),
    [quoteProvince]
  );

  const handleCheckDeliveryQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (deliveryCare?.deliveryEligible === false || product.deliveryEligible === false) {
      setQuoteError("Online delivery is disabled for this product.");
      return;
    }
    setIsQuoting(true);
    setQuoteError(null);
    setQuoteResult(null);
    try {
      const res = await fetch("/api/checkout/delivery-quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: [
            {
              productId: product.id,
              variantId: selectedVariant?.id,
              sku: activeSku,
              quantity,
            },
          ],
          paymentMethod: "cod",
          shippingAddress: {
            province: quoteProvince,
            district: quoteDistrict,
            municipality: quoteMunicipality,
            localLevel: quoteMunicipality,
            ward: "1",
            toleStreet: quoteMunicipality || quoteDistrict,
          },
          options: {
            fragile: Boolean(deliveryCare?.fragile ?? product.fragile),
            insured: Boolean(deliveryCare?.insured ?? product.requiresInsurance),
            hubToDoorRequested: Boolean(
              deliveryCare?.hubToDoorRequested ?? product.hubToDoorRequired
            ),
          },
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setQuoteError(json.error || "Delivery route unavailable for the selected address.");
      } else {
        setQuoteResult(json.data);
      }
    } catch {
      setQuoteError("Unable to verify delivery quote right now.");
    } finally {
      setIsQuoting(false);
    }
  };

  // Information Accordions / Sections
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    specs: true,
    box: true,
    warranty: true,
    care: false,
  });
  const toggleSection = (key: string) =>
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));

  // Grouped specifications
  const groupedSpecs = useMemo(() => {
    const groups = new Map<string, Array<{ key: string; value: string }>>();
    if (product.specifications && product.specifications.length > 0) {
      for (const row of [...product.specifications].sort((a, b) => a.sortOrder - b.sortOrder)) {
        const g = row.specificationGroup || "General";
        if (!groups.has(g)) groups.set(g, []);
        groups.get(g)!.push({
          key: row.specificationKey,
          value: row.specificationValue,
        });
      }
    } else if (product.specs && typeof product.specs === "object") {
      const rows = Object.entries(product.specs)
        .filter(([, v]) => v !== null && v !== undefined && String(v).trim() !== "")
        .map(([k, v]) => ({ key: k, value: String(v) }));
      if (rows.length > 0) groups.set("Technical Details", rows);
    }
    return Array.from(groups.entries());
  }, [product.specifications, product.specs]);

  const normalizedBoxContents = useMemo(() => {
    if (product.boxContents && product.boxContents.length > 0) {
      return [...product.boxContents].sort((a, b) => a.sortOrder - b.sortOrder);
    }
    if (product.packageContents && product.packageContents.length > 0) {
      return product.packageContents.map((name, idx) => ({
        itemName: name,
        quantity: 1,
        sortOrder: idx,
      }));
    }
    return [];
  }, [product.boxContents, product.packageContents]);

  // Customer Reviews State (Initialized strictly from real backend data, zero fake fallback)
  const initialSummary: ProductRatingSummary = product.ratingSummary || {
    averageRating: product.rating ?? null,
    reviewCount: product.reviewCount ?? 0,
    verifiedReviewCount: product.reviewCount ?? 0,
    breakdown: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
  };
  const [ratingSummary, setRatingSummary] = useState<ProductRatingSummary>(initialSummary);
  const [reviews, setReviews] = useState<ProductReview[]>(product.reviews || []);
  const [reviewFilterRating, setReviewFilterRating] = useState<number | "ALL">("ALL");
  const [reviewSort, setReviewSort] = useState<"newest" | "highest" | "lowest">("newest");
  const [reviewVerifiedOnly, setReviewVerifiedOnly] = useState(false);
  const [reviewPage, setReviewPage] = useState(1);
  const [reviewTotalPages, setReviewTotalPages] = useState(1);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewsError, setReviewsError] = useState<string | null>(null);
  const [reportedIds, setReportedIds] = useState<Record<string, boolean>>({});
  const [reportFeedback, setReportFeedback] = useState<string | null>(null);

  // Review submission modal/drawer state
  const [showWriteReview, setShowWriteReview] = useState(false);
  const [reviewEligibility, setReviewEligibility] = useState<{
    eligible: boolean;
    reason?: string;
  } | null>(null);
  const [reviewRatingInput, setReviewRatingInput] = useState(5);
  const [reviewTitleInput, setReviewTitleInput] = useState("");
  const [reviewBodyInput, setReviewBodyInput] = useState("");
  const [reviewMediaUrlInput, setReviewMediaUrlInput] = useState("");
  const [reviewMediaAltInput, setReviewMediaAltInput] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewSubmitMessage, setReviewSubmitMessage] = useState<string | null>(null);

  const loadFilteredReviews = async (opts?: {
    page?: number;
    rating?: number | "ALL";
    sort?: "newest" | "highest" | "lowest";
    verifiedOnly?: boolean;
    checkEligibility?: boolean;
  }) => {
    setReviewsLoading(true);
    setReviewsError(null);
    const p = opts?.page ?? reviewPage;
    const r = opts?.rating ?? reviewFilterRating;
    const s = opts?.sort ?? reviewSort;
    const v = opts?.verifiedOnly ?? reviewVerifiedOnly;
    const query = new URLSearchParams({
      page: String(p),
      pageSize: "6",
      sort: s,
    });
    if (r !== "ALL") query.set("rating", String(r));
    if (v) query.set("verifiedOnly", "true");

    try {
      const res = await fetch(
        `/api/catalog/products/${encodeURIComponent(product.id)}/reviews?${query.toString()}`
      );
      const json = await res.json();
      if (!res.ok || !json.success) {
        setReviewsError(json.error || "Unable to load reviews.");
        return;
      }
      setReviews(json.data.items || []);
      setRatingSummary(json.data.summary);
      setReviewTotalPages(json.data.totalPages || 1);
      if (opts?.checkEligibility) {
        setReviewEligibility(json.data.customerEligibility || null);
      }
    } catch {
      setReviewsError("Unable to load reviews right now.");
    } finally {
      setReviewsLoading(false);
    }
  };

  const handleOpenWriteReview = () => {
    const nextOpen = !showWriteReview;
    setShowWriteReview(nextOpen);
    setReviewSubmitMessage(null);
    if (nextOpen) {
      void loadFilteredReviews({ checkEligibility: true });
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingReview(true);
    setReviewSubmitMessage(null);

    try {
      const media = reviewMediaUrlInput.trim()
        ? [
            {
              url: reviewMediaUrlInput.trim(),
              altText: reviewMediaAltInput.trim() || "Customer photo",
            },
          ]
        : undefined;

      const res = await fetch(
        `/api/catalog/products/${encodeURIComponent(product.id)}/reviews`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            rating: reviewRatingInput,
            title: reviewTitleInput,
            body: reviewBodyInput,
            media,
          }),
        }
      );
      const json = await res.json();
      if (!res.ok || !json.success) {
        setReviewSubmitMessage(json.error || "Could not submit review.");
        return;
      }
      setReviewTitleInput("");
      setReviewBodyInput("");
      setReviewMediaUrlInput("");
      setReviewMediaAltInput("");
      setShowWriteReview(false);
      setReviewSubmitMessage("Verified review published.");
      await loadFilteredReviews({ page: 1 });
    } catch {
      setReviewSubmitMessage("Failed to submit review.");
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleReportReview = async (reviewId: string) => {
    setReportFeedback(null);
    try {
      const res = await fetch(`/api/catalog/reviews/${encodeURIComponent(reviewId)}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: "Reported for inappropriate or misleading content" }),
      });
      const json = await res.json();
      if (!res.ok) {
        setReportFeedback(json.error || "Could not flag review.");
        return;
      }
      setReportedIds((prev) => ({ ...prev, [reviewId]: true }));
      setReportFeedback("Review flagged for admin moderation.");
    } catch {
      setReportFeedback("Could not flag review right now.");
    }
  };

  return (
    <div className="space-y-10">
      {/* Main Product Hero Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Product Gallery */}
        <div className="lg:col-span-6 space-y-4">
          <div
            className="relative aspect-square rounded-2xl bg-surface-primary border border-border-default overflow-hidden shadow-2xs group"
            onTouchStart={(e) => {
              touchStartX.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              if (touchStartX.current === null || galleryImages.length <= 1) return;
              const delta = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
              if (Math.abs(delta) > 40) {
                setActiveImageIdx((prev) =>
                  delta < 0
                    ? (prev + 1) % galleryImages.length
                    : (prev - 1 + galleryImages.length) % galleryImages.length
                );
              }
              touchStartX.current = null;
            }}
            onMouseMove={(e) => {
              if (!isZoomed) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
              const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
              setZoomOrigin({ x, y });
            }}
          >
            <img
              src={currentImgUrl}
              alt={activeImageObj?.altText || product.name}
              onError={() => setImageFallbackMap((prev) => ({ ...prev, [activeImageIdx]: true }))}
              style={
                isZoomed
                  ? { transform: "scale(1.85)", transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%` }
                  : undefined
              }
              className="w-full h-full object-contain p-4 transition-transform duration-200 select-none"
            />

            {/* Top Left Badges */}
            <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 z-10">
              {hasValidDiscount && (
                <span className="px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-surface-danger-soft text-text-danger border border-border-default shadow-2xs">
                  {discountPercent}% OFF
                </span>
              )}
              {product.madeInNepal !== false && (
                <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-surface-info-soft text-text-info border border-border-default">
                  Made in Nepal
                </span>
              )}
            </div>

            {/* Gallery Controls */}
            <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10">
              <button
                type="button"
                onClick={() => setIsZoomed((z) => !z)}
                className="min-w-[44px] min-h-[44px] p-2.5 rounded-xl bg-surface-secondary/90 border border-border-default text-text-primary hover:bg-surface-elevated transition-colors"
                aria-label={isZoomed ? "Zoom out product image" : "Zoom in product image"}
              >
                {isZoomed ? <ZoomOut size={16} /> : <ZoomIn size={16} />}
              </button>
              <button
                type="button"
                onClick={() => setIsLightboxOpen(true)}
                className="min-w-[44px] min-h-[44px] p-2.5 rounded-xl bg-surface-secondary/90 border border-border-default text-text-primary hover:bg-surface-elevated transition-colors"
                aria-label="Open fullscreen gallery"
              >
                <Maximize2 size={16} />
              </button>
            </div>

            {galleryImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setActiveImageIdx(
                      (prev) => (prev - 1 + galleryImages.length) % galleryImages.length
                    )
                  }
                  className="min-w-[44px] min-h-[44px] absolute left-2 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-surface-primary/90 border border-border-default text-text-primary hover:bg-surface-elevated shadow-sm"
                  aria-label="Previous image"
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveImageIdx((prev) => (prev + 1) % galleryImages.length)}
                  className="min-w-[44px] min-h-[44px] absolute right-2 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-surface-primary/90 border border-border-default text-text-primary hover:bg-surface-elevated shadow-sm"
                  aria-label="Next image"
                >
                  <ChevronRight size={18} />
                </button>
                <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-surface-secondary/90 border border-border-default text-[11px] font-bold text-text-primary">
                  {activeImageIdx + 1} / {galleryImages.length}
                </span>
              </>
            )}
          </div>

          {galleryImages.length > 1 && (
            <div className="flex gap-2.5 overflow-x-auto pb-1" role="listbox" aria-label="Product thumbnails">
              {galleryImages.map((img, idx) => (
                <button
                  key={`${img.url}-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  aria-selected={activeImageIdx === idx}
                  aria-label={img.altText || `View image ${idx + 1}`}
                  className={`relative w-18 h-18 sm:w-20 sm:h-20 rounded-xl border-2 overflow-hidden shrink-0 bg-surface-primary transition-all ${
                    activeImageIdx === idx
                      ? "border-accent-info ring-2 ring-focus-ring"
                      : "border-border-default hover:border-text-secondary"
                  }`}
                >
                  <ProductImage
                    src={imageFallbackMap[idx] ? FALLBACK_IMAGE : img.url}
                    alt={img.altText || `${product.name} thumbnail ${idx + 1}`}
                    fill
                    className="object-contain p-1"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Primary Details, Variants, Pricing, Offers, Buy Box */}
        <div className="lg:col-span-6 space-y-5">
          {/* Header Metadata */}
          <div className="bg-surface-primary rounded-2xl border border-border-default p-6 space-y-4 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-text-info bg-surface-info-soft px-2.5 py-1 rounded-md border border-border-default">
                  {product.brand || "GorkhaKart"}
                </span>
                <span className="text-text-secondary font-medium">
                  {product.category}
                  {product.subcategory ? ` · ${product.subcategory}` : ""}
                </span>
              </div>
              <span className="font-mono text-[11px] text-text-secondary bg-surface-secondary px-2 py-0.5 rounded border border-border-subtle">
                SKU: {activeSku}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-semibold text-text-primary leading-tight tracking-tight">
              {product.name}
            </h1>

            {product.shortDescription && (
              <p className="text-sm text-text-secondary leading-relaxed">
                {product.shortDescription}
              </p>
            )}

            {/* Rating & Availability Row */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {ratingSummary.reviewCount > 0 && ratingSummary.averageRating !== null ? (
                <a
                  href="#customer-reviews"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-text-primary bg-surface-secondary px-2.5 py-1 rounded-lg border border-border-default hover:border-accent-info"
                >
                  <Star size={14} className="text-text-warning fill-current" />
                  <span>{ratingSummary.averageRating.toFixed(1)}</span>
                  <span className="text-text-secondary font-normal">
                    ({ratingSummary.reviewCount} verified {ratingSummary.reviewCount === 1 ? "review" : "reviews"})
                  </span>
                </a>
              ) : (
                <a
                  href="#customer-reviews"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-text-secondary bg-surface-secondary px-2.5 py-1 rounded-lg border border-border-default"
                >
                  <Star size={14} className="text-text-muted" />
                  <span>No verified reviews yet</span>
                </a>
              )}

              {/* Non-color-only Stock Indicator */}
              {isOutOfStock ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-text-danger bg-surface-danger-soft px-2.5 py-1 rounded-lg border border-border-default">
                  <AlertCircle size={14} aria-hidden="true" />
                  <span>Out of Stock</span>
                </span>
              ) : isLowStock ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-text-warning bg-surface-warning-soft px-2.5 py-1 rounded-lg border border-border-default">
                  <AlertCircle size={14} aria-hidden="true" />
                  <span>Low Stock · Only {maxStock} left</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-text-success bg-surface-success-soft px-2.5 py-1 rounded-lg border border-border-default">
                  <CheckCircle2 size={14} aria-hidden="true" />
                  <span>In Stock ({maxStock} available)</span>
                </span>
              )}
            </div>

            {/* Pricing Display */}
            <div className="pt-3 border-t border-border-subtle space-y-1.5">
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="text-3xl font-semibold text-text-accent tracking-tight">
                  Rs. {activePrice.toLocaleString()}
                </span>
                {hasValidDiscount && activeCompareAt && (
                  <>
                    <span className="text-base text-text-muted line-through">
                      Rs. {activeCompareAt.toLocaleString()}
                    </span>
                    <span className="text-xs font-bold text-text-success bg-surface-success-soft px-2 py-0.5 rounded border border-border-default">
                      Save Rs. {discountSavedNpr.toLocaleString()} ({discountPercent}%)
                    </span>
                  </>
                )}
              </div>
              {product.nepalTax && (
                <p className="text-[11px] text-text-muted">
                  {product.nepalTax.isVatExempt
                    ? "Nepal VAT-exempt essential category item"
                    : `Includes Nepal IRD tax compliance (${Math.round(product.nepalTax.vatRate * 100)}% VAT)`}
                </p>
              )}
            </div>

            {/* Interactive Variant Selectors */}
            {activeVariants.length > 0 && (
              <div className="pt-3 border-t border-border-subtle space-y-3">
                {optionGroups.length > 0 ? (
                  optionGroups.map(([optKey, values]) => (
                    <div key={optKey} className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-text-primary">
                          {optKey}:{" "}
                          <span className="text-text-info">
                            {selectedVariant?.options?.[optKey] || "Select"}
                          </span>
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {values.map((val) => {
                          const matchingVariant = activeVariants.find(
                            (v) => v.options?.[optKey] === val
                          );
                          const isSelected = selectedVariant?.options?.[optKey] === val;
                          const variantOut = matchingVariant ? matchingVariant.stock <= 0 : true;
                          return (
                            <button
                              key={val}
                              type="button"
                              onClick={() => selectVariantOption(optKey, val)}
                              aria-pressed={isSelected}
                              className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold border transition-all ${
                                isSelected
                                  ? "border-accent-info bg-surface-info-soft text-text-info shadow-2xs"
                                  : variantOut
                                    ? "border-border-subtle bg-surface-secondary text-text-muted opacity-70"
                                    : "border-border-default bg-surface-secondary text-text-primary hover:border-text-secondary"
                              }`}
                            >
                              {val}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-text-primary block">
                      Select Variant:
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {activeVariants.map((variant) => {
                        const isSelected = selectedVariant?.id === variant.id;
                        return (
                          <button
                            key={variant.id}
                            type="button"
                            onClick={() => {
                              setSelectedVariant(variant);
                              setQuantity(1);
                              fireTelemetryEvent({
                                productId: product.id,
                                variantId: variant.id,
                                eventType: "variant_selected",
                                metadata: { sku: variant.sku },
                              });
                            }}
                            aria-pressed={isSelected}
                            className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold border transition-all ${
                              isSelected
                                ? "border-accent-info bg-surface-info-soft text-text-info"
                                : "border-border-default bg-surface-secondary text-text-primary hover:border-text-secondary"
                            }`}
                          >
                            {variant.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Quantity Selector & Primary Action Buttons */}
            <div className="pt-3 border-t border-border-subtle space-y-3">
              <div className="flex flex-wrap items-center gap-4">
                <span className="text-xs font-bold text-text-primary">Quantity:</span>
                <div className="inline-flex items-center rounded-xl border border-border-default bg-surface-secondary p-1">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1 || isOutOfStock}
                    aria-label="Decrease quantity"
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-text-primary hover:bg-surface-elevated disabled:opacity-40"
                  >
                    <Minus size={16} />
                  </button>
                  <span className="w-10 text-center text-sm font-semibold text-text-primary">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(Math.max(1, maxStock), q + 1))}
                    disabled={quantity >= maxStock || isOutOfStock}
                    aria-label="Increase quantity"
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-text-primary hover:bg-surface-elevated disabled:opacity-40"
                  >
                    <Plus size={16} />
                  </button>
                </div>
                {!isOutOfStock && quantity > 1 && (
                  <span className="text-xs text-text-secondary">
                    Subtotal:{" "}
                    <strong className="text-text-primary">
                      Rs. {(activePrice * quantity).toLocaleString()}
                    </strong>
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={isOutOfStock}
                  className="min-h-[48px] px-5 py-3 rounded-xl btn-primary-orange font-bold text-sm flex items-center justify-center gap-2 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ShoppingCart size={18} />
                  <span>{isOutOfStock ? "Sold Out" : "Add to Cart"}</span>
                </button>
                <button
                  type="button"
                  onClick={handleBuyNow}
                  disabled={isOutOfStock}
                  className="min-h-[48px] px-5 py-3 rounded-xl bg-accent-info text-text-inverse font-bold text-sm flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Zap size={18} />
                  <span>Buy Now</span>
                </button>
              </div>

              {isOutOfStock && (
                <div className="pt-1 flex flex-wrap items-center gap-2">
                  <MorphingButton
                    buttonText="Notify Me"
                    inputType="email"
                    placeholder="Enter email for restock alert..."
                    submitLabel="Notify"
                    variant="primary"
                    successMessage="You'll be notified when this item is back in stock!"
                    onSubmit={(notifyEmail) => {
                      try {
                        const existing = JSON.parse(
                          localStorage.getItem("gk_restock_notify") || "[]"
                        ) as Array<{ productId: string; email: string; createdAt: string }>;
                        existing.unshift({
                          productId: product.id,
                          email: notifyEmail,
                          createdAt: new Date().toISOString(),
                        });
                        localStorage.setItem(
                          "gk_restock_notify",
                          JSON.stringify(existing.slice(0, 50))
                        );
                      } catch {
                        // ignore storage errors
                      }
                    }}
                  />
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleToggleWishlist}
                  aria-pressed={wishlistActive}
                  className={`min-h-[44px] px-4 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                    wishlistActive
                      ? "bg-surface-danger-soft border-accent-danger text-text-danger"
                      : "bg-surface-secondary border-border-default text-text-primary hover:bg-surface-elevated"
                  }`}
                >
                  <Heart size={15} className={wishlistActive ? "fill-current" : ""} />
                  <span>{wishlistActive ? "Wishlisted" : "Save to Wishlist"}</span>
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-border-default bg-surface-secondary text-text-primary hover:bg-surface-elevated text-xs font-semibold flex items-center gap-1.5 transition-colors"
                >
                  <Share2 size={15} />
                  <span>{shareCopied ? "Link Copied!" : "Share"}</span>
                </button>
              </div>

              {cartFeedback && (
                <div
                  role="status"
                  aria-live="polite"
                  className="p-3 rounded-xl bg-surface-success-soft border border-border-default text-xs font-bold text-text-success flex items-center justify-between gap-2"
                >
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 size={15} /> {cartFeedback}
                  </span>
                  <Link href="/cart" className="underline">
                    View Cart →
                  </Link>
                </div>
              )}

              {wishlistNotice && (
                <p role="status" aria-live="polite" className="text-xs text-text-info font-medium">
                  {wishlistNotice}
                </p>
              )}
            </div>
          </div>

          {/* Authoritative Active Offers & Cashback Box (Zero Fake Data) */}
          <div className="bg-surface-primary rounded-2xl border border-border-default p-5 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-text-primary flex items-center gap-2">
                <Sparkles size={16} className="text-text-warning" />
                <span>Active Offers &amp; Cashback</span>
              </h2>
              <span className="text-[11px] text-text-muted font-medium">
                Server-verified eligibility
              </span>
            </div>

            {validOffers.length === 0 ? (
              <p className="text-xs text-text-secondary">
                No active payment or promotional offers right now.
              </p>
            ) : (
              <div className="space-y-2.5">
                {validOffers.map((offer) => {
                  const isCashback = offer.offerType.startsWith("CASHBACK");
                  return (
                    <div
                      key={offer.id}
                      className="p-3 rounded-xl bg-surface-secondary border border-border-default space-y-1 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-text-primary">{offer.title}</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-surface-info-soft text-text-info border border-border-default uppercase">
                          {offer.paymentMethod === "all"
                            ? "All Payment Methods"
                            : `${offer.paymentMethod} Only`}
                        </span>
                      </div>
                      {offer.description && (
                        <p className="text-text-secondary">{offer.description}</p>
                      )}
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-text-secondary">
                        <span>
                          {isCashback
                            ? offer.offerType === "CASHBACK_PERCENT"
                              ? `${offer.cashbackValue}% post-payment cashback`
                              : `Rs. ${offer.cashbackValue.toLocaleString()} cashback`
                            : offer.offerType === "PERCENT_DISCOUNT"
                              ? `${offer.discountValue}% instant checkout discount`
                              : `Rs. ${offer.discountValue.toLocaleString()} instant discount`}
                        </span>
                        {offer.minimumOrderNpr > 0 && (
                          <span>· Min order Rs. {offer.minimumOrderNpr.toLocaleString()}</span>
                        )}
                        {offer.maximumDiscountNpr && (
                          <span>· Up to Rs. {offer.maximumDiscountNpr.toLocaleString()}</span>
                        )}
                      </div>
                      {isCashback && (
                        <p className="text-[11px] text-text-warning font-medium">
                          Cashback is credited separately after payment verification and is not deducted from your payable checkout total.
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Delivery & Availability Card (Preserving checkout-first wording + opt-in check) */}
          <div className="bg-surface-primary rounded-2xl border border-border-default p-5 space-y-3 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-text-primary flex items-center gap-2">
                <Truck size={16} className="text-text-info" />
                <span>Nepal Nationwide Delivery &amp; Care Rules</span>
              </h2>
              {deliveryCare && (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-surface-secondary border border-border-default text-text-secondary">
                  {deliveryCare.careLevel.replace(/_/g, " ")}
                </span>
              )}
            </div>

            {product.deliveryEligible === false || deliveryCare?.deliveryEligible === false ? (
              <p className="text-xs font-semibold text-text-danger">
                Delivery is currently disabled for this product.
              </p>
            ) : (
              <p className="text-xs text-text-secondary leading-relaxed">
                Delivery across 77 districts of Nepal. Shipping fees and exact route availability are calculated accurately during checkout once your delivery address is confirmed.
              </p>
            )}

            {/* Automatic Care Flags */}
            {deliveryCare && (
              <div className="flex flex-wrap gap-2 text-[11px]">
                {deliveryCare.fragile && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-surface-warning-soft border border-border-default text-text-warning font-semibold">
                    <ShieldCheck size={12} /> Fragile Handling Auto-Enabled
                  </span>
                )}
                {deliveryCare.insured && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-surface-info-soft border border-border-default text-text-info font-semibold">
                    <ShieldCheck size={12} /> Parcel Insurance Auto-Enabled
                  </span>
                )}
                {deliveryCare.hubToDoorRequested && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-surface-success-soft border border-border-default text-text-success font-semibold">
                    <Truck size={12} /> Hub-to-Door Transfer
                  </span>
                )}
              </div>
            )}

            {/* Opt-In Delivery Calculator (runs ONLY on explicit submit) */}
            <div className="pt-2 border-t border-border-subtle">
              <button
                type="button"
                aria-expanded={showDeliveryChecker}
                onClick={() => setShowDeliveryChecker((v) => !v)}
                className="min-h-[40px] text-xs font-bold text-text-info hover:underline flex items-center gap-1.5"
              >
                <MapPin size={14} />
                <span>Check delivery fee &amp; zone for a Nepal district</span>
                <ChevronDown
                  size={14}
                  className={`transition-transform ${showDeliveryChecker ? "rotate-180" : ""}`}
                />
              </button>

              {showDeliveryChecker && (
                <form
                  onSubmit={handleCheckDeliveryQuote}
                  className="mt-3 p-3.5 rounded-xl bg-surface-secondary border border-border-default space-y-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label className="text-[11px] font-semibold text-text-secondary block mb-1">
                        Province
                      </label>
                      <select
                        value={quoteProvince}
                        onChange={(e) => {
                          const prov = e.target.value;
                          setQuoteProvince(prov);
                          const firstDist = NEPAL_77_DISTRICTS.find((d) => d.province === prov);
                          if (firstDist) setQuoteDistrict(firstDist.district);
                        }}
                        className="w-full px-2.5 py-2 rounded-lg border border-border-default bg-surface-primary text-xs text-text-primary"
                      >
                        {Array.from(new Set(NEPAL_77_DISTRICTS.map((d) => d.province))).map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-text-secondary block mb-1">
                        District
                      </label>
                      <select
                        value={quoteDistrict}
                        onChange={(e) => setQuoteDistrict(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-lg border border-border-default bg-surface-primary text-xs text-text-primary"
                      >
                        {provinceDistricts.map((d) => (
                          <option key={d.district} value={d.district}>
                            {d.district}
                          </option>
                        ))}
                      </select>
                    </div>
                    <FloatingInput
                      type="text"
                      label="Municipality / Area"
                      value={quoteMunicipality}
                      onChange={(e) => setQuoteMunicipality(e.target.value)}
                      placeholder="e.g. Baneshwor"
                      className="text-xs bg-surface-primary"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isQuoting}
                    className="min-h-[40px] px-4 py-2 rounded-lg bg-accent-info text-text-inverse text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {isQuoting ? <Loader2 size={14} className="animate-spin" /> : <Truck size={14} />}
                    <span>Calculate Route &amp; Fee</span>
                  </button>

                  {quoteError && (
                    <div
                      role="alert"
                      className="p-2.5 rounded-lg bg-surface-danger-soft border border-border-default text-xs text-text-danger"
                    >
                      {quoteError}
                    </div>
                  )}

                  {quoteResult && (
                    <div className="p-3 rounded-lg bg-surface-primary border border-border-default text-xs space-y-1">
                      <div className="flex justify-between font-bold text-text-primary">
                        <span>Zone: {quoteResult.zoneName}</span>
                        <span>
                          {quoteResult.isFreeDelivery
                            ? "FREE DELIVERY"
                            : `NPR ${Number(quoteResult.deliveryFeeNpr ?? 0).toFixed(2)}`}
                        </span>
                      </div>
                      <p className="text-text-secondary">
                        Est. ETA: {quoteResult.estimatedDeliveryDays} · Access:{" "}
                        {quoteResult.deliveryAvailability || quoteResult.accessStatus}
                      </p>
                    </div>
                  )}
                </form>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Product Description, Specifications, Box Contents, Care & Warranty */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-5">
          {/* Description Card */}
          <section className="bg-surface-primary rounded-2xl border border-border-default p-6 space-y-3 shadow-2xs">
            <h2 className="text-lg font-extrabold text-text-primary">Product Overview</h2>
            <p className="text-sm text-text-secondary whitespace-pre-line leading-relaxed">
              {product.description || product.shortDescription || "No additional product overview provided."}
            </p>
            {product.compatibility && product.compatibility.length > 0 && (
              <div className="pt-2">
                <h3 className="text-xs font-bold text-text-primary mb-1.5">Compatibility</h3>
                <div className="flex flex-wrap gap-1.5">
                  {product.compatibility.map((c) => (
                    <span
                      key={c}
                      className="px-2.5 py-1 rounded-lg bg-surface-secondary border border-border-default text-xs text-text-secondary"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Specifications Grouped Table */}
          <section className="bg-surface-primary rounded-2xl border border-border-default overflow-hidden shadow-2xs">
            <button
              type="button"
              aria-expanded={openSections.specs}
              onClick={() => toggleSection("specs")}
              className="w-full p-5 flex items-center justify-between text-left bg-surface-secondary border-b border-border-subtle"
            >
              <h2 className="text-base font-extrabold text-text-primary">
                Technical Specifications
              </h2>
              <ChevronDown
                size={18}
                className={`text-text-secondary transition-transform ${
                  openSections.specs ? "rotate-180" : ""
                }`}
              />
            </button>
            {openSections.specs && (
              <div className="p-5 space-y-4">
                {groupedSpecs.length === 0 ? (
                  <p className="text-xs text-text-secondary">No specifications listed.</p>
                ) : (
                  groupedSpecs.map(([groupName, rows]) => (
                    <div key={groupName} className="space-y-2">
                      <h3 className="text-xs font-bold uppercase tracking-wide text-text-muted">
                        {groupName}
                      </h3>
                      <div className="rounded-xl border border-border-default overflow-hidden divide-y divide-border-subtle">
                        {rows.map((row) => (
                          <div
                            key={`${groupName}-${row.key}`}
                            className="grid grid-cols-12 text-xs"
                          >
                            <div className="col-span-5 sm:col-span-4 px-3.5 py-2.5 bg-surface-secondary font-semibold text-text-primary">
                              {row.key}
                            </div>
                            <div className="col-span-7 sm:col-span-8 px-3.5 py-2.5 text-text-secondary">
                              {row.value}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </section>
        </div>

        {/* Right Info Column: What's in the Box, Usage/Care, Warranty & Return */}
        <div className="lg:col-span-5 space-y-5">
          {/* Box Contents */}
          <section className="bg-surface-primary rounded-2xl border border-border-default overflow-hidden shadow-2xs">
            <button
              type="button"
              aria-expanded={openSections.box}
              onClick={() => toggleSection("box")}
              className="w-full p-5 flex items-center justify-between text-left bg-surface-secondary border-b border-border-subtle"
            >
              <h2 className="text-base font-extrabold text-text-primary flex items-center gap-2">
                <Box size={16} className="text-text-info" />
                <span>What&apos;s in the Box</span>
              </h2>
              <ChevronDown
                size={18}
                className={`text-text-secondary transition-transform ${
                  openSections.box ? "rotate-180" : ""
                }`}
              />
            </button>
            {openSections.box && (
              <div className="p-5">
                {normalizedBoxContents.length === 0 ? (
                  <p className="text-xs text-text-secondary">
                    Standard sealed product packaging ({product.name}).
                  </p>
                ) : (
                  <ul className="space-y-2 text-xs">
                    {normalizedBoxContents.map((item, idx) => (
                      <li
                        key={`${item.itemName}-${idx}`}
                        className="flex items-center justify-between py-1.5 border-b border-border-subtle last:border-0"
                      >
                        <span className="text-text-primary font-medium flex items-center gap-2">
                          <Check size={14} className="text-text-success shrink-0" />
                          {item.itemName}
                        </span>
                        <span className="font-mono font-bold text-text-secondary">
                          x{item.quantity}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </section>

          {/* Warranty & Return Policy */}
          <section className="bg-surface-primary rounded-2xl border border-border-default overflow-hidden shadow-2xs">
            <button
              type="button"
              aria-expanded={openSections.warranty}
              onClick={() => toggleSection("warranty")}
              className="w-full p-5 flex items-center justify-between text-left bg-surface-secondary border-b border-border-subtle"
            >
              <h2 className="text-base font-extrabold text-text-primary flex items-center gap-2">
                <Award size={16} className="text-text-success" />
                <span>Warranty &amp; Return Policy</span>
              </h2>
              <ChevronDown
                size={18}
                className={`text-text-secondary transition-transform ${
                  openSections.warranty ? "rotate-180" : ""
                }`}
              />
            </button>
            {openSections.warranty && (
              <div className="p-5 space-y-3 text-xs">
                {product.warrantyDetails ? (
                  <div className="space-y-2">
                    <div className="flex justify-between font-bold text-text-primary">
                      <span>{product.warrantyDetails.provider}</span>
                      <span className="text-text-success">
                        {product.warrantyDetails.durationMonths > 0
                          ? `${product.warrantyDetails.durationMonths} Months`
                          : "Checking Guarantee"}
                      </span>
                    </div>
                    <p className="text-text-secondary">
                      <strong className="text-text-primary">Coverage:</strong>{" "}
                      {product.warrantyDetails.coverage}
                    </p>
                    {product.warrantyDetails.exclusions && (
                      <p className="text-text-secondary">
                        <strong className="text-text-primary">Exclusions:</strong>{" "}
                        {product.warrantyDetails.exclusions}
                      </p>
                    )}
                    {product.warrantyDetails.instructions && (
                      <p className="text-text-secondary">
                        <strong className="text-text-primary">Claim Steps:</strong>{" "}
                        {product.warrantyDetails.instructions}
                      </p>
                    )}
                    {product.warrantyDetails.documentUrl && (
                      <a
                        href={product.warrantyDetails.documentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-text-info font-bold underline"
                      >
                        View Official Warranty Terms ↗
                      </a>
                    )}
                  </div>
                ) : product.warranty ? (
                  <p className="text-text-secondary">{product.warranty}</p>
                ) : (
                  <p className="text-text-secondary">
                    GorkhaKart genuine product inspection guarantee applies upon delivery.
                  </p>
                )}

                <div className="pt-3 border-t border-border-subtle flex items-start gap-2 text-text-secondary">
                  <RotateCcw size={15} className="text-text-info shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-text-primary block">Returns</span>
                    <span>
                      {product.returnPolicySummary ||
                        "Eligible for 7-day return if defective, damaged on arrival, or mismatched with order."}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Usage & Care Instructions */}
          {(product.usageInstructions || product.careInstructions) && (
            <section className="bg-surface-primary rounded-2xl border border-border-default overflow-hidden shadow-2xs">
              <button
                type="button"
                aria-expanded={openSections.care}
                onClick={() => toggleSection("care")}
                className="w-full p-5 flex items-center justify-between text-left bg-surface-secondary border-b border-border-subtle"
              >
                <h2 className="text-base font-extrabold text-text-primary flex items-center gap-2">
                  <Info size={16} className="text-text-info" />
                  <span>Usage &amp; Care Instructions</span>
                </h2>
                <ChevronDown
                  size={18}
                  className={`text-text-secondary transition-transform ${
                    openSections.care ? "rotate-180" : ""
                  }`}
                />
              </button>
              {openSections.care && (
                <div className="p-5 space-y-3 text-xs text-text-secondary">
                  {product.usageInstructions && (
                    <div>
                      <strong className="text-text-primary block mb-1">Usage Guide</strong>
                      <p className="whitespace-pre-line">{product.usageInstructions}</p>
                    </div>
                  )}
                  {product.careInstructions && (
                    <div>
                      <strong className="text-text-primary block mb-1">Care &amp; Storage</strong>
                      <p className="whitespace-pre-line">{product.careInstructions}</p>
                    </div>
                  )}
                </div>
              )}
            </section>
          )}
        </div>
      </div>

      {/* Verified Customer Reviews Panel */}
      <section
        id="customer-reviews"
        aria-labelledby="reviews-heading"
        className="bg-surface-primary rounded-2xl border border-border-default p-6 space-y-6 shadow-2xs"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-border-subtle">
          <div>
            <h2 id="reviews-heading" className="text-xl font-extrabold text-text-primary">
              Customer Reviews &amp; Ratings
            </h2>
            <p className="text-xs text-text-secondary">
              Only buyers with a delivered GorkhaKart order can submit verified reviews.
            </p>
          </div>
          <button
            type="button"
            onClick={handleOpenWriteReview}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-border-default bg-surface-secondary hover:bg-surface-elevated text-xs font-bold text-text-primary transition-colors self-start md:self-auto"
          >
            {showWriteReview ? "Close Review Form" : "Write a Verified Review"}
          </button>
        </div>

        {/* Review Submission Panel */}
        {showWriteReview && (
          <div className="p-4 rounded-xl bg-surface-secondary border border-border-default space-y-4">
            {reviewEligibility && !reviewEligibility.eligible ? (
              <div className="text-xs text-text-secondary flex items-start gap-2">
                <Info size={16} className="text-text-info shrink-0 mt-0.5" />
                <span>{reviewEligibility.reason}</span>
              </div>
            ) : (
              <form onSubmit={handleSubmitReview} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-text-primary block mb-1">
                      Rating (1 to 5 Stars)
                    </label>
                    <select
                      value={reviewRatingInput}
                      onChange={(e) => setReviewRatingInput(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg border border-border-default bg-surface-primary text-xs text-text-primary"
                    >
                      {[5, 4, 3, 2, 1].map((r) => (
                        <option key={r} value={r}>
                          {r} {r === 1 ? "Star" : "Stars"}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <FloatingInput
                      type="text"
                      label="Review Title"
                      required
                      minLength={2}
                      maxLength={140}
                      value={reviewTitleInput}
                      onChange={(e) => setReviewTitleInput(e.target.value)}
                      placeholder="Summarize your experience"
                      className="text-xs bg-surface-primary"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-bold text-text-primary block mb-1">
                    Review Details
                  </label>
                  <textarea
                    required
                    minLength={5}
                    maxLength={2000}
                    rows={3}
                    value={reviewBodyInput}
                    onChange={(e) => setReviewBodyInput(e.target.value)}
                    placeholder="Share build quality, delivery condition, and usage notes..."
                    className="w-full px-3 py-2 rounded-lg border border-border-default bg-surface-primary text-xs text-text-primary"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <FloatingInput
                    type="url"
                    label="Optional Photo URL (HTTPS)"
                    value={reviewMediaUrlInput}
                    onChange={(e) => setReviewMediaUrlInput(e.target.value)}
                    placeholder="https://..."
                    className="text-xs bg-surface-primary"
                  />
                  <FloatingInput
                    type="text"
                    label="Photo Description (Alt Text)"
                    value={reviewMediaAltInput}
                    onChange={(e) => setReviewMediaAltInput(e.target.value)}
                    placeholder="Product photo on desk"
                    className="text-xs bg-surface-primary"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="min-h-[42px] px-5 py-2 rounded-xl btn-primary-orange text-xs font-bold"
                >
                  {submittingReview ? "Submitting..." : "Submit Verified Review"}
                </button>
              </form>
            )}
            {reviewSubmitMessage && (
              <p role="status" className="text-xs font-semibold text-text-info">
                {reviewSubmitMessage}
              </p>
            )}
          </div>
        )}

        {/* Rating Breakdown & Filters */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          <div className="md:col-span-4 p-4 rounded-xl bg-surface-secondary border border-border-default space-y-3">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-text-primary">
                {ratingSummary.averageRating !== null
                  ? ratingSummary.averageRating.toFixed(1)
                  : "—"}
              </span>
              <span className="text-xs text-text-secondary">
                {ratingSummary.reviewCount > 0
                  ? `out of 5 (${ratingSummary.reviewCount} ${ratingSummary.reviewCount === 1 ? "review" : "reviews"})`
                  : "No ratings yet"}
              </span>
            </div>

            <div className="space-y-1.5">
              {([5, 4, 3, 2, 1] as const).map((star) => {
                const count = ratingSummary.breakdown?.[star] ?? 0;
                const pct =
                  ratingSummary.reviewCount > 0
                    ? Math.round((count / ratingSummary.reviewCount) * 100)
                    : 0;
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() => {
                      const nextRating = reviewFilterRating === star ? "ALL" : star;
                      setReviewFilterRating(nextRating);
                      setReviewPage(1);
                      void loadFilteredReviews({ page: 1, rating: nextRating });
                    }}
                    className={`w-full flex items-center gap-2 text-xs py-1 rounded transition-colors ${
                      reviewFilterRating === star
                        ? "font-bold text-text-info"
                        : "text-text-secondary hover:text-text-primary"
                    }`}
                  >
                    <span className="w-10 text-left">{star}★</span>
                    <div className="flex-1 h-2 rounded-full bg-surface-primary border border-border-subtle overflow-hidden">
                      <div
                        className="h-full bg-accent-warning"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-8 text-right font-mono">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Review Controls & List */}
          <div className="md:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Sort reviews"
                  value={reviewSort}
                  onChange={(e) => {
                    const nextSort = e.target.value as "newest" | "highest" | "lowest";
                    setReviewSort(nextSort);
                    setReviewPage(1);
                    void loadFilteredReviews({ page: 1, sort: nextSort });
                  }}
                  className="px-3 py-1.5 rounded-lg border border-border-default bg-surface-secondary text-xs text-text-primary"
                >
                  <option value="newest">Newest First</option>
                  <option value="highest">Highest Rated</option>
                  <option value="lowest">Lowest Rated</option>
                </select>
                <label className="inline-flex items-center gap-1.5 text-xs text-text-secondary cursor-pointer">
                  <input
                    type="checkbox"
                    checked={reviewVerifiedOnly}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setReviewVerifiedOnly(next);
                      setReviewPage(1);
                      void loadFilteredReviews({ page: 1, verifiedOnly: next });
                    }}
                  />
                  <span>Verified buyers only</span>
                </label>
              </div>
              {reviewFilterRating !== "ALL" && (
                <button
                  type="button"
                  onClick={() => {
                    setReviewFilterRating("ALL");
                    void loadFilteredReviews({ page: 1, rating: "ALL" });
                  }}
                  className="text-xs text-text-info underline"
                >
                  Clear {reviewFilterRating}★ filter
                </button>
              )}
            </div>

            {reportFeedback && (
              <p role="status" className="text-xs font-medium text-text-info">
                {reportFeedback}
              </p>
            )}

            {reviewsLoading ? (
              <div className="p-6 text-center text-xs text-text-secondary flex items-center justify-center gap-2">
                <Loader2 size={16} className="animate-spin" /> Loading customer reviews...
              </div>
            ) : reviewsError ? (
              <div
                role="alert"
                className="p-4 rounded-xl bg-surface-danger-soft border border-border-default text-xs text-text-danger"
              >
                {reviewsError}
              </div>
            ) : reviews.length === 0 ? (
              <div className="p-8 rounded-xl bg-surface-secondary border border-border-default text-center space-y-1">
                <p className="text-sm font-bold text-text-primary">No verified reviews yet</p>
                <p className="text-xs text-text-secondary">
                  Reviews appear here strictly from customers whose orders have been delivered.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {reviews.map((rev) => (
                  <article
                    key={rev.id}
                    className="p-4 rounded-xl bg-surface-secondary border border-border-default space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-xs text-text-primary">
                          {rev.authorName}
                        </span>
                        {(rev.verifiedPurchase || rev.isVerifiedPurchase) && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-surface-success-soft text-text-success border border-border-default">
                            <CheckCircle2 size={11} /> Verified Purchase
                          </span>
                        )}
                        {rev.district && (
                          <span className="text-[11px] text-text-muted">· {rev.district}</span>
                        )}
                      </div>
                      <span className="text-[11px] text-text-muted">
                        {new Date(rev.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-text-warning">
                        {"★".repeat(Math.round(rev.rating))}
                        {"☆".repeat(5 - Math.round(rev.rating))}
                      </span>
                      {rev.title && (
                        <h3 className="text-xs font-bold text-text-primary">{rev.title}</h3>
                      )}
                    </div>

                    <p className="text-xs text-text-secondary leading-relaxed">
                      {rev.body || rev.comment}
                    </p>

                    {rev.media && rev.media.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {rev.media.map((m) => (
                          <a
                            key={m.id}
                            href={m.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-16 h-16 rounded-lg overflow-hidden border border-border-default block relative bg-surface-primary"
                          >
                            <ProductImage
                              src={m.url}
                              alt={m.altText || "Customer review media"}
                              fill
                              className="object-cover"
                            />
                          </a>
                        ))}
                      </div>
                    )}

                    {rev.adminResponse && (
                      <div className="mt-2 p-2.5 rounded-lg bg-surface-primary border border-border-default text-xs">
                        <span className="font-bold text-text-info block">
                          Store Response
                        </span>
                        <span className="text-text-secondary">{rev.adminResponse}</span>
                      </div>
                    )}

                    <div className="pt-1 flex justify-end">
                      <button
                        type="button"
                        disabled={Boolean(reportedIds[rev.id])}
                        onClick={() => handleReportReview(rev.id)}
                        className="text-[11px] text-text-muted hover:text-text-danger inline-flex items-center gap-1 disabled:opacity-50"
                      >
                        <Flag size={11} />
                        <span>{reportedIds[rev.id] ? "Reported" : "Report abuse"}</span>
                      </button>
                    </div>
                  </article>
                ))}

                {reviewTotalPages > 1 && (
                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      disabled={reviewPage <= 1}
                      onClick={() => {
                        const prev = Math.max(1, reviewPage - 1);
                        setReviewPage(prev);
                        void loadFilteredReviews({ page: prev });
                      }}
                      className="px-3 py-1.5 rounded-lg border border-border-default text-xs text-text-primary disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <span className="text-xs text-text-secondary">
                      Page {reviewPage} of {reviewTotalPages}
                    </span>
                    <button
                      type="button"
                      disabled={reviewPage >= reviewTotalPages}
                      onClick={() => {
                        const next = Math.min(reviewTotalPages, reviewPage + 1);
                        setReviewPage(next);
                        void loadFilteredReviews({ page: next });
                      }}
                      className="px-3 py-1.5 rounded-lg border border-border-default text-xs text-text-primary disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Fullscreen Lightbox Dialog */}
      {isLightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Fullscreen product gallery"
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setIsLightboxOpen(false)}
            aria-label="Close fullscreen view"
            className="min-w-[44px] min-h-[44px] absolute top-4 right-4 p-2.5 rounded-full bg-surface-primary text-text-primary border border-border-default"
          >
            <X size={20} />
          </button>
          {galleryImages.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setActiveImageIdx(
                    (prev) => (prev - 1 + galleryImages.length) % galleryImages.length
                  )
                }
                aria-label="Previous lightbox image"
                className="min-w-[44px] min-h-[44px] absolute left-4 p-2.5 rounded-full bg-surface-primary text-text-primary border border-border-default"
              >
                <ChevronLeft size={20} />
              </button>
              <button
                type="button"
                onClick={() => setActiveImageIdx((prev) => (prev + 1) % galleryImages.length)}
                aria-label="Next lightbox image"
                className="min-w-[44px] min-h-[44px] absolute right-4 p-2.5 rounded-full bg-surface-primary text-text-primary border border-border-default"
              >
                <ChevronRight size={20} />
              </button>
            </>
          )}
          <div className="max-w-3xl max-h-[85vh] w-full flex flex-col items-center gap-3">
            <img
              src={currentImgUrl}
              alt={activeImageObj?.altText || product.name}
              className="max-h-[75vh] w-auto object-contain rounded-xl bg-surface-primary p-2"
            />
            <p className="text-xs text-white/90">
              {activeImageObj?.altText || product.name} ({activeImageIdx + 1} / {galleryImages.length})
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
