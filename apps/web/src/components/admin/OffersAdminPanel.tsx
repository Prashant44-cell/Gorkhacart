"use client";

import React, { useEffect, useState } from "react";
import type { Product, ProductOffer } from "@gorkhakart/shared";
import { AlertCircle, CheckCircle2, Loader2, Plus, Trash2 } from "lucide-react";

interface OffersAdminPanelProps {
  products: Product[];
}

export function OffersAdminPanel({ products }: OffersAdminPanelProps) {
  const [offers, setOffers] = useState<ProductOffer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [selectedProductId, setSelectedProductId] = useState("");
  const effectiveProductId = selectedProductId || products[0]?.id || "";

  const [title, setTitle] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("all");
  const [offerType, setOfferType] = useState("PERCENT_DISCOUNT");
  const [discountValue, setDiscountValue] = useState(10);
  const [cashbackValue, setCashbackValue] = useState(5);
  const [minimumOrderNpr, setMinimumOrderNpr] = useState(0);
  const [maximumDiscountNpr, setMaximumDiscountNpr] = useState("");
  const [startsAt, setStartsAt] = useState(() =>
    new Date(Date.now() - 60_000).toISOString().slice(0, 16)
  );
  const [endsAt, setEndsAt] = useState(() =>
    new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 16)
  );

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/offers")
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (cancelled) return;
        if (!ok || !json.success) {
          setError(json.error || "Failed to load offers.");
          return;
        }
        setError(null);
        setOffers(json.data.offers || []);
      })
      .catch(() => {
        if (!cancelled) setError("Network error loading offers.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadTick]);

  const handleCreateOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch("/api/admin/offers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: effectiveProductId,
          title,
          paymentMethod,
          offerType,
          discountValue: offerType.includes("DISCOUNT") ? Number(discountValue) : 0,
          cashbackValue: offerType.includes("CASHBACK") ? Number(cashbackValue) : 0,
          minimumOrderNpr: Number(minimumOrderNpr),
          maximumDiscountNpr: maximumDiscountNpr ? Number(maximumDiscountNpr) : null,
          startsAt: new Date(startsAt).toISOString(),
          endsAt: new Date(endsAt).toISOString(),
          isActive: true,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || "Failed to create offer.");
        return;
      }
      setTitle("");
      setSuccess(json.message || "Offer created.");
      setReloadTick((t) => t + 1);
    } catch {
      setError("Network error creating offer.");
    }
  };

  const handleToggleOffer = async (offer: ProductOffer) => {
    try {
      const res = await fetch(`/api/admin/offers/${encodeURIComponent(offer.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !offer.isActive }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || "Update failed.");
        return;
      }
      setReloadTick((t) => t + 1);
    } catch {
      setError("Network error updating offer.");
    }
  };

  const handleDeleteOffer = async (offerId: string) => {
    try {
      const res = await fetch(`/api/admin/offers/${encodeURIComponent(offerId)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        setError("Could not delete offer.");
        return;
      }
      setReloadTick((t) => t + 1);
    } catch {
      setError("Network error deleting offer.");
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleCreateOffer}
        className="bg-surface-primary rounded-2xl border border-border-default p-5 space-y-4 text-xs"
      >
        <h3 className="text-base font-extrabold text-text-primary">Create Payment or Promotional Offer</h3>
        {error && (
          <div role="alert" className="p-2.5 rounded-lg bg-surface-danger-soft text-text-danger flex items-center gap-2">
            <AlertCircle size={14} /> {error}
          </div>
        )}
        {success && (
          <div role="status" className="p-2.5 rounded-lg bg-surface-success-soft text-text-success flex items-center gap-2">
            <CheckCircle2 size={14} /> {success}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="font-bold text-text-primary block mb-1">Target Product *</label>
            <select
              required
              value={effectiveProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-border-default bg-surface-secondary text-text-primary"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.sku})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="font-bold text-text-primary block mb-1">Offer Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. eSewa Weekend 5% Cashback"
              className="w-full px-3 py-2 rounded-lg border border-border-default bg-surface-secondary text-text-primary"
            />
          </div>
          <div>
            <label className="font-bold text-text-primary block mb-1">Payment Method</label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-border-default bg-surface-secondary text-text-primary"
            >
              <option value="all">All Payment Methods</option>
              <option value="cod">COD</option>
              <option value="esewa">eSewa</option>
              <option value="khalti">Khalti</option>
              <option value="fonepay">Fonepay</option>
            </select>
          </div>
          <div>
            <label className="font-bold text-text-primary block mb-1">Offer Type</label>
            <select
              value={offerType}
              onChange={(e) => setOfferType(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-border-default bg-surface-secondary text-text-primary"
            >
              <option value="PERCENT_DISCOUNT">Percent Instant Discount (%)</option>
              <option value="FLAT_DISCOUNT">Flat Instant Discount (NPR)</option>
              <option value="CASHBACK_PERCENT">Percent Cashback (Post-Verification)</option>
              <option value="CASHBACK_FLAT">Flat Cashback (Post-Verification)</option>
            </select>
          </div>
          {offerType.includes("DISCOUNT") ? (
            <div>
              <label className="font-bold text-text-primary block mb-1">Discount Value</label>
              <input
                type="number"
                min={1}
                step="0.01"
                value={discountValue}
                onChange={(e) => setDiscountValue(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-border-default bg-surface-secondary text-text-primary"
              />
            </div>
          ) : (
            <div>
              <label className="font-bold text-text-primary block mb-1">Cashback Value</label>
              <input
                type="number"
                min={1}
                step="0.01"
                value={cashbackValue}
                onChange={(e) => setCashbackValue(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-border-default bg-surface-secondary text-text-primary"
              />
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="font-bold text-text-primary block mb-1">Min Order (NPR)</label>
              <input
                type="number"
                min={0}
                value={minimumOrderNpr}
                onChange={(e) => setMinimumOrderNpr(Number(e.target.value))}
                className="w-full px-2 py-2 rounded-lg border border-border-default bg-surface-secondary text-text-primary"
              />
            </div>
            <div>
              <label className="font-bold text-text-primary block mb-1">Max Cap (NPR)</label>
              <input
                type="number"
                min={0}
                value={maximumDiscountNpr}
                onChange={(e) => setMaximumDiscountNpr(e.target.value)}
                placeholder="No cap"
                className="w-full px-2 py-2 rounded-lg border border-border-default bg-surface-secondary text-text-primary"
              />
            </div>
          </div>
          <div>
            <label className="font-bold text-text-primary block mb-1">Starts At</label>
            <input
              type="datetime-local"
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-border-default bg-surface-secondary text-text-primary"
            />
          </div>
          <div>
            <label className="font-bold text-text-primary block mb-1">Ends At</label>
            <input
              type="datetime-local"
              value={endsAt}
              onChange={(e) => setEndsAt(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-border-default bg-surface-secondary text-text-primary"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={!effectiveProductId}
              className="w-full py-2.5 rounded-xl btn-primary-orange font-bold flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <Plus size={14} /> Add Offer
            </button>
          </div>
        </div>
      </form>

      <div className="bg-surface-primary rounded-2xl border border-border-default p-5 space-y-3 text-xs">
        <h3 className="text-sm font-extrabold text-text-primary">Configured Offers ({offers.length})</h3>
        {loading ? (
          <div className="flex items-center gap-2 text-text-secondary">
            <Loader2 size={14} className="animate-spin" /> Loading offers...
          </div>
        ) : offers.length === 0 ? (
          <p className="text-text-secondary">No promotional or cashback offers configured yet.</p>
        ) : (
          <div className="space-y-2">
            {offers.map((o) => (
              <div
                key={o.id}
                className="p-3 rounded-xl bg-surface-secondary border border-border-default flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <span className="font-bold text-text-primary block">{o.title}</span>
                  <span className="text-text-secondary">
                    {o.offerType} · {o.paymentMethod.toUpperCase()} ·{" "}
                    {o.offerType.includes("DISCOUNT")
                      ? `Discount: ${o.discountValue}`
                      : `Cashback: ${o.cashbackValue}`}{" "}
                    · Product {o.productId}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleToggleOffer(o)}
                    className={`px-3 py-1 rounded-lg font-bold border ${
                      o.isActive
                        ? "bg-surface-success-soft text-text-success border-border-default"
                        : "bg-surface-primary text-text-secondary border-border-default"
                    }`}
                  >
                    {o.isActive ? "Active" : "Paused"}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteOffer(o.id)}
                    className="p-1.5 rounded-lg border border-border-default text-text-danger"
                    aria-label="Delete offer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
