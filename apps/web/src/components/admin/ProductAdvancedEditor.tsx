"use client";

import React, { useState } from "react";
import type {
  Product,
  ProductBoxContentRow,
  ProductImageRecord,
  ProductSpecificationRow,
  ProductVariant,
} from "@gorkhakart/shared";
import { AlertCircle, CheckCircle2, Loader2, Plus, Save, Trash2, X } from "lucide-react";

interface ProductAdvancedEditorProps {
  mode: "create" | "edit";
  initialProduct?: Product | null;
  allProducts: Product[];
  onSaved: (saved: Product) => void;
  onCancel?: () => void;
}

export function ProductAdvancedEditor({
  mode,
  initialProduct,
  allProducts,
  onSaved,
  onCancel,
}: ProductAdvancedEditorProps) {
  const [name, setName] = useState(initialProduct?.name || "");
  const [slug, setSlug] = useState(initialProduct?.slug || "");
  const [sku, setSku] = useState(initialProduct?.sku || "");
  const [brand, setBrand] = useState(initialProduct?.brand || "GorkhaKart Artisan");
  const [category, setCategory] = useState(initialProduct?.category || "");
  const [subcategory, setSubcategory] = useState(initialProduct?.subcategory || "");
  const [status, setStatus] = useState<"DRAFT" | "ACTIVE" | "INACTIVE" | "ARCHIVED">(
    initialProduct?.status || "ACTIVE"
  );
  const [basePrice, setBasePrice] = useState<number>(initialProduct?.basePrice || 1200);
  const [compareAtPrice, setCompareAtPrice] = useState<string>(
    initialProduct?.compareAtPrice ? String(initialProduct.compareAtPrice) : ""
  );
  const [taxCategory, setTaxCategory] = useState(initialProduct?.taxCategory || "");
  const [totalStock, setTotalStock] = useState<number>(initialProduct?.totalStock ?? 10);
  const [shortDescription, setShortDescription] = useState(
    initialProduct?.shortDescription || ""
  );
  const [description, setDescription] = useState(initialProduct?.description || "");
  const [madeInNepal, setMadeInNepal] = useState(initialProduct?.madeInNepal !== false);

  // Delivery & sensitivity overrides
  const [deliveryEligible, setDeliveryEligible] = useState(
    initialProduct?.deliveryEligible !== false
  );
  const [fragile, setFragile] = useState(Boolean(initialProduct?.fragile));
  const [sensitive, setSensitive] = useState(Boolean(initialProduct?.sensitive));
  const [requiresInsurance, setRequiresInsurance] = useState(
    Boolean(initialProduct?.requiresInsurance)
  );
  const [hubToDoorRequired, setHubToDoorRequired] = useState(
    Boolean(initialProduct?.hubToDoorRequired)
  );

  // Images with required Alt Text
  const [images, setImages] = useState<Array<Partial<ProductImageRecord>>>(
    initialProduct?.productImages && initialProduct.productImages.length > 0
      ? initialProduct.productImages
      : (initialProduct?.images || [""]).map((url, idx) => ({
          url,
          altText: initialProduct?.name ? `${initialProduct.name} view ${idx + 1}` : "",
          isPrimary: idx === 0,
        }))
  );

  // Grouped specifications
  const [specs, setSpecs] = useState<ProductSpecificationRow[]>(
    initialProduct?.specifications && initialProduct.specifications.length > 0
      ? initialProduct.specifications
      : Object.entries(initialProduct?.specs || { Material: "Verified Quality" }).map(
          ([k, v], i) => ({
            specificationGroup: "General",
            specificationKey: k,
            specificationValue: String(v),
            sortOrder: i,
          })
        )
  );

  // Box contents
  const [boxContents, setBoxContents] = useState<ProductBoxContentRow[]>(
    initialProduct?.boxContents && initialProduct.boxContents.length > 0
      ? initialProduct.boxContents
      : (initialProduct?.packageContents || ["Main Product Unit"]).map((itemName, i) => ({
          itemName,
          quantity: 1,
          sortOrder: i,
        }))
  );

  // Structured warranty & policies
  const [warrantyProvider, setWarrantyProvider] = useState(
    initialProduct?.warrantyDetails?.provider || "Manufacturer / GorkhaKart Nepal"
  );
  const [warrantyMonths, setWarrantyMonths] = useState<number>(
    initialProduct?.warrantyDetails?.durationMonths ?? 12
  );
  const [warrantyCoverage, setWarrantyCoverage] = useState(
    initialProduct?.warrantyDetails?.coverage || "Covers manufacturing defects"
  );
  const [warrantyExclusions, setWarrantyExclusions] = useState(
    initialProduct?.warrantyDetails?.exclusions || ""
  );
  const [warrantyDocUrl, setWarrantyDocUrl] = useState(
    initialProduct?.warrantyDetails?.documentUrl || ""
  );
  const [usageInstructions, setUsageInstructions] = useState(
    initialProduct?.usageInstructions || ""
  );
  const [careInstructions, setCareInstructions] = useState(
    initialProduct?.careInstructions || ""
  );
  const [returnPolicySummary, setReturnPolicySummary] = useState(
    initialProduct?.returnPolicySummary || ""
  );

  // Variants
  const [variants, setVariants] = useState<Array<Partial<ProductVariant>>>(
    initialProduct?.variants || []
  );

  // Related controls & SEO
  const [blockedRelatedIds, setBlockedRelatedIds] = useState<string[]>(
    initialProduct?.blockedRelatedIds || []
  );
  const [seoTitle, setSeoTitle] = useState(initialProduct?.seoTitle || "");
  const [seoDescription, setSeoDescription] = useState(initialProduct?.seoDescription || "");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess(null);

    const cleanedImages = images
      .filter((img) => img.url && String(img.url).trim())
      .map((img, i) => ({
        url: String(img.url).trim(),
        altText: String(img.altText || `${name} image ${i + 1}`).trim(),
        sortOrder: i,
        isPrimary: i === 0,
      }));

    const payload: Record<string, unknown> = {
      name,
      slug: slug || undefined,
      sku: sku || undefined,
      brand,
      category,
      subcategory: subcategory || undefined,
      status,
      basePrice: Number(basePrice),
      compareAtPrice: compareAtPrice ? Number(compareAtPrice) : null,
      taxCategory: taxCategory || undefined,
      totalStock: Number(totalStock),
      shortDescription: shortDescription || undefined,
      description,
      madeInNepal,
      deliveryEligible,
      fragile,
      sensitive,
      requiresInsurance,
      hubToDoorRequired,
      productImages: cleanedImages.length > 0 ? cleanedImages : undefined,
      specifications: specs.filter((s) => s.specificationKey && s.specificationValue),
      boxContents: boxContents.filter((b) => b.itemName),
      warrantyDetails: warrantyProvider
        ? {
            provider: warrantyProvider,
            durationMonths: Number(warrantyMonths) || 0,
            coverage: warrantyCoverage || "Standard Warranty",
            exclusions: warrantyExclusions || undefined,
            documentUrl: warrantyDocUrl || undefined,
          }
        : undefined,
      usageInstructions: usageInstructions || undefined,
      careInstructions: careInstructions || undefined,
      returnPolicySummary: returnPolicySummary || undefined,
      blockedRelatedIds,
      seoTitle: seoTitle || undefined,
      seoDescription: seoDescription || undefined,
    };

    if (mode === "create" && variants.length > 0) {
      payload.variants = variants.map((v) => ({
        name: v.name,
        sku: v.sku,
        price: Number(v.price ?? basePrice),
        compareAtPrice: v.compareAtPrice ? Number(v.compareAtPrice) : undefined,
        stock: Number(v.stock ?? 0),
        imageUrl: v.imageUrl || undefined,
        options: v.options || { Option: v.name || "Standard" },
      }));
    }

    try {
      const endpoint =
        mode === "edit" && initialProduct
          ? `/api/admin/catalog/products/${encodeURIComponent(initialProduct.id)}`
          : "/api/catalog/products";
      const method = mode === "edit" ? "PATCH" : "POST";
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || "Failed to save product.");
        return;
      }
      setSuccess(json.message || "Product saved.");
      onSaved(json.data as Product);
    } catch {
      setError("Network error while saving product.");
    } finally {
      setSubmitting(false);
    }
  };

  // Live variant mutation for edit mode (with explicit error handling)
  const handleAddVariantEditMode = async () => {
    if (!initialProduct) return;
    setError(null);
    const nextIdx = variants.length + 1;
    try {
      const res = await fetch(
        `/api/admin/catalog/products/${encodeURIComponent(initialProduct.id)}/variants`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: `Variant ${nextIdx}`,
            sku: `${sku || initialProduct.sku}-V${nextIdx}`,
            price: Number(basePrice),
            stock: 5,
            options: { Edition: `Option ${nextIdx}` },
          }),
        }
      );
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || "Could not create variant.");
        return;
      }
      setVariants((prev) => [...prev, json.data]);
      setSuccess(`Variant ${json.data.sku} added.`);
    } catch {
      setError("Failed to add variant.");
    }
  };

  const handleSaveVariantEditMode = async (v: Partial<ProductVariant>) => {
    if (!v.id) return;
    const prevSnapshot = [...variants];
    try {
      const res = await fetch(`/api/admin/catalog/variants/${encodeURIComponent(v.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(v),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setVariants(prevSnapshot);
        setError(json.error || "Variant update failed.");
        return;
      }
      setSuccess(`Updated variant ${json.data.sku}.`);
    } catch {
      setVariants(prevSnapshot);
      setError("Network error updating variant.");
    }
  };

  const handleDeleteVariantEditMode = async (variantId: string) => {
    const prevSnapshot = [...variants];
    setVariants((prev) => prev.filter((v) => v.id !== variantId));
    try {
      const res = await fetch(`/api/admin/catalog/variants/${encodeURIComponent(variantId)}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setVariants(prevSnapshot);
        setError(json.error || "Failed to delete variant.");
        return;
      }
      setSuccess(json.message || "Variant removed.");
    } catch {
      setVariants(prevSnapshot);
      setError("Network error removing variant.");
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-surface-primary rounded-2xl border border-border-default p-6 space-y-6 shadow-2xs"
    >
      <div className="flex items-center justify-between gap-4 pb-3 border-b border-border-subtle">
        <h2 className="text-lg font-extrabold text-text-primary">
          {mode === "edit" ? `Edit Product: ${initialProduct?.name}` : "Create Full Product Listing"}
        </h2>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="p-2 rounded-lg border border-border-default text-text-secondary hover:text-text-primary"
            aria-label="Close editor"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {error && (
        <div role="alert" className="p-3 rounded-xl bg-surface-danger-soft border border-border-default text-xs text-text-danger flex items-center gap-2">
          <AlertCircle size={15} /> {error}
        </div>
      )}
      {success && (
        <div role="status" className="p-3 rounded-xl bg-surface-success-soft border border-border-default text-xs text-text-success flex items-center gap-2">
          <CheckCircle2 size={15} /> {success}
        </div>
      )}

      {/* Core Fields */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        <div>
          <label className="font-bold text-text-primary block mb-1">Product Title *</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-border-default bg-surface-secondary text-text-primary"
          />
        </div>
        <div>
          <label className="font-bold text-text-primary block mb-1">SKU (unique)</label>
          <input
            type="text"
            value={sku}
            onChange={(e) => setSku(e.target.value.toUpperCase())}
            placeholder="Auto-generated if blank"
            className="w-full px-3 py-2 rounded-lg border border-border-default bg-surface-secondary text-text-primary font-mono"
          />
        </div>
        <div>
          <label className="font-bold text-text-primary block mb-1">URL Slug</label>
          <input
            type="text"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="auto-generated-from-title"
            className="w-full px-3 py-2 rounded-lg border border-border-default bg-surface-secondary text-text-primary font-mono"
          />
        </div>
        <div>
          <label className="font-bold text-text-primary block mb-1">Category *</label>
          <input
            type="text"
            required
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-border-default bg-surface-secondary text-text-primary"
          />
        </div>
        <div>
          <label className="font-bold text-text-primary block mb-1">Subcategory</label>
          <input
            type="text"
            value={subcategory}
            onChange={(e) => setSubcategory(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-border-default bg-surface-secondary text-text-primary"
          />
        </div>
        <div>
          <label className="font-bold text-text-primary block mb-1">Brand *</label>
          <input
            type="text"
            required
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-border-default bg-surface-secondary text-text-primary"
          />
        </div>
        <div>
          <label className="font-bold text-text-primary block mb-1">Selling Price (NPR) *</label>
          <input
            type="number"
            min={1}
            step="0.01"
            required
            value={basePrice}
            onChange={(e) => setBasePrice(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-lg border border-border-default bg-surface-secondary text-text-primary"
          />
        </div>
        <div>
          <label className="font-bold text-text-primary block mb-1">Compare-At Price (NPR)</label>
          <input
            type="number"
            min={0}
            step="0.01"
            value={compareAtPrice}
            onChange={(e) => setCompareAtPrice(e.target.value)}
            placeholder="Must exceed selling price"
            className="w-full px-3 py-2 rounded-lg border border-border-default bg-surface-secondary text-text-primary"
          />
        </div>
        <div>
          <label className="font-bold text-text-primary block mb-1">Tax Category</label>
          <input
            type="text"
            value={taxCategory}
            onChange={(e) => setTaxCategory(e.target.value)}
            placeholder="Defaults to category"
            className="w-full px-3 py-2 rounded-lg border border-border-default bg-surface-secondary text-text-primary"
          />
        </div>
        <div>
          <label className="font-bold text-text-primary block mb-1">Base Stock (when no variants)</label>
          <input
            type="number"
            min={0}
            value={totalStock}
            onChange={(e) => setTotalStock(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-lg border border-border-default bg-surface-secondary text-text-primary"
          />
        </div>
        <div>
          <label className="font-bold text-text-primary block mb-1">Publication Status</label>
          <select
            value={status}
            onChange={(e) =>
              setStatus(e.target.value as "DRAFT" | "ACTIVE" | "INACTIVE" | "ARCHIVED")
            }
            className="w-full px-3 py-2 rounded-lg border border-border-default bg-surface-secondary text-text-primary"
          >
            <option value="ACTIVE">ACTIVE (Publicly Visible)</option>
            <option value="DRAFT">DRAFT (Hidden from Storefront)</option>
            <option value="INACTIVE">INACTIVE (Unpublished)</option>
            <option value="ARCHIVED">ARCHIVED</option>
          </select>
        </div>
        <div className="flex items-end pb-2">
          <label className="inline-flex items-center gap-2 font-bold text-text-primary cursor-pointer">
            <input
              type="checkbox"
              checked={madeInNepal}
              onChange={(e) => setMadeInNepal(e.target.checked)}
            />
            <span>Made in Nepal Product</span>
          </label>
        </div>
      </div>

      {/* Descriptions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        <div>
          <label className="font-bold text-text-primary block mb-1">Short Description</label>
          <textarea
            rows={2}
            value={shortDescription}
            onChange={(e) => setShortDescription(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-border-default bg-surface-secondary text-text-primary"
          />
        </div>
        <div>
          <label className="font-bold text-text-primary block mb-1">Full Description</label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-border-default bg-surface-secondary text-text-primary"
          />
        </div>
      </div>

      {/* Images with Required Alt Text */}
      <div className="space-y-2 text-xs">
        <div className="flex items-center justify-between">
          <h3 className="font-extrabold text-text-primary">Product Images (HTTPS / Safe Path + Alt Text)</h3>
          <button
            type="button"
            onClick={() => setImages((prev) => [...prev, { url: "", altText: "" }])}
            className="text-text-info font-bold flex items-center gap-1"
          >
            <Plus size={14} /> Add Image
          </button>
        </div>
        {images.map((img, i) => (
          <div key={i} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              type="text"
              placeholder="https://... or /product-placeholder.svg"
              value={img.url || ""}
              onChange={(e) => {
                const next = [...images];
                next[i] = { ...next[i], url: e.target.value };
                setImages(next);
              }}
              className="sm:col-span-6 px-3 py-1.5 rounded-lg border border-border-default bg-surface-secondary text-text-primary"
            />
            <input
              type="text"
              placeholder="Accessible Alt Text *"
              value={img.altText || ""}
              onChange={(e) => {
                const next = [...images];
                next[i] = { ...next[i], altText: e.target.value };
                setImages(next);
              }}
              className="sm:col-span-5 px-3 py-1.5 rounded-lg border border-border-default bg-surface-secondary text-text-primary"
            />
            <button
              type="button"
              onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
              className="sm:col-span-1 px-2 py-1.5 rounded-lg border border-border-default text-text-danger"
              aria-label="Remove image"
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>

      {/* Grouped Specifications & Box Contents */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-text-primary">Grouped Specifications</h3>
            <button
              type="button"
              onClick={() =>
                setSpecs((prev) => [
                  ...prev,
                  {
                    specificationGroup: "Technical",
                    specificationKey: "",
                    specificationValue: "",
                    sortOrder: prev.length,
                  },
                ])
              }
              className="text-text-info font-bold flex items-center gap-1"
            >
              <Plus size={14} /> Add Spec
            </button>
          </div>
          {specs.map((row, idx) => (
            <div key={idx} className="grid grid-cols-12 gap-1.5">
              <input
                type="text"
                placeholder="Group"
                value={row.specificationGroup}
                onChange={(e) => {
                  const next = [...specs];
                  next[idx] = { ...next[idx], specificationGroup: e.target.value };
                  setSpecs(next);
                }}
                className="col-span-3 px-2 py-1.5 rounded border border-border-default bg-surface-secondary text-text-primary"
              />
              <input
                type="text"
                placeholder="Attribute"
                value={row.specificationKey}
                onChange={(e) => {
                  const next = [...specs];
                  next[idx] = { ...next[idx], specificationKey: e.target.value };
                  setSpecs(next);
                }}
                className="col-span-4 px-2 py-1.5 rounded border border-border-default bg-surface-secondary text-text-primary"
              />
              <input
                type="text"
                placeholder="Value"
                value={row.specificationValue}
                onChange={(e) => {
                  const next = [...specs];
                  next[idx] = { ...next[idx], specificationValue: e.target.value };
                  setSpecs(next);
                }}
                className="col-span-4 px-2 py-1.5 rounded border border-border-default bg-surface-secondary text-text-primary"
              />
              <button
                type="button"
                onClick={() => setSpecs((prev) => prev.filter((_, i) => i !== idx))}
                className="col-span-1 text-text-danger"
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-text-primary">In-the-Box Items</h3>
            <button
              type="button"
              onClick={() =>
                setBoxContents((prev) => [
                  ...prev,
                  { itemName: "", quantity: 1, sortOrder: prev.length },
                ])
              }
              className="text-text-info font-bold flex items-center gap-1"
            >
              <Plus size={14} /> Add Item
            </button>
          </div>
          {boxContents.map((b, idx) => (
            <div key={idx} className="grid grid-cols-12 gap-1.5">
              <input
                type="text"
                placeholder="Item name"
                value={b.itemName}
                onChange={(e) => {
                  const next = [...boxContents];
                  next[idx] = { ...next[idx], itemName: e.target.value };
                  setBoxContents(next);
                }}
                className="col-span-8 px-2 py-1.5 rounded border border-border-default bg-surface-secondary text-text-primary"
              />
              <input
                type="number"
                min={1}
                value={b.quantity}
                onChange={(e) => {
                  const next = [...boxContents];
                  next[idx] = { ...next[idx], quantity: Number(e.target.value) };
                  setBoxContents(next);
                }}
                className="col-span-3 px-2 py-1.5 rounded border border-border-default bg-surface-secondary text-text-primary"
              />
              <button
                type="button"
                onClick={() => setBoxContents((prev) => prev.filter((_, i) => i !== idx))}
                className="col-span-1 text-text-danger"
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Variants Manager */}
      <div className="space-y-2 text-xs p-4 rounded-xl bg-surface-secondary border border-border-default">
        <div className="flex items-center justify-between">
          <h3 className="font-extrabold text-text-primary">Variants &amp; SKU Stock Matrix</h3>
          <button
            type="button"
            onClick={() => {
              if (mode === "edit" && initialProduct) {
                void handleAddVariantEditMode();
              } else {
                const n = variants.length + 1;
                setVariants((prev) => [
                  ...prev,
                  {
                    name: `Variant ${n}`,
                    sku: `${sku || "GK-VAR"}-${n}`,
                    price: Number(basePrice),
                    stock: 5,
                    options: { Option: `Choice ${n}` },
                  },
                ]);
              }
            }}
            className="text-text-info font-bold flex items-center gap-1"
          >
            <Plus size={14} /> Add Variant
          </button>
        </div>

        {variants.length === 0 ? (
          <p className="text-text-secondary">
            No variants configured. Product will sell using base SKU and base stock.
          </p>
        ) : (
          <div className="space-y-2">
            {variants.map((v, idx) => (
              <div
                key={v.id || idx}
                className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center bg-surface-primary p-2.5 rounded-lg border border-border-default"
              >
                <input
                  type="text"
                  placeholder="Variant name"
                  value={v.name || ""}
                  onChange={(e) => {
                    const next = [...variants];
                    next[idx] = { ...next[idx], name: e.target.value };
                    setVariants(next);
                  }}
                  className="md:col-span-3 px-2 py-1 rounded border border-border-default bg-surface-secondary text-text-primary"
                />
                <input
                  type="text"
                  placeholder="Variant SKU"
                  value={v.sku || ""}
                  onChange={(e) => {
                    const next = [...variants];
                    next[idx] = { ...next[idx], sku: e.target.value.toUpperCase() };
                    setVariants(next);
                  }}
                  className="md:col-span-3 px-2 py-1 rounded border border-border-default bg-surface-secondary text-text-primary font-mono"
                />
                <input
                  type="number"
                  min={1}
                  placeholder="Price"
                  value={v.price ?? basePrice}
                  onChange={(e) => {
                    const next = [...variants];
                    next[idx] = { ...next[idx], price: Number(e.target.value) };
                    setVariants(next);
                  }}
                  className="md:col-span-2 px-2 py-1 rounded border border-border-default bg-surface-secondary text-text-primary"
                />
                <input
                  type="number"
                  min={0}
                  placeholder="Stock"
                  value={v.stock ?? 0}
                  onChange={(e) => {
                    const next = [...variants];
                    next[idx] = { ...next[idx], stock: Number(e.target.value) };
                    setVariants(next);
                  }}
                  className="md:col-span-2 px-2 py-1 rounded border border-border-default bg-surface-secondary text-text-primary"
                />
                <div className="md:col-span-2 flex items-center justify-end gap-1.5">
                  {mode === "edit" && v.id && (
                    <button
                      type="button"
                      onClick={() => void handleSaveVariantEditMode(v)}
                      className="px-2 py-1 rounded bg-accent-info text-text-inverse font-bold"
                    >
                      Save
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (mode === "edit" && v.id) {
                        void handleDeleteVariantEditMode(v.id);
                      } else {
                        setVariants((prev) => prev.filter((_, i) => i !== idx));
                      }
                    }}
                    className="p-1.5 rounded border border-border-default text-text-danger"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Warranty, Usage, Care & Delivery Rules */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        <div className="space-y-2 p-3.5 rounded-xl bg-surface-secondary border border-border-default">
          <h3 className="font-extrabold text-text-primary">Structured Warranty &amp; Returns</h3>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="Warranty Provider"
              value={warrantyProvider}
              onChange={(e) => setWarrantyProvider(e.target.value)}
              className="px-2.5 py-1.5 rounded border border-border-default bg-surface-primary text-text-primary"
            />
            <input
              type="number"
              min={0}
              placeholder="Months"
              value={warrantyMonths}
              onChange={(e) => setWarrantyMonths(Number(e.target.value))}
              className="px-2.5 py-1.5 rounded border border-border-default bg-surface-primary text-text-primary"
            />
          </div>
          <input
            type="text"
            placeholder="Coverage summary"
            value={warrantyCoverage}
            onChange={(e) => setWarrantyCoverage(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded border border-border-default bg-surface-primary text-text-primary"
          />
          <input
            type="text"
            placeholder="Exclusions (optional)"
            value={warrantyExclusions}
            onChange={(e) => setWarrantyExclusions(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded border border-border-default bg-surface-primary text-text-primary"
          />
          <input
            type="text"
            placeholder="Safe HTTPS warranty document URL"
            value={warrantyDocUrl}
            onChange={(e) => setWarrantyDocUrl(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded border border-border-default bg-surface-primary text-text-primary"
          />
          <input
            type="text"
            placeholder="Return policy summary"
            value={returnPolicySummary}
            onChange={(e) => setReturnPolicySummary(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded border border-border-default bg-surface-primary text-text-primary"
          />
        </div>

        <div className="space-y-2 p-3.5 rounded-xl bg-surface-secondary border border-border-default">
          <h3 className="font-extrabold text-text-primary">Usage, Care, Delivery Flags &amp; SEO</h3>
          <textarea
            rows={2}
            placeholder="Usage instructions"
            value={usageInstructions}
            onChange={(e) => setUsageInstructions(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded border border-border-default bg-surface-primary text-text-primary"
          />
          <textarea
            rows={2}
            placeholder="Care & storage instructions"
            value={careInstructions}
            onChange={(e) => setCareInstructions(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded border border-border-default bg-surface-primary text-text-primary"
          />
          <div className="flex flex-wrap gap-3 pt-1">
            <label className="inline-flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={deliveryEligible}
                onChange={(e) => setDeliveryEligible(e.target.checked)}
              />
              <span>Delivery Eligible</span>
            </label>
            <label className="inline-flex items-center gap-1.5">
              <input type="checkbox" checked={fragile} onChange={(e) => setFragile(e.target.checked)} />
              <span>Fragile</span>
            </label>
            <label className="inline-flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={sensitive}
                onChange={(e) => setSensitive(e.target.checked)}
              />
              <span>Sensitive</span>
            </label>
            <label className="inline-flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={requiresInsurance}
                onChange={(e) => setRequiresInsurance(e.target.checked)}
              />
              <span>Require Insurance</span>
            </label>
            <label className="inline-flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={hubToDoorRequired}
                onChange={(e) => setHubToDoorRequired(e.target.checked)}
              />
              <span>Hub-to-Door</span>
            </label>
          </div>
          <input
            type="text"
            placeholder="SEO Title override"
            value={seoTitle}
            onChange={(e) => setSeoTitle(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded border border-border-default bg-surface-primary text-text-primary"
          />
          <input
            type="text"
            placeholder="SEO Meta Description override"
            value={seoDescription}
            onChange={(e) => setSeoDescription(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded border border-border-default bg-surface-primary text-text-primary"
          />
          {allProducts.length > 1 && (
            <div>
              <label className="font-semibold text-text-secondary block mb-1">
                Block from Related Recommendations (Hold Ctrl for multi-select)
              </label>
              <select
                multiple
                value={blockedRelatedIds}
                onChange={(e) =>
                  setBlockedRelatedIds(Array.from(e.target.selectedOptions).map((o) => o.value))
                }
                className="w-full px-2 py-1 rounded border border-border-default bg-surface-primary text-text-primary h-16"
              >
                {allProducts
                  .filter((p) => p.id !== initialProduct?.id)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.sku})
                    </option>
                  ))}
              </select>
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 pt-2 border-t border-border-subtle">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-border-default bg-surface-secondary text-xs font-bold text-text-primary"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="px-5 py-2.5 rounded-xl btn-primary-orange text-xs font-bold flex items-center gap-2"
        >
          {submitting ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
          <span>{mode === "edit" ? "Save Product Changes" : "Publish Full Product"}</span>
        </button>
      </div>
    </form>
  );
}
