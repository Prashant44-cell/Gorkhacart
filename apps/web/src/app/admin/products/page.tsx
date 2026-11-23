"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAdminAuthStore } from "@/store/adminAuthStore";
import {
  calculateNepalTax,
  NepalTaxCalculation,
  Product,
} from "@gorkhakart/shared";
import {
  Calculator,
  CheckCircle2,
  Plus,
  Trash2,
  ExternalLink,
  ArrowLeft,
  Tag,
  ShieldCheck,
  RefreshCw,
  Package,
  Image as ImageIcon,
  Loader2,
  AlertCircle,
} from "lucide-react";
import clsx from "clsx";
import { ProductImage } from "@/components/ProductImage";

export default function AdminProductsPage() {
  const router = useRouter();
  const { user, ready } = useAdminAuthStore();

  // Fresh Form Fields
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [subcategory, setSubcategory] = useState("");
  const [basePrice, setBasePrice] = useState<number>(1000);
  const [totalStock, setTotalStock] = useState<number>(10);
  const [brand, setBrand] = useState("");
  const [sku, setSku] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [madeInNepal, setMadeInNepal] = useState(true);

  // Dynamic active categories fetched from existing items
  const [existingCategories, setExistingCategories] = useState<Array<{ name: string; slug: string }>>([]);

  // Specifications
  const [specs, setSpecs] = useState<Array<{ key: string; value: string }>>([
    { key: "Origin", value: "Nepal 🇳🇵" }
  ]);

  // Submission & Action State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [createdProduct, setCreatedProduct] = useState<Product | null>(null);
  const [listedProducts, setListedProducts] = useState<Product[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Enforce admin permission on client
  useEffect(() => {
    if (ready && (!user || user.role !== "admin")) {
      router.replace("/admin-login");
    }
  }, [user, ready, router]);

  // Fetch active categories
  const fetchCategories = async () => {
    try {
      const res = await fetch("/api/catalog/categories");
      if (res.ok) {
        const json = await res.json();
        if (json?.data && Array.isArray(json.data)) {
          setExistingCategories(json.data);
        }
      }
    } catch {
      // Ignore background fetch error
    }
  };

  // Load catalog products with cache-busting
  const fetchProducts = async () => {
    try {
      setLoadingItems(true);
      const res = await fetch(`/api/catalog/products?_t=${Date.now()}`, {
        cache: "no-store",
        headers: {
          "Cache-Control": "no-cache",
        },
      });
      if (res.ok) {
        const json = await res.json();
        if (json?.data?.items) {
          setListedProducts(json.data.items);
        }
      }
    } catch {
      // Ignore background fetch error
    } finally {
      setLoadingItems(false);
    }
  };

  useEffect(() => {
    fetchCategories();
    fetchProducts();
  }, []);

  // Auto-generate SKU
  useEffect(() => {
    if (name.trim()) {
      const catCode = (category || "GEN").slice(0, 3).toUpperCase().replace(/[^A-Z]/g, "G");
      const cleanName = name.trim().slice(0, 4).toUpperCase().replace(/[^A-Z0-9]/g, "X");
      const randomSuffix = Math.floor(100 + Math.random() * 900);
      setSku(`GK-${catCode}-${cleanName}${randomSuffix}`);
    }
  }, [name, category]);

  // Tax calculation
  const taxCalculation: NepalTaxCalculation = calculateNepalTax(category || "General", basePrice || 0);

  const handleAddSpecRow = () => {
    setSpecs([...specs, { key: "", value: "" }]);
  };

  const handleRemoveSpecRow = (idx: number) => {
    setSpecs(specs.filter((_, i) => i !== idx));
  };

  const handleSpecChange = (idx: number, field: "key" | "value", val: string) => {
    const updated = [...specs];
    updated[idx][field] = val;
    setSpecs(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      alert("Please enter a product title");
      return;
    }
    if (!category.trim()) {
      alert("Please enter a category for this item");
      return;
    }

    setIsSubmitting(true);
    setSuccessMessage("");
    setCreatedProduct(null);

    try {
      const specsRecord: Record<string, string> = {};
      specs.forEach((s) => {
        if (s.key.trim() && s.value.trim()) {
          specsRecord[s.key.trim()] = s.value.trim();
        }
      });

      const fallbackImage = "/product-placeholder.svg";

      const payload = {
        name: name.trim(),
        description: description.trim(),
        basePrice: Number(basePrice) || 100,
        category: category.trim(),
        subcategory: subcategory.trim() || undefined,
        brand: brand.trim() || "Gorkhacart",
        sku: sku.trim() || `GK-${Date.now().toString().slice(-6)}`,
        totalStock: Number(totalStock) || 10,
        images: [imageUrl.trim() || fallbackImage],
        specs: specsRecord,
        madeInNepal,
      };

      const res = await fetch("/api/catalog/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to create product");

      setCreatedProduct(json.data);
      setSuccessMessage(`Item "${name}" published successfully! Category "${category}" is now live in the marketplace.`);

      // Refresh list & categories
      fetchProducts();
      fetchCategories();

      // Reset form
      setName("");
      setDescription("");
      setImageUrl("");
    } catch (err: unknown) {
      alert("Error adding product: " + (err instanceof Error ? err.message : "Unknown error"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteProduct = async (id: string, prodName: string) => {
    if (deletingId) return; // Prevent duplicate/concurrent delete requests

    const confirmed = confirm(
      `Are you sure you want to remove "${prodName}" from the catalog? This will prevent new customer purchases.`
    );
    if (!confirmed) return;

    setDeletingId(id);
    setActionError(null);
    setActionSuccess(null);

    try {
      const res = await fetch(`/api/catalog/products?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-cache",
        },
        body: JSON.stringify({ id }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.error || `Failed to delete product (HTTP ${res.status})`);
      }

      // Update the Admin list only after the server confirms success
      setListedProducts((prev) => prev.filter((p) => p.id !== id && p.sku !== id));
      setActionSuccess(data.message || `Product "${prodName}" was removed from the catalog.`);

      // Refresh in background to ensure total sync with server state
      await Promise.all([fetchProducts(), fetchCategories()]);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to delete product";
      setActionError(msg);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="container mx-auto px-4 py-6 max-w-6xl space-y-6">
      {/* Admin Header Navigation Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/90 shadow-2xs flex flex-col md:flex-row items-start md:items-center justify-between gap-5 relative overflow-hidden">
        <div className="flex items-center gap-4">
          <div className="w-13 h-13 rounded-2xl bg-[#EAF5FF] text-[#0284c7] flex items-center justify-center font-bold text-xl border border-[#D6EBFF] shrink-0 shadow-2xs">
            <Package size={26} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-[#0284c7] bg-[#EAF5FF] px-2.5 py-0.5 rounded-full border border-[#D6EBFF]">
                Catalog Operations
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-[#263746] tracking-tight mt-1">
              Product &amp; Catalog Manager
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Add new catalog products, update inventory stock, and manage live Nepal marketplace listings.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors min-h-[44px]"
          >
            <ArrowLeft size={15} />
            <span>Admin Dashboard</span>
          </Link>
          <button
            type="button"
            onClick={() => {
              fetchProducts();
              fetchCategories();
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#EAF5FF] hover:bg-[#D6EBFF] text-[#0284c7] border border-[#D6EBFF] font-bold text-xs rounded-xl transition-colors min-h-[44px]"
          >
            <RefreshCw size={15} className={loadingItems ? "animate-spin" : ""} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Action Error Banner */}
      {actionError && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 flex items-center justify-between gap-3 shadow-2xs animate-in fade-in">
          <div className="flex items-center gap-2.5">
            <AlertCircle size={18} className="text-rose-600 shrink-0" />
            <span className="text-xs font-bold">{actionError}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="text-rose-600 hover:text-rose-800 text-xs font-bold px-2 py-1"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Action Success Banner */}
      {actionSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center justify-between gap-3 shadow-2xs animate-in fade-in">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
            <span className="text-xs font-bold">{actionSuccess}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionSuccess(null)}
            className="text-emerald-700 hover:text-emerald-900 text-xs font-bold px-2 py-1"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Success Banner After Adding Item */}
      {successMessage && createdProduct && (
        <div className="p-5 rounded-3xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-2xs animate-in fade-in">
          <div className="flex items-center gap-3">
            <CheckCircle2 size={24} className="text-emerald-600 shrink-0" />
            <div>
              <h3 className="font-bold text-sm text-[#263746]">{successMessage}</h3>
              <p className="text-xs text-emerald-700 mt-0.5">
                Category: <span className="font-bold">{createdProduct.category}</span> • 
                Selling Price: <span className="font-bold">Rs. {createdProduct.basePrice.toLocaleString()}</span>
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Link
              href={`/catalog/${createdProduct.id}`}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-2xs transition-all"
            >
              <span>View in Store</span>
              <ExternalLink size={14} />
            </Link>
            <Link
              href="/catalog"
              className="px-4 py-2 bg-white hover:bg-emerald-100 text-emerald-900 border border-emerald-300 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-all"
            >
              <span>Browse Catalog</span>
            </Link>
          </div>
        </div>
      )}

      {/* Main Form Layout: 7 Cols Editor / 5 Cols Price & Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Form: Product Inputs */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/90 shadow-2xs space-y-6">
          <div>
            <h2 className="text-lg font-black text-[#263746]">Add New Marketplace Item</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Categories are created fresh when you list new products.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* 1. Title */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Product Title / Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Handcrafted Brass Singing Bowl, Organic Ilam Tea"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:border-[#0284c7] focus:ring-2 focus:ring-[#0284c7] outline-none text-[#263746] bg-slate-50/50"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            {/* 2. Description */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Item Description
              </label>
              <textarea
                rows={3}
                placeholder="Describe product highlights, materials, size, and origin..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:border-[#0284c7] focus:ring-2 focus:ring-[#0284c7] outline-none text-[#263746] bg-slate-50/50 resize-none"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            {/* 3. Fresh Category & Subcategory Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 p-4 rounded-2xl bg-[#EAF5FF]/40 border border-[#D6EBFF]">
              <div>
                <label className="block text-xs font-bold text-[#125B96] uppercase tracking-wider mb-1 flex items-center justify-between">
                  <span>Category * (Adds Fresh)</span>
                </label>
                <div className="relative">
                  <Tag className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
                  <input
                    type="text"
                    required
                    list="active-category-list"
                    placeholder="e.g. Handicrafts, Gifts, Clothing"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-[#D6EBFF] text-xs font-bold text-[#263746] focus:border-[#0284c7] focus:ring-2 focus:ring-[#0284c7] outline-none"
                  />
                  <datalist id="active-category-list">
                    {existingCategories.map((c) => (
                      <option key={c.slug} value={c.name} />
                    ))}
                  </datalist>
                </div>
                <p className="text-[10px] text-slate-500 mt-1">
                  Type any category. It will be added fresh to the catalog.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#125B96] uppercase tracking-wider mb-1">
                  Subcategory (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Wooden Statues, Organic Spices"
                  value={subcategory}
                  onChange={(e) => setSubcategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#D6EBFF] text-xs font-medium text-[#263746] focus:border-[#0284c7] focus:ring-2 focus:ring-[#0284c7] outline-none"
                />
              </div>
            </div>

            {/* 4. Price & Total Stock */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Base Price (NPR Rs.) *
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  value={basePrice}
                  onChange={(e) => setBasePrice(Math.max(1, Number(e.target.value)))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-[#263746] focus:border-[#0284c7] focus:ring-2 focus:ring-[#0284c7] outline-none bg-slate-50/50"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Available Stock *
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  value={totalStock}
                  onChange={(e) => setTotalStock(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-[#263746] focus:border-[#0284c7] focus:ring-2 focus:ring-[#0284c7] outline-none bg-slate-50/50"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Brand / Maker
                </label>
                <input
                  type="text"
                  placeholder="e.g. Himalayan Crafts"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-[#263746] focus:border-[#0284c7] focus:ring-2 focus:ring-[#0284c7] outline-none bg-slate-50/50"
                />
              </div>
            </div>

            {/* 5. Product Image URL */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Image Link / URL (Optional)
              </label>
              <input
                type="url"
                placeholder="https://images.unsplash.com/..."
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-[#263746] focus:border-[#0284c7] focus:ring-2 focus:ring-[#0284c7] outline-none bg-slate-50/50"
              />
            </div>

            {/* 6. Specifications rows */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Specifications
                </label>
                <button
                  type="button"
                  onClick={handleAddSpecRow}
                  className="text-xs text-[#0284c7] font-bold hover:underline inline-flex items-center gap-1"
                >
                  <Plus size={14} /> Add Specification
                </button>
              </div>

              {specs.map((spec, sIdx) => (
                <div key={sIdx} className="flex gap-2 items-center">
                  <input
                    type="text"
                    placeholder="Key (e.g. Material, Color)"
                    value={spec.key}
                    onChange={(e) => handleSpecChange(sIdx, "key", e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs text-[#263746] outline-none focus:border-[#0284c7] focus:ring-2 focus:ring-[#0284c7] bg-slate-50/50"
                  />
                  <input
                    type="text"
                    placeholder="Value (e.g. Brass, Natural)"
                    value={spec.value}
                    onChange={(e) => handleSpecChange(sIdx, "value", e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs text-[#263746] outline-none focus:border-[#0284c7] focus:ring-2 focus:ring-[#0284c7] bg-slate-50/50"
                  />
                  {specs.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveSpecRow(sIdx)}
                      className="p-2 text-slate-400 hover:text-rose-500 rounded-lg transition-colors"
                      aria-label="Remove spec"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* 7. Made in Nepal Switch */}
            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-200">
              <div className="flex items-center gap-2.5">
                <span className="text-xl">🇳🇵</span>
                <div>
                  <h4 className="text-xs font-bold text-[#263746]">Genuine Made in Nepal Product</h4>
                  <p className="text-[11px] text-slate-500">Highlighted in the Nepal Initiative Showcase</p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={madeInNepal}
                onChange={(e) => setMadeInNepal(e.target.checked)}
                className="w-4 h-4 text-[#0284c7] rounded focus:ring-[#0284c7] cursor-pointer"
              />
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 bg-[#F85606] hover:bg-[#e04e05] text-white font-black text-sm rounded-xl transition-all shadow-xs flex items-center justify-center gap-2 disabled:opacity-50 min-h-[46px] focus:outline-none focus:ring-2 focus:ring-[#F85606]"
            >
              {isSubmitting ? (
                <span>Publishing to Marketplace...</span>
              ) : (
                <>
                  <Plus size={18} />
                  <span>Publish Item &amp; Activate Category</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right Side: Price Breakdown & Card Preview */}
        <div className="lg:col-span-5 space-y-6">
          {/* Price Breakdown Card */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-2xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center justify-center font-bold">
                  <Calculator size={18} />
                </div>
                <div>
                  <h3 className="font-black text-xs text-[#263746]">Price &amp; Tax Breakdown</h3>
                  <p className="text-[10px] text-slate-400">All prices in NPR (Rs.)</p>
                </div>
              </div>
              <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                Official Rates 🇳🇵
              </span>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-600">Base Item Price:</span>
                <span className="font-bold text-[#263746]">Rs. {basePrice.toLocaleString()}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-600">Value Added Tax ({Math.round(taxCalculation.vatRate * 100)}%):</span>
                <span className="font-bold text-[#0284c7]">+ Rs. {taxCalculation.vatAmount.toLocaleString()}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Total Tax:</span>
                <span className="font-bold text-slate-700">Rs. {taxCalculation.totalTax.toLocaleString()}</span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#EAF5FF]/80 border border-[#D6EBFF]">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#125B96]">
                Customer Selling Price (Tax Included):
              </span>
              <div className="text-2xl font-black text-[#263746] mt-0.5">
                Rs. {taxCalculation.customerMrp.toLocaleString()}
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Delivery rates apply based on selected courier partner service coverage.
              </p>
            </div>
          </div>

          {/* Live Card Preview */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-2xs space-y-3">
            <h3 className="font-bold text-xs text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <ImageIcon size={14} className="text-[#0284c7]" />
              <span>Live Store Card Preview</span>
            </h3>
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-2">
              <div className="h-40 bg-slate-200 rounded-xl relative overflow-hidden flex items-center justify-center">
                {imageUrl ? (
                  <ProductImage src={imageUrl} alt={name || "Product"} fill className="object-cover" />
                ) : (
                  <ImageIcon className="text-slate-400" size={32} />
                )}
                {madeInNepal && (
                  <span className="absolute top-2 left-2 bg-emerald-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full z-10 shadow-2xs">
                    🇳🇵 Made in Nepal
                  </span>
                )}
              </div>
              <h4 className="font-black text-sm text-[#263746] truncate">{name || "Your Item Title"}</h4>
              <p className="text-xs text-slate-500 truncate">{category || "Category will appear here"}</p>
              <div className="text-base font-black text-[#0284c7]">
                Rs. {taxCalculation.customerMrp.toLocaleString()}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Catalog Items Management Table */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/90 shadow-2xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-base font-black text-[#263746]">
              Current Catalog Products ({listedProducts.length})
            </h2>
            <p className="text-xs text-slate-500">Live products accessible to shoppers.</p>
          </div>
        </div>

        {listedProducts.length === 0 ? (
          <p className="text-xs text-slate-500 italic py-6 text-center">No items currently listed in the catalog.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/70 text-slate-400 font-extrabold uppercase text-[10px] tracking-wider border-b border-slate-200">
                <tr>
                  <th className="p-3">Product</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Price</th>
                  <th className="p-3">Stock</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {listedProducts.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl overflow-hidden bg-slate-100 relative shrink-0 border border-slate-200">
                          <ProductImage src={p.images?.[0] || "/product-placeholder.svg"} alt={p.name} fill className="object-cover" />
                        </div>
                        <div>
                          <p className="font-bold text-[#263746]">{p.name}</p>
                          <p className="text-[10px] text-slate-400 font-mono">{p.sku}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-3 text-slate-600 font-medium">{p.category}</td>
                    <td className="p-3 font-mono font-bold text-[#0284c7]">Rs. {p.basePrice.toLocaleString()}</td>
                    <td className="p-3 font-semibold text-slate-700">{p.totalStock} units</td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/catalog/${p.id}`}
                          target="_blank"
                          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-colors"
                        >
                          View
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p.id, p.name)}
                          disabled={deletingId !== null}
                          aria-label={`Delete product ${p.name}`}
                          className={clsx(
                            "px-3 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 min-h-[34px]",
                            deletingId === p.id
                              ? "bg-amber-100 text-amber-800 cursor-wait"
                              : deletingId !== null
                              ? "bg-slate-100 text-slate-400 cursor-not-allowed opacity-50"
                              : "bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200"
                          )}
                        >
                          {deletingId === p.id ? (
                            <>
                              <Loader2 size={12} className="animate-spin" />
                              <span>Removing...</span>
                            </>
                          ) : (
                            <>
                              <Trash2 size={12} />
                              <span>Delete</span>
                            </>
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
