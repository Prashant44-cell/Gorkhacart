"use client";

import React, { useEffect, useState } from "react";
import type { WarehouseRecord } from "@gorkhakart/shared";
import type {
  PersistentInventoryMovement,
  VariantWarehouseRecord,
} from "@/lib/product-system/warehouses";
import { AlertCircle, CheckCircle2, Loader2, Plus } from "lucide-react";

export function WarehousesAdminPanel() {
  const [warehouses, setWarehouses] = useState<WarehouseRecord[]>([]);
  const [inventoryRecords, setInventoryRecords] = useState<VariantWarehouseRecord[]>([]);
  const [movements, setMovements] = useState<PersistentInventoryMovement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [province, setProvince] = useState("Bagmati");
  const [district, setDistrict] = useState("Kathmandu");
  const [address, setAddress] = useState("");

  const [sku, setSku] = useState("");
  const [variantId, setVariantId] = useState("");
  const [selectedWarehouseId, setSelectedWarehouseId] = useState("");
  const [availableQuantity, setAvailableQuantity] = useState(10);
  const [reason, setReason] = useState("Initial stock allocation");

  const effectiveWarehouseId = selectedWarehouseId || warehouses[0]?.id || "";

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/warehouses")
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (cancelled) return;
        if (!ok || !json.success) {
          setError(json.error || "Failed to load warehouses.");
          return;
        }
        setError(null);
        setWarehouses(json.data.warehouses || []);
        setInventoryRecords(json.data.inventoryRecords || []);
        setMovements(json.data.movements || []);
      })
      .catch(() => {
        if (!cancelled) setError("Network error loading warehouses.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadTick]);

  const handleSaveWarehouse = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch("/api/admin/warehouses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, name, province, district, address }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || "Could not create warehouse.");
        return;
      }
      setCode("");
      setName("");
      setAddress("");
      setSuccess(json.message || "Warehouse saved.");
      setReloadTick((t) => t + 1);
    } catch {
      setError("Network error saving warehouse.");
    }
  };

  const handleSetVariantStock = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch("/api/admin/warehouses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "set_variant_stock",
          sku,
          variantId: variantId || sku,
          warehouseId: effectiveWarehouseId,
          availableQuantity: Number(availableQuantity),
          reason,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || "Could not allocate stock.");
        return;
      }
      setSuccess(json.message || "Warehouse stock updated.");
      setReloadTick((t) => t + 1);
    } catch {
      setError("Network error allocating stock.");
    }
  };

  return (
    <div className="space-y-6 text-xs">
      {error && (
        <div role="alert" className="p-3 rounded-xl bg-surface-danger-soft text-text-danger border border-border-default flex items-center gap-2">
          <AlertCircle size={14} /> {error}
        </div>
      )}
      {success && (
        <div role="status" className="p-3 rounded-xl bg-surface-success-soft text-text-success border border-border-default flex items-center gap-2">
          <CheckCircle2 size={14} /> {success}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form
          onSubmit={handleSaveWarehouse}
          className="bg-surface-primary rounded-2xl border border-border-default p-5 space-y-3"
        >
          <h3 className="text-sm font-extrabold text-text-primary">Add Fulfillment Warehouse</h3>
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="text"
              required
              placeholder="Code (e.g. WH-PKR-01)"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              className="px-3 py-2 rounded-lg border border-border-default bg-surface-secondary text-text-primary font-mono"
            />
            <input
              type="text"
              required
              placeholder="Warehouse Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="px-3 py-2 rounded-lg border border-border-default bg-surface-secondary text-text-primary"
            />
            <input
              type="text"
              required
              placeholder="Province"
              value={province}
              onChange={(e) => setProvince(e.target.value)}
              className="px-3 py-2 rounded-lg border border-border-default bg-surface-secondary text-text-primary"
            />
            <input
              type="text"
              required
              placeholder="District"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="px-3 py-2 rounded-lg border border-border-default bg-surface-secondary text-text-primary"
            />
          </div>
          <input
            type="text"
            required
            placeholder="Street Address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-border-default bg-surface-secondary text-text-primary"
          />
          <button type="submit" className="px-4 py-2 rounded-xl btn-primary-orange font-bold inline-flex items-center gap-1.5">
            <Plus size={14} /> Save Warehouse
          </button>
        </form>

        <form
          onSubmit={handleSetVariantStock}
          className="bg-surface-primary rounded-2xl border border-border-default p-5 space-y-3"
        >
          <h3 className="text-sm font-extrabold text-text-primary">Assign / Adjust Variant Stock</h3>
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="text"
              required
              placeholder="Variant SKU *"
              value={sku}
              onChange={(e) => setSku(e.target.value.toUpperCase())}
              className="px-3 py-2 rounded-lg border border-border-default bg-surface-secondary text-text-primary font-mono"
            />
            <input
              type="text"
              placeholder="Variant ID (optional)"
              value={variantId}
              onChange={(e) => setVariantId(e.target.value)}
              className="px-3 py-2 rounded-lg border border-border-default bg-surface-secondary text-text-primary font-mono"
            />
            <select
              value={effectiveWarehouseId}
              onChange={(e) => setSelectedWarehouseId(e.target.value)}
              className="px-3 py-2 rounded-lg border border-border-default bg-surface-secondary text-text-primary"
            >
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.code} — {w.name}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={0}
              required
              value={availableQuantity}
              onChange={(e) => setAvailableQuantity(Number(e.target.value))}
              className="px-3 py-2 rounded-lg border border-border-default bg-surface-secondary text-text-primary"
            />
          </div>
          <input
            type="text"
            required
            placeholder="Audit reason *"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-border-default bg-surface-secondary text-text-primary"
          />
          <button type="submit" className="px-4 py-2 rounded-xl bg-accent-info text-text-inverse font-bold">
            Update Warehouse Stock
          </button>
        </form>
      </div>

      <div className="bg-surface-primary rounded-2xl border border-border-default p-5 space-y-3">
        <h3 className="text-sm font-extrabold text-text-primary">
          Active Warehouses ({warehouses.length}) · Tracked Allocations ({inventoryRecords.length}) · Movements ({movements.length})
        </h3>
        {loading ? (
          <div className="flex items-center gap-2 text-text-secondary">
            <Loader2 size={14} className="animate-spin" /> Loading...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {warehouses.map((w) => (
              <div key={w.id} className="p-3 rounded-xl bg-surface-secondary border border-border-default">
                <span className="font-bold text-text-primary block">
                  {w.code} — {w.name}
                </span>
                <span className="text-text-secondary">
                  {w.address}, {w.district} ({w.province})
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
