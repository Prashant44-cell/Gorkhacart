import type { Metadata } from "next";
import { Product } from "@gorkhakart/shared";
import { ProductImage as Image } from "@/components/ProductImage";
import { ProductCard } from "@/components/ProductCard";
import Link from "next/link";
import { 
  ArrowLeft, 
  Check, 
  ShieldCheck, 
  Truck, 
  CreditCard, 
  RotateCcw, 
  Star,
  MapPin,
  Share2,
  Heart,
  Store,
  Calculator,
  FileText
} from "lucide-react";
import { AddToCartButton } from "@/components/AddToCartButton";

interface ProductPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { id } = await params;
  const product = await getProduct(id);

  if (!product) {
    return {
      title: "Product Not Found | Gorkhacart Nepal 🇳🇵",
      description: "The requested item is no longer available on Gorkhacart Nepal.",
    };
  }

  const cleanTitle = `${product.name.slice(0, 36)} | Gorkhacart Nepal 🇳🇵`;
  const cleanDescription = (product.description || `Buy ${product.name} online in Nepal at best price with Cash on Delivery across 77 districts.`).slice(0, 155);
  const imageUrl = product.images?.[0] || "/logo.png";

  return {
    title: cleanTitle,
    description: cleanDescription,
    alternates: {
      canonical: `/catalog/${product.id}`,
    },
    openGraph: {
      title: cleanTitle,
      description: cleanDescription,
      images: [{ url: imageUrl, alt: product.name }],
    },
    twitter: {
      card: "summary_large_image",
      title: cleanTitle,
      description: cleanDescription,
      images: [imageUrl],
    },
  };
}

async function getProduct(id: string): Promise<Product | null> {
  try {
    const { webCatalogStore } = await import("@/lib/catalog-store");
    const found = webCatalogStore.getProductByIdOrSku(id);
    if (found) return found;
  } catch (e) {
    // fallback
  }

  try {
    const port = process.env.PORT || "3000";
    const API_URL = process.env.NEXT_PUBLIC_API_URL || `http://localhost:${port}/api`;
    const res = await fetch(`${API_URL}/catalog/products/${id}`, { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data?.data) return data.data;
    }
  } catch (error) {
    // fallback
  }
  return null;
}

async function getRelatedProducts(currentId: string, category?: string): Promise<Product[]> {
  try {
    const { webCatalogStore } = await import("@/lib/catalog-store");
    const all = webCatalogStore.getProducts();
    if (all && all.length > 0) {
      const related = all.filter((p) => p.id !== currentId);
      if (category) {
        const sameCategory = related.filter(
          (p) => p.category.toLowerCase() === category.toLowerCase()
        );
        if (sameCategory.length > 0) {
          return sameCategory.slice(0, 4);
        }
      }
      return related.slice(0, 4);
    }
  } catch (e) {
    // fallback
  }
  return [];
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { id } = await params;
  const product = await getProduct(id);

  if (!product) {
    return (
      <div className="container mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-gray-900">Product Not Found</h1>
        <p className="text-xs text-gray-500">The gadget or product you are looking for is no longer available.</p>
        <Link
          href="/catalog"
          className="inline-block px-6 py-2.5 bg-sky-500 text-white rounded-xl text-xs font-bold hover:bg-sky-600 transition-colors shadow-sm"
        >
          Return to Catalog
        </Link>
      </div>
    );
  }

  const relatedProducts = await getRelatedProducts(product.id, product.category);

  const imageUrl =
    product.images && product.images.length > 0
      ? product.images[0]
      : "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&q=80&w=1200";

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://gorkhakart.com";

  const productSchema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    image: [imageUrl],
    description: product.description || product.name,
    sku: product.sku || product.id,
    mpn: product.id,
    brand: {
      "@type": "Brand",
      name: product.brand || "Gorkhacart",
    },
    offers: {
      "@type": "Offer",
      url: `${siteUrl}/catalog/${product.id}`,
      priceCurrency: "NPR",
      price: product.basePrice,
      priceValidUntil: "2027-12-31",
      itemCondition: "https://schema.org/NewCondition",
      availability: (product.totalStock ?? 0) > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      seller: {
        "@type": "Organization",
        name: product.sellerName || product.sellerShop?.name || "Verified Nepali Merchant",
      },
    },
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: product.sellerShop?.rating || 4.8,
      reviewCount: 28,
    },
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: siteUrl,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Catalog",
        item: `${siteUrl}/catalog`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: product.category,
        item: `${siteUrl}/catalog?category=${encodeURIComponent(product.category.toLowerCase())}`,
      },
      {
        "@type": "ListItem",
        position: 4,
        name: product.name,
        item: `${siteUrl}/catalog/${product.id}`,
      },
    ],
  };

  return (
    <div className="container mx-auto px-4 py-6 space-y-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-xs text-gray-500">
        <Link href="/" className="hover:text-sky-600">Home</Link>
        <span>/</span>
        <Link href="/catalog" className="hover:text-sky-600">Catalog</Link>
        <span>/</span>
        <span className="text-gray-800 font-medium truncate max-w-xs">{product.name}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Product Image Box */}
        <div className="lg:col-span-5 bg-white p-6 rounded-3xl border border-gray-200 shadow-2xs space-y-4">
          <div className="relative aspect-square w-full rounded-2xl overflow-hidden bg-gray-50 border border-gray-100">
            <Image
              src={imageUrl}
              alt={product.name}
              fill
              priority
              className="object-contain"
            />
            {product.madeInNepal && (
              <div className="absolute top-3 left-3 bg-emerald-600 text-white text-xs font-bold px-2.5 py-0.5 rounded-full shadow-2xs flex items-center gap-1">
                <span>🇳🇵</span> Made in Nepal
              </div>
            )}
          </div>

          <div className="flex items-center justify-end text-xs text-gray-500 pt-2 border-t border-gray-100">
            <div className="flex items-center gap-3">
              <button className="flex items-center gap-1 hover:text-sky-600">
                <Heart size={14} /> Wishlist
              </button>
              <button className="flex items-center gap-1 hover:text-sky-600">
                <Share2 size={14} /> Share
              </button>
            </div>
          </div>
        </div>

        {/* Center: Details & Pricing */}
        <div className="lg:col-span-4 bg-white p-6 rounded-3xl border border-gray-200 shadow-2xs space-y-5">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-extrabold text-sky-800 uppercase tracking-wider bg-sky-50 px-2 py-0.5 rounded border border-sky-200">
                {product.category}
              </span>
              {product.subcategory && (
                <span className="text-xs font-semibold text-gray-500">
                  • {product.subcategory}
                </span>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900 leading-tight mt-1">
              {product.name}
            </h1>
            <p className="text-xs text-gray-500 mt-1">
              Brand: <span className="font-semibold text-gray-800">{product.brand}</span>
            </p>
          </div>

          {/* Price Block */}
          <div className="p-4 rounded-2xl bg-sky-50/60 border border-sky-100 space-y-1">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-black text-sky-700">
                Rs. {product.basePrice.toLocaleString()}
              </span>
            </div>
            <p className="text-[11px] text-gray-600">
              Listed product price.
            </p>
          </div>

          {/* Delivery & Store Policies */}
          <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200 space-y-2 text-xs">
            <div className="flex items-center justify-between pb-1.5 border-b border-gray-200">
              <span className="font-bold text-gray-800 flex items-center gap-1.5">
                <Truck size={14} className="text-sky-600" />
                <span>Delivery & Store Policies</span>
              </span>
              <span className="text-[10px] text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded">
                Verified
              </span>
            </div>
            <div className="space-y-1.5 text-[11px] text-gray-600">
              <div className="flex justify-between">
                <span>Delivery Charge:</span>
                <span className="font-bold text-gray-800">Calculated at Checkout by Address</span>
              </div>
              <div className="flex justify-between">
                <span>Platform Charge:</span>
                <span className="font-bold text-gray-800">Rs. 10</span>
              </div>
              <div className="flex justify-between pt-1 border-t border-gray-200">
                <span>Taxes:</span>
                <span className="font-bold text-emerald-700">All Taxes Included</span>
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wider">
              Product Overview
            </h3>
            <p className="text-xs text-gray-600 leading-relaxed">
              {product.description}
            </p>
          </div>

          {/* Technical Specs */}
          {product.specs && Object.keys(product.specs).length > 0 && (
            <div className="space-y-2 pt-2 border-t border-gray-100">
              <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wider">
                Specifications
              </h3>
              <div className="space-y-1">
                {Object.entries(product.specs).map(([key, value]) => (
                  <div key={key} className="flex justify-between text-xs py-1 border-b border-gray-50">
                    <span className="text-gray-500">{key}:</span>
                    <span className="font-semibold text-gray-800">{String(value)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Action */}
          <div className="pt-2">
            <AddToCartButton product={product} />
          </div>
        </div>

        {/* Right: Seller Shop Card & Nepal Delivery Info */}
        <div className="lg:col-span-3 space-y-4">
          <div className="bg-white p-5 rounded-3xl border border-gray-200 space-y-3">
            <h3 className="font-semibold">Sold by Gorkhacart</h3>
            <Link href="/catalog" className="text-sky-800 underline">Browse more products</Link>
          </div>

          {/* Delivery Options */}
          <div className="bg-white p-5 rounded-3xl border border-gray-200 shadow-2xs space-y-4">
            <h3 className="font-bold text-xs text-gray-800 uppercase tracking-wider">
              Delivery Options in Nepal
            </h3>

            <div className="flex items-start gap-3 text-xs text-gray-700">
              <MapPin size={18} className="text-sky-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-gray-900">Bagmati, Kathmandu Valley</p>
                <p className="text-[11px] text-gray-500">Fast doorstep courier delivery</p>
              </div>
            </div>

            <div className="p-3 bg-gray-50 rounded-xl space-y-2 border border-gray-100">
              <div className="flex items-center justify-between text-xs font-bold text-gray-800">
                <span className="flex items-center gap-1.5">
                  <Truck size={14} className="text-emerald-600" /> Standard Courier
                </span>
                <span className="text-emerald-700">Rs. 100</span>
              </div>
              <p className="text-[11px] text-gray-500">
                Delivered in 24-48 hours inside valley. Free on orders above Rs. 2,500.
              </p>
            </div>

            <div className="flex items-center gap-2.5 text-xs text-gray-700">
              <CreditCard size={16} className="text-purple-600 shrink-0" />
              <span>Cash on Delivery (COD) Available</span>
            </div>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-gray-200 shadow-2xs space-y-3">
            <h3 className="font-bold text-xs text-gray-800 uppercase tracking-wider">
              Service Guarantee
            </h3>
            <div className="flex items-start gap-2.5 text-xs text-gray-600">
              <ShieldCheck size={16} className="text-emerald-600 shrink-0 mt-0.5" />
              <span>Product information is shown above.</span>
            </div>
            <div className="flex items-start gap-2.5 text-xs text-gray-600">
              <RotateCcw size={16} className="text-amber-600 shrink-0 mt-0.5" />
              <span>Returns information is being prepared.</span>
            </div>
          </div>
        </div>
      </div>

      {/* Recommended / Related Products from Catalogue */}
      {relatedProducts.length > 0 && (
        <section className="pt-8 border-t border-gray-200 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-extrabold text-gray-900">
                You May Also Like
              </h2>
              <p className="text-xs text-gray-500">
                Related items from our marketplace
              </p>
            </div>
            <Link
              href="/catalog"
              className="text-xs font-bold text-sky-700 hover:text-sky-900 transition-colors"
            >
              View More →
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {relatedProducts.map((relProduct) => (
              <ProductCard key={relProduct.id} product={relProduct} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
