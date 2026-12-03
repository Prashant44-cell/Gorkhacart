"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Building2,
  Plus,
  Edit2,
  Trash2,
  X,
  MapPin,
  Navigation,
  SlidersHorizontal,
  Route,
  AlertTriangle,
  CheckCircle2,
  BarChart3,
  RefreshCw,
  Truck,
  Sparkles,
} from "lucide-react";
import clsx from "clsx";
import { NepalProvince } from "@/lib/customer-store";
import type {
  DeliverySettings,
  DeliveryZoneRate,
} from "@/lib/delivery-rates";
import {
  DeliveryAccessStatus,
  DeliveryPricingConfig,
  DeliveryZoneCode,
  NEPAL_77_DISTRICTS,
  RouteStatus,
  TerrainType,
  getDefaultPricingConfig,
} from "@/lib/delivery-geography";

const NEPAL_PROVINCES: NepalProvince[] = [
  "Koshi",
  "Madhesh",
  "Bagmati",
  "Gandaki",
  "Lumbini",
  "Karnali",
  "Sudurpashchim",
];

const ACCESS_STATUSES: DeliveryAccessStatus[] = [
  "BIKE_DOOR",
  "BIKE_HUB",
  "FOUR_WHEELER_ONLY",
  "PORTER_REQUIRED",
  "SEASONAL",
  "UNSERVICEABLE",
];

const ROUTE_STATUSES: RouteStatus[] = [
  "VERIFIED_ACTIVE",
  "PENDING_VERIFICATION",
  "SEASONAL_RESTRICTED",
  "UNSAFE_DISABLED",
  "UNSERVICEABLE",
];

function getZoneCalculationPreview(zone: DeliveryZoneRate, pricing: DeliveryPricingConfig) {
  const base = Number(zone.deliveryFeeNpr || 0);
  const fuel = Math.round(base * (Number(pricing.fuelSurchargePercentage || 0) / 100) * 100) / 100;
  const cod = Math.max(
    Math.round(3000 * (Number(pricing.codPercentage || 0) / 100) * 100) / 100,
    Number(pricing.minimumCodChargeNpr || 0)
  );
  const remote = Number(zone.remoteChargeNpr ?? pricing.remoteChargeNpr ?? 0);
  const returnRisk = Number(zone.returnRiskChargeNpr ?? pricing.returnRiskChargeNpr ?? 0);
  const total = Math.round((base + fuel + cod + remote + returnRisk) * 100) / 100;
  return { base, fuel, cod, remote, returnRisk, total };
}

interface AdminDeliveryRatesPanelProps {
  deliverySettings: DeliverySettings | null;
  deliveryAnalytics: any;
  onRefresh: () => Promise<void> | void;
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
}

export function AdminDeliveryRatesPanel({
  deliverySettings,
  deliveryAnalytics,
  onRefresh,
  onSuccess,
  onError,
}: AdminDeliveryRatesPanelProps) {
  const [subTab, setSubTab] = useState<"zones" | "pricing" | "routes" | "analytics">("zones");
  const [busyAction, setBusyAction] = useState<string | null>(null);

  // Origin Warehouse Hub State
  const [warehouseId, setWarehouseId] = useState("WH-KTM-01");
  const [hubLabel, setHubLabel] = useState("GorkhaKart Kathmandu Central Dispatch Hub");
  const [hubProvince, setHubProvince] = useState<NepalProvince>("Bagmati");
  const [hubDistrict, setHubDistrict] = useState("Kathmandu");
  const [hubMunicipality, setHubMunicipality] = useState("Kathmandu Metropolitan");
  const [hubWard, setHubWard] = useState("10");
  const [hubTole, setHubTole] = useState("New Baneshwor");
  const [hubPhone, setHubPhone] = useState("9800000000");
  const [hubLat, setHubLat] = useState("27.6915");
  const [hubLng, setHubLng] = useState("85.3420");
  const [hubDispatchTime, setHubDispatchTime] = useState("Same-day dispatch before 2:00 PM NPT");
  const [hubCoverage, setHubCoverage] = useState("7 Provinces / 77 Districts / 753 Local Levels");

  // Global Formula Pricing Config
  const [pricingForm, setPricingForm] = useState<DeliveryPricingConfig>(getDefaultPricingConfig());

  // Zone Entry Modal State
  const [zoneModalOpen, setZoneModalOpen] = useState(false);
  const [editingZoneId, setEditingZoneId] = useState<string | null>(null);
  const [zoneCode, setZoneCode] = useState<DeliveryZoneCode>("ZONE_1");
  const [zoneName, setZoneName] = useState("");
  const [zoneDescription, setZoneDescription] = useState("");
  const [zoneProvince, setZoneProvince] = useState<NepalProvince>("Bagmati");
  const [zoneProvincesCovered, setZoneProvincesCovered] = useState<NepalProvince[]>(["Bagmati"]);
  const [zoneDistricts, setZoneDistricts] = useState("");
  const [zoneFee, setZoneFee] = useState<number>(90);
  const [zoneExtraKg, setZoneExtraKg] = useState<string>("100");
  const [zoneRemoteFee, setZoneRemoteFee] = useState<string>("0");
  const [zoneReturnRisk, setZoneReturnRisk] = useState<string>("0");
  const [zoneTerrain, setZoneTerrain] = useState<TerrainType>("VALLEY");
  const [zoneMinOrder, setZoneMinOrder] = useState<string>("");
  const [zoneDays, setZoneDays] = useState("1–2 working days");

  // Delivery Points / Routes Search & Editor State
  const [routeFilter, setRouteFilter] = useState("");
  const [editingPoint, setEditingPoint] = useState<any | null>(null);
  const [newPointModalOpen, setNewPointModalOpen] = useState(false);
  const [newPtProvince, setNewPtProvince] = useState<NepalProvince>("Karnali");
  const [newPtDistrict, setNewPtDistrict] = useState("Jumla");
  const [newPtLocalLevel, setNewPtLocalLevel] = useState("Chandannath Municipality");
  const [newPtWard, setNewPtWard] = useState("1");
  const [newPtSettlement, setNewPtSettlement] = useState("");
  const [newPtHubId, setNewPtHubId] = useState("hub-jml-01");
  const [newPtAccessStatus, setNewPtAccessStatus] = useState<DeliveryAccessStatus>("BIKE_HUB");
  const [newPtBike, setNewPtBike] = useState(false);
  const [newPtSeasonal, setNewPtSeasonal] = useState(true);
  const [editingRoute, setEditingRoute] = useState<any | null>(null);

  // Quotes Actual Cost / Attempt / Exception State
  const [actualCostDrafts, setActualCostDrafts] = useState<Record<string, string>>({});
  const [attemptOrderId, setAttemptOrderId] = useState("");
  const [attemptStatus, setAttemptStatus] = useState<"DELIVERED" | "FAILED" | "RETURN_TO_ORIGIN">("FAILED");
  const [attemptReason, setAttemptReason] = useState("");
  const [attemptActualCost, setAttemptActualCost] = useState("");
  const [excDistrict, setExcDistrict] = useState("Jumla");
  const [excType, setExcType] = useState<"LANDSLIDE" | "SEASONAL_CLOSURE" | "UNREACHABLE_ADDRESS" | "REFUSED_COD" | "WEATHER_DELAY">("SEASONAL_CLOSURE");
  const [excSeverity, setExcSeverity] = useState<"LOW" | "MEDIUM" | "HIGH" | "CRITICAL">("HIGH");
  const [excNotes, setExcNotes] = useState("");

  useEffect(() => {
    if (deliverySettings?.dispatchLocation?.isConfigured) {
      const d = deliverySettings.dispatchLocation;
      setWarehouseId(d.warehouseId || "WH-KTM-01");
      setHubLabel(d.label || "");
      setHubProvince(d.province || "Bagmati");
      setHubDistrict(d.district || "Kathmandu");
      setHubMunicipality(d.municipality || "Kathmandu Metropolitan");
      setHubWard(d.ward || "10");
      setHubTole(d.toleStreet || "New Baneshwor");
      setHubPhone(d.phone || "");
      setHubLat(String(d.latitude ?? 27.6915));
      setHubLng(String(d.longitude ?? 85.342));
      setHubDispatchTime(d.dispatchTime || "Same-day dispatch before 2:00 PM NPT");
      setHubCoverage(d.serviceCoverage || "7 Provinces / 77 Districts / 753 Local Levels");
    }
    if (deliverySettings?.pricingConfig) {
      setPricingForm({ ...getDefaultPricingConfig(), ...deliverySettings.pricingConfig });
    }
  }, [deliverySettings]);

  const postAction = async (action: string, payload: Record<string, any> = {}) => {
    setBusyAction(action);
    onError("");
    try {
      const res = await fetch("/api/admin/delivery-rates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...payload }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || `Failed action: ${action}`);
      onSuccess(json.message || "Delivery settings updated.");
      await onRefresh();
    } catch (err: any) {
      onError(err.message || "Delivery action failed.");
    } finally {
      setBusyAction(null);
    }
  };

  const openNewZoneModal = () => {
    setEditingZoneId(null);
    setZoneCode("CUSTOM");
    setZoneName("");
    setZoneDescription("");
    setZoneProvince("Bagmati");
    setZoneProvincesCovered(["Bagmati"]);
    setZoneDistricts("Kathmandu, Lalitpur, Bhaktapur");
    setZoneFee(90);
    setZoneExtraKg(String(pricingForm.extraKgRateNpr));
    setZoneRemoteFee("0");
    setZoneReturnRisk("0");
    setZoneTerrain("VALLEY");
    setZoneMinOrder("");
    setZoneDays("1–2 working days");
    setZoneModalOpen(true);
  };

  const openEditZoneModal = (zone: DeliveryZoneRate) => {
    setEditingZoneId(zone.id);
    setZoneCode(zone.zoneCode || "CUSTOM");
    setZoneName(zone.name);
    setZoneDescription(zone.description || "");
    setZoneProvince(zone.province);
    setZoneProvincesCovered(
      zone.provincesCovered && zone.provincesCovered.length > 0
        ? zone.provincesCovered
        : [zone.province]
    );
    setZoneDistricts(zone.districts.join(", "));
    setZoneFee(zone.deliveryFeeNpr);
    setZoneExtraKg(
      zone.extraKgRateNpr !== null && zone.extraKgRateNpr !== undefined
        ? String(zone.extraKgRateNpr)
        : ""
    );
    setZoneRemoteFee(
      zone.remoteChargeNpr !== null && zone.remoteChargeNpr !== undefined
        ? String(zone.remoteChargeNpr)
        : "0"
    );
    setZoneReturnRisk(
      zone.returnRiskChargeNpr !== null && zone.returnRiskChargeNpr !== undefined
        ? String(zone.returnRiskChargeNpr)
        : "0"
    );
    setZoneTerrain(zone.terrainType || "HILLS");
    setZoneMinOrder(zone.minOrderForFreeDelivery ? String(zone.minOrderForFreeDelivery) : "");
    setZoneDays(zone.estimatedDeliveryDays || "2–3 working days");
    setZoneModalOpen(true);
  };

  const handleSaveZoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await postAction("save_zone", {
      id: editingZoneId,
      zoneCode,
      name: zoneName,
      description: zoneDescription,
      province: zoneProvince,
      provincesCovered: zoneProvincesCovered,
      districts: zoneDistricts,
      deliveryFeeNpr: zoneFee,
      extraKgRateNpr: zoneExtraKg ? Number(zoneExtraKg) : null,
      remoteChargeNpr: zoneRemoteFee ? Number(zoneRemoteFee) : 0,
      returnRiskChargeNpr: zoneReturnRisk ? Number(zoneReturnRisk) : 0,
      terrainType: zoneTerrain,
      minOrderForFreeDelivery: zoneMinOrder ? Number(zoneMinOrder) : null,
      estimatedDeliveryDays: zoneDays,
    });
    setZoneModalOpen(false);
  };

  const filteredRoutes = useMemo(() => {
    const routes = deliverySettings?.roadRoutes || [];
    const q = routeFilter.trim().toLowerCase();
    if (!q) return routes.slice(0, 40);
    return routes.filter(
      (r) =>
        r.district.toLowerCase().includes(q) ||
        (r.localLevel || "").toLowerCase().includes(q) ||
        r.terrainType.toLowerCase().includes(q) ||
        r.routeStatus.toLowerCase().includes(q)
    );
  }, [deliverySettings?.roadRoutes, routeFilter]);

  const pointsById = useMemo(() => {
    const map = new Map<string, any>();
    (deliverySettings?.deliveryPoints || []).forEach((p) => map.set(p.id, p));
    return map;
  }, [deliverySettings?.deliveryPoints]);

  const hubsById = useMemo(() => {
    const map = new Map<string, any>();
    (deliverySettings?.hubs || []).forEach((h) => map.set(h.id, h));
    return map;
  }, [deliverySettings?.hubs]);

  return (
    <div className="space-y-6">
      {/* Top Nepal Coverage & One-Click Smooth Zone Initialization Banner */}
      <div className="bg-surface-primary p-5 rounded-3xl border border-border-default shadow-2xs flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-surface-info-soft text-text-info border border-border-default">
              Zone Entry System · Kathmandu Origin
            </span>
            <h2 className="text-base font-extrabold text-text-primary">
              Delivery Rates, Zones, Hubs &amp; Route Control
            </h2>
          </div>
          <p className="text-xs text-text-secondary">
            Coverage Hierarchy: 7 Provinces · 77 Districts · 753 Local Levels · 6,743 Wards · 125,587 Settlements
          </p>
        </div>

        <button
          type="button"
          onClick={() => postAction("initialize_standard_zones")}
          disabled={busyAction !== null}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent-info hover:opacity-90 text-text-inverse text-xs font-bold shadow-xs transition-all"
        >
          <Sparkles size={15} />
          <span>
            {busyAction === "initialize_standard_zones"
              ? "Initializing Zones..."
              : "Load Standard 4 Nepal Zone Entries (NPR 90–190)"}
          </span>
        </button>
      </div>

      {/* Sub-navigation Pills */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "zones", label: "Origin Hub & Zone Entries", icon: Building2 },
          { id: "pricing", label: "Parcel Formula & Surcharges", icon: SlidersHorizontal },
          { id: "routes", label: "Delivery Points & Road Routes", icon: Route },
          { id: "analytics", label: "Quotes Audit & Delivery Analytics", icon: BarChart3 },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubTab(item.id as any)}
              className={clsx(
                "px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all",
                subTab === item.id
                  ? "bg-accent-info text-text-inverse border-accent-info shadow-xs"
                  : "bg-surface-primary text-text-secondary border-border-default hover:border-accent-info hover:text-text-primary"
              )}
            >
              <Icon size={14} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* ================================================================= */}
      {/* SUBTAB 1: ORIGIN HUB & ZONE ENTRIES                               */}
      {/* ================================================================= */}
      {subTab === "zones" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Kathmandu Origin Warehouse Form */}
          <div className="lg:col-span-5 bg-surface-primary p-6 rounded-3xl border border-border-default shadow-2xs space-y-4">
            <div className="flex items-center gap-2 text-text-info font-bold text-sm">
              <Building2 size={18} />
              <span>Kathmandu Origin Warehouse</span>
            </div>
            <p className="text-xs text-text-secondary">
              Primary reference origin for all road distance calculations and courier dispatch.
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                postAction("update_dispatch", {
                  warehouseId,
                  label: hubLabel,
                  province: hubProvince,
                  district: hubDistrict,
                  municipality: hubMunicipality,
                  ward: hubWard,
                  toleStreet: hubTole,
                  phone: hubPhone,
                  latitude: Number(hubLat),
                  longitude: Number(hubLng),
                  dispatchTime: hubDispatchTime,
                  serviceCoverage: hubCoverage,
                });
              }}
              className="space-y-3 text-xs"
            >
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-text-secondary uppercase mb-1">
                    Warehouse ID
                  </label>
                  <input
                    type="text"
                    required
                    value={warehouseId}
                    onChange={(e) => setWarehouseId(e.target.value)}
                    className="w-full p-2 bg-input-background border border-input-border rounded-xl font-mono text-text-primary placeholder:text-placeholder-text"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-[10px] font-bold text-text-secondary uppercase mb-1">
                    Origin Hub Name
                  </label>
                  <input
                    type="text"
                    required
                    value={hubLabel}
                    onChange={(e) => setHubLabel(e.target.value)}
                    className="w-full p-2 bg-input-background border border-input-border rounded-xl text-text-primary placeholder:text-placeholder-text"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-text-secondary uppercase mb-1">
                    Province
                  </label>
                  <select
                    value={hubProvince}
                    onChange={(e) => setHubProvince(e.target.value as NepalProvince)}
                    className="w-full p-2 bg-input-background border border-input-border rounded-xl text-text-primary placeholder:text-placeholder-text"
                  >
                    {NEPAL_PROVINCES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-text-secondary uppercase mb-1">
                    District
                  </label>
                  <input
                    type="text"
                    required
                    value={hubDistrict}
                    onChange={(e) => setHubDistrict(e.target.value)}
                    className="w-full p-2 bg-input-background border border-input-border rounded-xl text-text-primary placeholder:text-placeholder-text"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-text-secondary uppercase mb-1">
                    Latitude
                  </label>
                  <input
                    type="text"
                    value={hubLat}
                    onChange={(e) => setHubLat(e.target.value)}
                    className="w-full p-2 bg-input-background border border-input-border rounded-xl font-mono text-text-primary placeholder:text-placeholder-text"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-text-secondary uppercase mb-1">
                    Longitude
                  </label>
                  <input
                    type="text"
                    value={hubLng}
                    onChange={(e) => setHubLng(e.target.value)}
                    className="w-full p-2 bg-input-background border border-input-border rounded-xl font-mono text-text-primary placeholder:text-placeholder-text"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-text-secondary uppercase mb-1">
                    Dispatch Time
                  </label>
                  <input
                    type="text"
                    value={hubDispatchTime}
                    onChange={(e) => setHubDispatchTime(e.target.value)}
                    className="w-full p-2 bg-input-background border border-input-border rounded-xl text-text-primary placeholder:text-placeholder-text"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-text-secondary uppercase mb-1">
                    Contact Phone
                  </label>
                  <input
                    type="text"
                    required
                    value={hubPhone}
                    onChange={(e) => setHubPhone(e.target.value)}
                    className="w-full p-2 bg-input-background border border-input-border rounded-xl text-text-primary placeholder:text-placeholder-text"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-text-secondary uppercase mb-1">
                  Service Coverage Summary
                </label>
                <input
                  type="text"
                  value={hubCoverage}
                  onChange={(e) => setHubCoverage(e.target.value)}
                  className="w-full p-2 bg-input-background border border-input-border rounded-xl text-text-primary placeholder:text-placeholder-text"
                />
              </div>

              <button
                type="submit"
                disabled={busyAction !== null}
                className="w-full py-2.5 bg-accent-info hover:opacity-90 text-text-inverse font-bold rounded-xl shadow-xs"
              >
                {busyAction === "update_dispatch" ? "Saving Origin..." : "Save Origin Warehouse"}
              </button>
            </form>
          </div>

          {/* Configured Zone Entries List */}
          <div className="lg:col-span-7 bg-surface-primary p-6 rounded-3xl border border-border-default shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-border-subtle">
              <div>
                <h2 className="text-base font-extrabold text-text-primary">
                  Configured Delivery Zone Entries
                </h2>
                <p className="text-xs text-text-secondary">
                  Each rate card acts as a configurable Zone Entry across Nepal&apos;s 77 districts (base for first 2 kg + transit promise).
                </p>
              </div>
              <button
                type="button"
                onClick={openNewZoneModal}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-accent-success hover:opacity-90 text-white rounded-xl text-xs font-bold"
              >
                <Plus size={14} />
                <span>Add Zone Entry</span>
              </button>
            </div>

            {(!deliverySettings?.zones || deliverySettings.zones.length === 0) ? (
              <div className="p-6 text-center border border-dashed border-border-default rounded-2xl space-y-2">
                <p className="text-xs font-semibold text-text-secondary">
                  No Zone Entries configured yet.
                </p>
                <p className="text-[11px] text-text-muted">
                  Click &quot;Load Standard 4 Nepal Zone Entries (NPR 90–190)&quot; above or add a custom zone entry.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {deliverySettings.zones.map((zone) => (
                  <div
                    key={zone.id}
                    className="p-4 bg-surface-secondary rounded-2xl border border-border-default space-y-3 text-xs"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <div className="font-extrabold text-text-primary flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-black px-2 py-0.5 rounded bg-surface-info-soft text-text-info border border-border-default">
                          ZONE ENTRY · {zone.zoneCode || "CUSTOM"}
                        </span>
                        <span>{zone.name}</span>
                        <span
                          className={clsx(
                            "text-[10px] font-bold px-2 py-0.5 rounded",
                            zone.isActive
                              ? "bg-surface-success-soft text-text-success border border-border-subtle"
                              : "bg-surface-secondary text-text-secondary border border-border-subtle"
                          )}
                        >
                          {zone.isActive ? "Active" : "Disabled"}
                        </span>
                      </div>
                      <p className="text-[11px] text-text-secondary font-semibold">
                        Base (up to 2 kg): NPR {zone.deliveryFeeNpr} · Extra kg: NPR{" "}
                        {zone.extraKgRateNpr ?? pricingForm.extraKgRateNpr} · Promise:{" "}
                        {zone.estimatedDeliveryDays}
                        {zone.remoteChargeNpr ? ` · Remote Fee: NPR ${zone.remoteChargeNpr}` : ""}
                      </p>
                      <p className="text-[11px] text-text-secondary">
                        Provinces:{" "}
                        {(zone.provincesCovered && zone.provincesCovered.length > 0
                          ? zone.provincesCovered
                          : [zone.province]
                        ).join(", ")}{" "}
                        · {zone.districts.length} Districts ({zone.districts.join(", ")})
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditZoneModal(zone)}
                        className="px-2.5 py-1.5 rounded-lg border border-border-default bg-surface-info-soft text-text-info font-bold text-[11px] inline-flex items-center gap-1"
                      >
                        <Edit2 size={12} />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          postAction("toggle_zone", { id: zone.id, isActive: !zone.isActive })
                        }
                        className="px-2.5 py-1.5 rounded-lg border border-border-default bg-surface-primary font-bold text-[11px] text-text-primary hover:bg-surface-elevated"
                      >
                        {zone.isActive ? "Disable" : "Enable"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Delete zone entry "${zone.name}"?`)) {
                            postAction("delete_zone", { id: zone.id });
                          }
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-border-default bg-surface-danger-soft text-text-danger font-bold text-[11px]"
                      >
                        Delete
                      </button>
                    </div>
                    </div>
                    {(() => {
                      const preview = getZoneCalculationPreview(zone, pricingForm);
                      return (
                        <div className="rounded-xl border border-border-default bg-surface-primary p-3 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-[10px] font-extrabold uppercase tracking-wide text-text-info">
                              Calculation preview · 2 kg parcel · NPR 3,000 COD
                            </p>
                            <span className="text-[10px] text-text-muted">Uses current formula settings</span>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-[10px]">
                            <div><span className="block text-text-muted">Zone freight</span><strong className="text-text-primary">NPR {preview.base.toFixed(2)}</strong></div>
                            <div><span className="block text-text-muted">Fuel</span><strong className="text-text-primary">NPR {preview.fuel.toFixed(2)}</strong></div>
                            <div><span className="block text-text-muted">COD</span><strong className="text-text-primary">NPR {preview.cod.toFixed(2)}</strong></div>
                            <div><span className="block text-text-muted">Remote</span><strong className="text-text-primary">NPR {preview.remote.toFixed(2)}</strong></div>
                            <div><span className="block text-text-muted">Return risk</span><strong className="text-text-primary">NPR {preview.returnRisk.toFixed(2)}</strong></div>
                            <div><span className="block text-text-muted">Estimated total</span><strong className="text-text-success">NPR {preview.total.toFixed(2)}</strong></div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* SUBTAB 2: PARCEL FORMULA, FUEL, COD & OPTIONAL SURCHARGES          */}
      {/* ================================================================= */}
      {subTab === "pricing" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            postAction("save_pricing_config", pricingForm);
          }}
          className="bg-surface-primary p-6 rounded-3xl border border-border-default shadow-2xs space-y-6 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border-subtle">
            <div>
              <h3 className="text-base font-extrabold text-text-primary">
                Parcel Weight, Fuel Surcharge, COD &amp; Optional Charges
              </h3>
              <p className="text-xs text-text-secondary">
                Formula: Freight = Zone Base Rate + (max(0, ceil(weightKg) - 2) × ExtraKg), plus Fuel %, COD % (never on prepaid), and optional surcharges.
              </p>
            </div>
            <button
              type="submit"
              disabled={busyAction !== null}
              className="px-4 py-2 bg-accent-info hover:opacity-90 text-text-inverse font-bold rounded-xl shadow-xs"
            >
              {busyAction === "save_pricing_config" ? "Saving..." : "Save Formula Configuration"}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { key: "extraKgRateNpr", label: "Extra Kg Rate (NPR / kg > 2kg)", step: "1" },
              { key: "fuelSurchargePercentage", label: "Fuel Surcharge (%)", step: "0.1" },
              { key: "codPercentage", label: "COD Handling Fee (%)", step: "0.1" },
              { key: "minimumCodChargeNpr", label: "Minimum COD Fee (NPR)", step: "1" },
              { key: "defaultItemWeightKg", label: "Fallback Item Weight (kg)", step: "0.1" },
              { key: "remoteChargeNpr", label: "Default Remote Area Charge (NPR)", step: "1" },
              { key: "fragileChargeNpr", label: "Fragile Handling Fee (NPR)", step: "1" },
              { key: "insuranceRatePct", label: "Parcel Insurance Rate (%)", step: "0.1" },
              { key: "oversizedChargeNpr", label: "Oversized Parcel Fee (NPR)", step: "1" },
              { key: "hubToDoorChargeNpr", label: "Hub-to-Door Transfer (NPR)", step: "1" },
              { key: "seasonalSurchargeNpr", label: "Seasonal Route Surcharge (NPR)", step: "1" },
              { key: "returnRiskChargeNpr", label: "Return Risk Buffer (NPR)", step: "1" },
              { key: "returnToOriginChargeNpr", label: "Return-to-Origin Charge (NPR)", step: "1" },
              { key: "failedAttemptChargeNpr", label: "Failed Attempt Fee (NPR)", step: "1" },
              { key: "quoteExpiryMinutes", label: "Quote Expiry Window (Mins)", step: "1" },
            ].map((field) => (
              <div key={field.key}>
                <label className="block text-[10px] font-bold text-text-secondary uppercase mb-1">
                  {field.label}
                </label>
                <input
                  type="number"
                  min={0}
                  step={field.step}
                  value={(pricingForm as any)[field.key]}
                  onChange={(e) =>
                    setPricingForm((prev) => ({
                      ...prev,
                      [field.key]: Number(e.target.value),
                    }))
                  }
                  className="w-full p-2.5 bg-input-background border border-input-border rounded-xl font-mono text-text-primary placeholder:text-placeholder-text"
                />
              </div>
            ))}
          </div>
        </form>
      )}

      {/* ================================================================= */}
      {/* SUBTAB 3: DELIVERY POINTS & ROAD ROUTES OVERRIDES                 */}
      {/* ================================================================= */}
      {subTab === "routes" && (
        <div className="space-y-4">
          <div className="bg-surface-primary p-5 rounded-3xl border border-border-default shadow-2xs flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold text-text-primary">
                Nepal Road Routes &amp; Settlement Access Classification
              </h3>
              <p className="text-xs text-text-secondary">
                Override motorcycle accessibility, seasonal closures, disable unsafe routes, or edit Kathmandu road distances.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                placeholder="Filter district, terrain, or status (e.g. Jumla, Pokhara, SEASONAL)..."
                value={routeFilter}
                onChange={(e) => setRouteFilter(e.target.value)}
                className="w-full sm:w-72 px-3 py-2 text-xs bg-input-background border border-input-border rounded-xl text-text-primary placeholder:text-placeholder-text"
              />
              <button
                type="button"
                onClick={() => setNewPointModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-accent-success hover:opacity-90 text-white font-bold text-xs rounded-xl shadow-xs"
              >
                <Plus size={14} />
                <span>Add Settlement Point</span>
              </button>
            </div>
          </div>

          {newPointModalOpen && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await postAction("save_delivery_point", {
                  province: newPtProvince,
                  district: newPtDistrict,
                  localLevel: newPtLocalLevel,
                  wardNumber: Number(newPtWard) || 1,
                  settlementName: newPtSettlement,
                  nearestHubId: newPtHubId,
                  accessStatus: newPtAccessStatus,
                  bikeAccessible: newPtBike,
                  seasonalAccess: newPtSeasonal,
                });
                setNewPtSettlement("");
                setNewPointModalOpen(false);
              }}
              className="bg-surface-primary p-5 rounded-3xl border border-border-default shadow-2xs space-y-3 text-xs"
            >
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-text-primary">
                  Add / Assign Settlement Delivery Point to Hub
                </span>
                <button type="button" onClick={() => setNewPointModalOpen(false)} className="text-text-muted">
                  <X size={16} />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <select
                  value={newPtProvince}
                  onChange={(e) => setNewPtProvince(e.target.value as NepalProvince)}
                  className="p-2 bg-input-background border border-input-border rounded-xl text-text-primary placeholder:text-placeholder-text"
                >
                  {NEPAL_PROVINCES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  placeholder="District (e.g. Jumla)"
                  value={newPtDistrict}
                  onChange={(e) => setNewPtDistrict(e.target.value)}
                  className="p-2 bg-input-background border border-input-border rounded-xl text-text-primary placeholder:text-placeholder-text"
                />
                <input
                  type="text"
                  required
                  placeholder="Local Level / Municipality"
                  value={newPtLocalLevel}
                  onChange={(e) => setNewPtLocalLevel(e.target.value)}
                  className="p-2 bg-input-background border border-input-border rounded-xl text-text-primary placeholder:text-placeholder-text"
                />
                <input
                  type="text"
                  required
                  placeholder="Settlement Name (e.g. Patarasi Bazar)"
                  value={newPtSettlement}
                  onChange={(e) => setNewPtSettlement(e.target.value)}
                  className="p-2 bg-input-background border border-input-border rounded-xl text-text-primary placeholder:text-placeholder-text"
                />
                <select
                  value={newPtHubId}
                  onChange={(e) => setNewPtHubId(e.target.value)}
                  className="p-2 bg-input-background border border-input-border rounded-xl text-text-primary placeholder:text-placeholder-text"
                >
                  {(deliverySettings?.hubs || []).map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name}
                    </option>
                  ))}
                </select>
                <select
                  value={newPtAccessStatus}
                  onChange={(e) => setNewPtAccessStatus(e.target.value as DeliveryAccessStatus)}
                  className="p-2 bg-input-background border border-input-border rounded-xl text-text-primary placeholder:text-placeholder-text"
                >
                  {ACCESS_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <label className="inline-flex items-center gap-1.5">
                  <input type="checkbox" checked={newPtBike} onChange={(e) => setNewPtBike(e.target.checked)} />
                  <span>Bike Accessible</span>
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input type="checkbox" checked={newPtSeasonal} onChange={(e) => setNewPtSeasonal(e.target.checked)} />
                  <span>Seasonal Route Restriction</span>
                </label>
                <button type="submit" className="ml-auto px-4 py-2 bg-accent-success text-white rounded-xl font-bold">
                  Save Settlement Point
                </button>
              </div>
            </form>
          )}

          <div className="bg-surface-primary rounded-3xl border border-border-default shadow-2xs overflow-x-auto">
            <table className="w-full text-left text-xs divide-y divide-border-subtle">
              <thead className="bg-surface-secondary text-[10px] font-bold uppercase text-text-secondary">
                <tr>
                  <th className="py-3 px-4">District / Settlement</th>
                  <th className="py-3 px-4">KTM Distance &amp; Terrain</th>
                  <th className="py-3 px-4">Nearest Hub</th>
                  <th className="py-3 px-4">Access &amp; Bike Status</th>
                  <th className="py-3 px-4">Route Status</th>
                  <th className="py-3 px-4 text-right">Admin Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {filteredRoutes.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-text-secondary">
                      No routes loaded yet. Click &quot;Load Standard 4 Nepal Zone Entries&quot; above to initialize all 77 districts.
                    </td>
                  </tr>
                ) : (
                  filteredRoutes.map((route) => {
                    const pt = pointsById.get(route.destinationPointId);
                    const hub = pt ? hubsById.get(pt.nearestHubId) : null;
                    return (
                      <tr key={route.id} className="hover:bg-surface-secondary">
                        <td className="py-3 px-4">
                          <div className="font-bold text-text-primary">{route.district}</div>
                          <div className="text-[11px] text-text-secondary">
                            {pt?.localLevel || route.localLevel || "District Hub"}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-mono font-bold text-text-info">
                            {route.roadDistanceKm} km
                          </div>
                          <div className="text-[10px] text-text-secondary">
                            {route.terrainType} · {route.routeType}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-text-secondary">
                          {hub?.name || pt?.nearestHubId || "Kathmandu Central Hub"}
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-surface-secondary text-text-primary border border-border-default">
                            {pt?.accessStatus || "BIKE_HUB"}
                          </span>
                          <span className="block text-[10px] text-text-secondary mt-0.5">
                            Bike: {(pt?.bikeAccessible ?? route.bikeAllowed) ? "Accessible" : "No / Restricted"}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={clsx(
                              "text-[10px] font-bold px-2 py-0.5 rounded",
                              route.routeStatus === "VERIFIED_ACTIVE"
                                ? "bg-surface-success-soft text-text-success border border-border-subtle"
                                : route.routeStatus === "SEASONAL_RESTRICTED"
                                ? "bg-surface-warning-soft text-text-warning border border-border-subtle"
                                : "bg-surface-danger-soft text-text-danger border border-border-subtle"
                            )}
                          >
                            {route.routeStatus}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => setEditingRoute({ ...route, point: pt })}
                            className="px-2.5 py-1 rounded-lg border border-border-default bg-surface-info-soft text-text-info font-bold text-[11px]"
                          >
                            Override / Edit
                          </button>
                          {route.routeStatus !== "UNSAFE_DISABLED" ? (
                            <button
                              type="button"
                              onClick={() =>
                                postAction("save_road_route", {
                                  id: route.id,
                                  routeStatus: "UNSAFE_DISABLED",
                                  seasonalRestriction: "Disabled by Administrator for route safety.",
                                })
                              }
                              className="px-2.5 py-1 rounded-lg border border-border-default bg-surface-danger-soft text-text-danger font-bold text-[11px]"
                            >
                              Disable Unsafe
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                postAction("save_road_route", {
                                  id: route.id,
                                  routeStatus: "VERIFIED_ACTIVE",
                                  seasonalRestriction: "",
                                })
                              }
                              className="px-2.5 py-1 rounded-lg border border-border-default bg-surface-success-soft text-text-success font-bold text-[11px]"
                            >
                              Re-enable
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* SUBTAB 4: DELIVERY ANALYTICS, QUOTES VS ACTUAL & EXCEPTIONS       */}
      {/* ================================================================= */}
      {subTab === "analytics" && (
        <div className="space-y-6">
          {/* Analytics Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {[
              { label: "Avg Delivery Fee", val: `NPR ${deliveryAnalytics?.averageDeliveryFeeNpr ?? 0}` },
              { label: "Avg Road Distance", val: `${deliveryAnalytics?.averageRoadDistanceKm ?? 0} km` },
              { label: "Avg Parcel Weight", val: `${deliveryAnalytics?.averageParcelWeightKg ?? 0} kg` },
              { label: "Bike-Accessible %", val: `${deliveryAnalytics?.bikeAccessiblePct ?? 0}%` },
              { label: "Remote-Area Order %", val: `${deliveryAnalytics?.remoteAreaOrderPct ?? 0}%` },
              { label: "Failed Delivery %", val: `${deliveryAnalytics?.failedDeliveryPct ?? 0}%` },
              { label: "RTO Cost", val: `NPR ${deliveryAnalytics?.returnToOriginCostNpr ?? 0}` },
              { label: "Avg COD Charge", val: `NPR ${deliveryAnalytics?.averageCodChargeNpr ?? 0}` },
              { label: "Quoted vs Actual Cost", val: `NPR ${deliveryAnalytics?.averageQuotedCostNpr ?? 0} / ${deliveryAnalytics?.averageActualCourierCostNpr ?? 0}` },
              { label: "Avg Net Order Margin", val: `NPR ${deliveryAnalytics?.averageNetOrderMarginNpr ?? 0}` },
            ].map((stat) => (
              <div
                key={stat.label}
                className="bg-surface-primary p-4 rounded-2xl border border-border-default shadow-2xs"
              >
                <span className="text-[10px] font-bold uppercase text-text-secondary block">
                  {stat.label}
                </span>
                <span className="text-base font-black text-text-primary mt-1 block">
                  {stat.val}
                </span>
              </div>
            ))}
          </div>

          {/* Quotes Audit Log Table (Compare Quoted vs Actual Cost) */}
          <div className="bg-surface-primary p-6 rounded-3xl border border-border-default shadow-2xs space-y-4">
            <h3 className="text-sm font-extrabold text-text-primary">
              Recent Delivery Quotes &amp; Actual Courier Cost Audit
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs divide-y divide-border-subtle">
                <thead className="bg-surface-secondary text-[10px] font-bold uppercase text-text-secondary">
                  <tr>
                    <th className="py-2.5 px-3">Quote ID</th>
                    <th className="py-2.5 px-3">Destination</th>
                    <th className="py-2.5 px-3">Zone / Weight</th>
                    <th className="py-2.5 px-3">Quoted Fee</th>
                    <th className="py-2.5 px-3">Actual Courier Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {(!deliverySettings?.quotesLog || deliverySettings.quotesLog.length === 0) ? (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-text-secondary">
                        No checkout delivery quotes generated yet.
                      </td>
                    </tr>
                  ) : (
                    deliverySettings.quotesLog.slice(0, 20).map((q) => (
                      <tr key={q.id}>
                        <td className="py-2.5 px-3 font-mono font-bold text-text-primary">{q.id}</td>
                        <td className="py-2.5 px-3">
                          {q.district}, {q.province} ({q.roadDistanceKm} km)
                        </td>
                        <td className="py-2.5 px-3">
                          {q.zoneName} · {q.chargeableWeightKg} kg
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold text-text-info">
                          NPR {q.totalChargeNpr}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              min={0}
                              placeholder={
                                q.actualCourierCostNpr !== null && q.actualCourierCostNpr !== undefined
                                  ? String(q.actualCourierCostNpr)
                                  : "Actual NPR"
                              }
                              value={actualCostDrafts[q.id] ?? ""}
                              onChange={(e) =>
                                setActualCostDrafts((prev) => ({ ...prev, [q.id]: e.target.value }))
                              }
                              className="w-24 p-1.5 text-xs bg-input-background border border-input-border rounded-lg text-text-primary placeholder:text-placeholder-text"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                postAction("record_actual_cost", {
                                  quoteId: q.id,
                                  actualCourierCostNpr: Number(actualCostDrafts[q.id]),
                                })
                              }
                              className="px-2.5 py-1 bg-accent-info text-text-inverse rounded-lg text-[11px] font-bold"
                            >
                              Save
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Failed Delivery Attempts & Route Exceptions Logging */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                postAction("record_attempt", {
                  orderId: attemptOrderId,
                  attemptStatus,
                  failureReason: attemptReason,
                  actualCourierCostNpr: attemptActualCost ? Number(attemptActualCost) : undefined,
                });
                setAttemptOrderId("");
                setAttemptReason("");
                setAttemptActualCost("");
              }}
              className="bg-surface-primary p-6 rounded-3xl border border-border-default shadow-2xs space-y-3 text-xs"
            >
              <h3 className="text-sm font-extrabold text-text-primary">
                Log Delivery Attempt / RTO
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  placeholder="Order Number (e.g. GK-...)"
                  value={attemptOrderId}
                  onChange={(e) => setAttemptOrderId(e.target.value)}
                  className="p-2 bg-input-background border border-input-border rounded-xl text-text-primary placeholder:text-placeholder-text"
                />
                <select
                  value={attemptStatus}
                  onChange={(e) => setAttemptStatus(e.target.value as any)}
                  className="p-2 bg-input-background border border-input-border rounded-xl text-text-primary placeholder:text-placeholder-text"
                >
                  <option value="DELIVERED">DELIVERED</option>
                  <option value="FAILED">FAILED ATTEMPT</option>
                  <option value="RETURN_TO_ORIGIN">RETURN TO ORIGIN</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Reason (e.g. Customer unreachable)"
                  value={attemptReason}
                  onChange={(e) => setAttemptReason(e.target.value)}
                  className="p-2 bg-input-background border border-input-border rounded-xl text-text-primary placeholder:text-placeholder-text"
                />
                <input
                  type="number"
                  min={0}
                  placeholder="Courier Cost (NPR)"
                  value={attemptActualCost}
                  onChange={(e) => setAttemptActualCost(e.target.value)}
                  className="p-2 bg-input-background border border-input-border rounded-xl text-text-primary placeholder:text-placeholder-text"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 bg-accent-info text-text-inverse font-bold rounded-xl"
              >
                Save Attempt Log
              </button>
            </form>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                postAction("record_exception", {
                  district: excDistrict,
                  exceptionType: excType,
                  severity: excSeverity,
                  notes: excNotes,
                });
                setExcNotes("");
              }}
              className="bg-surface-primary p-6 rounded-3xl border border-border-default shadow-2xs space-y-3 text-xs"
            >
              <h3 className="text-sm font-extrabold text-text-primary">
                Log Route / Weather Exception
              </h3>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  required
                  placeholder="District"
                  value={excDistrict}
                  onChange={(e) => setExcDistrict(e.target.value)}
                  className="p-2 bg-input-background border border-input-border rounded-xl text-text-primary placeholder:text-placeholder-text"
                />
                <select
                  value={excType}
                  onChange={(e) => setExcType(e.target.value as any)}
                  className="p-2 bg-input-background border border-input-border rounded-xl text-text-primary placeholder:text-placeholder-text"
                >
                  <option value="LANDSLIDE">LANDSLIDE</option>
                  <option value="SEASONAL_CLOSURE">SEASONAL_CLOSURE</option>
                  <option value="WEATHER_DELAY">WEATHER_DELAY</option>
                  <option value="UNREACHABLE_ADDRESS">UNREACHABLE_ADDRESS</option>
                  <option value="REFUSED_COD">REFUSED_COD</option>
                </select>
                <select
                  value={excSeverity}
                  onChange={(e) => setExcSeverity(e.target.value as any)}
                  className="p-2 bg-input-background border border-input-border rounded-xl text-text-primary placeholder:text-placeholder-text"
                >
                  <option value="LOW">LOW</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="HIGH">HIGH</option>
                  <option value="CRITICAL">CRITICAL</option>
                </select>
              </div>
              <input
                type="text"
                placeholder="Restriction details / road update..."
                value={excNotes}
                onChange={(e) => setExcNotes(e.target.value)}
                className="w-full p-2 bg-input-background border border-input-border rounded-xl text-text-primary placeholder:text-placeholder-text"
              />
              <button
                type="submit"
                className="px-4 py-2 btn-primary-orange font-bold rounded-xl"
              >
                Report Route Exception
              </button>
            </form>
          </div>

          {/* Province & District Avg Cost + Exceptions & Audit Trail */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
            <div className="bg-surface-primary p-6 rounded-3xl border border-border-default shadow-2xs space-y-3">
              <h3 className="text-sm font-extrabold text-text-primary">
                Average Delivery Fee by Province &amp; District
              </h3>
              {(deliveryAnalytics?.byProvince || []).length === 0 ? (
                <p className="text-text-secondary">No provincial delivery records yet.</p>
              ) : (
                <div className="space-y-2">
                  {deliveryAnalytics.byProvince.map((p: any) => (
                    <div key={p.province} className="flex justify-between py-1 border-b border-border-subtle">
                      <span className="font-bold text-text-primary">
                        {p.province} ({p.ordersOrQuotes} shipments)
                      </span>
                      <span className="font-mono font-semibold text-text-info">
                        Avg NPR {p.avgFeeNpr}
                      </span>
                    </div>
                  ))}
                  {(deliveryAnalytics?.byDistrict || []).slice(0, 8).map((d: any) => (
                    <div key={`${d.province}-${d.district}`} className="flex justify-between text-[11px] text-text-secondary">
                      <span>{d.district} ({d.province})</span>
                      <span className="font-mono">Avg NPR {d.avgFeeNpr}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-surface-primary p-6 rounded-3xl border border-border-default shadow-2xs space-y-3">
              <h3 className="text-sm font-extrabold text-text-primary">
                Active Route Exceptions &amp; Recent Rate Audit Log
              </h3>
              {(deliverySettings?.exceptions || []).filter((e) => !e.resolved).map((e) => (
                <div key={e.id} className="p-2.5 bg-surface-warning-soft border border-border-default rounded-xl flex items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-text-warning">
                      {e.district || e.orderId}: {e.exceptionType} ({e.severity})
                    </span>
                    {e.notes && <p className="text-[11px] text-text-warning">{e.notes}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => postAction("resolve_exception", { exceptionId: e.id })}
                    className="px-2.5 py-1 bg-surface-primary text-text-primary rounded-lg border border-border-default text-[11px] font-bold"
                  >
                    Resolve
                  </button>
                </div>
              ))}
              <div className="space-y-1.5 max-h-48 overflow-y-auto pt-1">
                {(deliverySettings?.auditLog || []).slice(0, 10).map((entry) => (
                  <div key={entry.id} className="text-[11px] text-text-secondary border-b border-border-subtle pb-1">
                    <span className="font-mono text-[10px] text-text-info font-bold">[{entry.action}]</span>{" "}
                    {entry.details} <span className="text-text-muted">({entry.actorId})</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* ZONE ENTRY ADD / EDIT MODAL                                       */}
      {/* ================================================================= */}
      {zoneModalOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-surface-elevated rounded-3xl p-6 max-w-lg w-full space-y-4 shadow-xl border border-border-default max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-border-subtle">
              <h3 className="font-bold text-sm text-text-primary">
                {editingZoneId ? "Edit Delivery Zone Entry" : "Add Delivery Zone Entry"}
              </h3>
              <button
                type="button"
                onClick={() => setZoneModalOpen(false)}
                className="text-text-muted hover:text-text-primary"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveZoneSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-text-secondary uppercase mb-1">
                    Zone Entry Code
                  </label>
                  <select
                    value={zoneCode}
                    onChange={(e) => setZoneCode(e.target.value as DeliveryZoneCode)}
                    className="w-full p-2 bg-input-background border border-input-border rounded-xl text-text-primary placeholder:text-placeholder-text"
                  >
                    <option value="ZONE_1">ZONE_1</option>
                    <option value="ZONE_2">ZONE_2</option>
                    <option value="ZONE_3">ZONE_3</option>
                    <option value="ZONE_4">ZONE_4</option>
                    <option value="CUSTOM">CUSTOM</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-text-secondary uppercase mb-1">
                    Terrain Type
                  </label>
                  <select
                    value={zoneTerrain}
                    onChange={(e) => setZoneTerrain(e.target.value as TerrainType)}
                    className="w-full p-2 bg-input-background border border-input-border rounded-xl text-text-primary placeholder:text-placeholder-text"
                  >
                    <option value="VALLEY">VALLEY</option>
                    <option value="TERAI">TERAI</option>
                    <option value="HILLS">HILLS</option>
                    <option value="MOUNTAIN">MOUNTAIN</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-text-secondary uppercase mb-1">
                  Zone Entry Name
                </label>
                <input
                  type="text"
                  required
                  value={zoneName}
                  onChange={(e) => setZoneName(e.target.value)}
                  placeholder="e.g. Zone 1 — Kathmandu Valley"
                  className="w-full p-2 bg-input-background border border-input-border rounded-xl text-text-primary placeholder:text-placeholder-text"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-text-secondary uppercase mb-1">
                  Primary Province &amp; Multi-Province Coverage
                </label>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {NEPAL_PROVINCES.map((p) => {
                    const checked = zoneProvincesCovered.includes(p);
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => {
                          setZoneProvince(p);
                          setZoneProvincesCovered((prev) =>
                            checked && prev.length > 1
                              ? prev.filter((x) => x !== p)
                              : checked
                              ? prev
                              : [...prev, p]
                          );
                        }}
                        className={clsx(
                          "px-2.5 py-1 rounded-lg border text-[11px] font-bold",
                          checked
                            ? "bg-accent-info text-text-inverse border-accent-info"
                            : "bg-surface-secondary text-text-secondary border-border-default hover:text-text-primary"
                        )}
                      >
                        {p}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-text-secondary uppercase mb-1">
                  Covered Districts (comma-separated)
                </label>
                <textarea
                  rows={2}
                  required
                  value={zoneDistricts}
                  onChange={(e) => setZoneDistricts(e.target.value)}
                  className="w-full p-2 bg-input-background border border-input-border rounded-xl text-text-primary placeholder:text-placeholder-text"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-text-secondary uppercase mb-1">
                    Base 2 kg Rate (NPR)
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={zoneFee}
                    onChange={(e) => setZoneFee(Number(e.target.value))}
                    className="w-full p-2 bg-input-background border border-input-border rounded-xl text-text-primary placeholder:text-placeholder-text"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-text-secondary uppercase mb-1">
                    Extra Kg Override (Optional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={zoneExtraKg}
                    onChange={(e) => setZoneExtraKg(e.target.value)}
                    placeholder="100"
                    className="w-full p-2 bg-input-background border border-input-border rounded-xl text-text-primary placeholder:text-placeholder-text"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-text-secondary uppercase mb-1">
                    Remote Charge (NPR)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={zoneRemoteFee}
                    onChange={(e) => setZoneRemoteFee(e.target.value)}
                    className="w-full p-2 bg-input-background border border-input-border rounded-xl text-text-primary placeholder:text-placeholder-text"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-text-secondary uppercase mb-1">
                    Delivery Promise
                  </label>
                  <input
                    type="text"
                    value={zoneDays}
                    onChange={(e) => setZoneDays(e.target.value)}
                    className="w-full p-2 bg-input-background border border-input-border rounded-xl text-text-primary placeholder:text-placeholder-text"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setZoneModalOpen(false)}
                  className="px-4 py-2 border border-border-default bg-surface-primary hover:bg-surface-secondary rounded-xl text-text-primary font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyAction !== null}
                  className="px-4 py-2 bg-accent-info hover:opacity-90 text-text-inverse rounded-xl font-bold shadow-xs"
                >
                  {busyAction === "save_zone" ? "Saving..." : "Save Zone Entry"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* ROUTE / DELIVERY POINT ADMIN OVERRIDE MODAL                       */}
      {/* ================================================================= */}
      {editingRoute && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-surface-elevated rounded-3xl p-6 max-w-md w-full space-y-4 shadow-xl border border-border-default">
            <div className="flex items-center justify-between pb-2 border-b border-border-subtle">
              <h3 className="font-bold text-sm text-text-primary">
                Override Route &amp; Settlement Access ({editingRoute.district})
              </h3>
              <button
                type="button"
                onClick={() => setEditingRoute(null)}
                className="text-text-muted hover:text-text-primary"
              >
                <X size={18} />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await postAction("save_road_route", {
                  id: editingRoute.id,
                  district: editingRoute.district,
                  roadDistanceKm: Number(editingRoute.roadDistanceKm),
                  routeStatus: editingRoute.routeStatus,
                  bikeAllowed: Boolean(editingRoute.bikeAllowed),
                  seasonalRestriction: editingRoute.seasonalRestriction || "",
                });
                if (editingRoute.point) {
                  await postAction("save_delivery_point", {
                    ...editingRoute.point,
                    accessStatus: editingRoute.point.accessStatus,
                    bikeAccessible: Boolean(editingRoute.bikeAllowed),
                    seasonalAccess: editingRoute.routeStatus === "SEASONAL_RESTRICTED",
                  });
                }
                setEditingRoute(null);
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block text-[10px] font-bold text-text-secondary uppercase mb-1">
                  Road Distance from Kathmandu (km)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.5"
                  value={editingRoute.roadDistanceKm}
                  onChange={(e) =>
                    setEditingRoute((r: any) => ({ ...r, roadDistanceKm: e.target.value }))
                  }
                  className="w-full p-2 bg-input-background border border-input-border rounded-xl text-text-primary placeholder:text-placeholder-text"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-text-secondary uppercase mb-1">
                  Route Status
                </label>
                <select
                  value={editingRoute.routeStatus}
                  onChange={(e) =>
                    setEditingRoute((r: any) => ({ ...r, routeStatus: e.target.value }))
                  }
                  className="w-full p-2 bg-input-background border border-input-border rounded-xl text-text-primary placeholder:text-placeholder-text"
                >
                  {ROUTE_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              {editingRoute.point && (
                <div>
                  <label className="block text-[10px] font-bold text-text-secondary uppercase mb-1">
                    Access Classification Status
                  </label>
                  <select
                    value={editingRoute.point.accessStatus}
                    onChange={(e) =>
                      setEditingRoute((r: any) => ({
                        ...r,
                        point: { ...r.point, accessStatus: e.target.value },
                      }))
                    }
                    className="w-full p-2 bg-input-background border border-input-border rounded-xl text-text-primary placeholder:text-placeholder-text"
                  >
                    {ACCESS_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <label className="flex items-center gap-2 font-semibold text-text-primary">
                <input
                  type="checkbox"
                  checked={Boolean(editingRoute.bikeAllowed)}
                  onChange={(e) =>
                    setEditingRoute((r: any) => ({ ...r, bikeAllowed: e.target.checked }))
                  }
                />
                <span>Motorcycle Accessible</span>
              </label>
              <div>
                <label className="block text-[10px] font-bold text-text-secondary uppercase mb-1">
                  Seasonal Restriction / Notes
                </label>
                <input
                  type="text"
                  value={editingRoute.seasonalRestriction || ""}
                  onChange={(e) =>
                    setEditingRoute((r: any) => ({ ...r, seasonalRestriction: e.target.value }))
                  }
                  className="w-full p-2 bg-input-background border border-input-border rounded-xl text-text-primary placeholder:text-placeholder-text"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingRoute(null)}
                  className="px-4 py-2 border border-border-default bg-surface-primary hover:bg-surface-secondary text-text-primary rounded-xl font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-accent-info text-text-inverse rounded-xl font-bold"
                >
                  Save Route Override
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
