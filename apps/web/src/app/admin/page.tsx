"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { 
  Package, 
  MapPin, 
  FileSpreadsheet, 
  RefreshCw, 
  AlertTriangle, 
  CheckCircle2, 
  Truck, 
  Sliders, 
  Search,
  Plus,
  AlertCircle,
  Clock,
  ArrowUpRight,
  Filter,
  Navigation,
  Edit2,
  Trash2,
  ToggleLeft,
  ToggleRight,
  Info,
  Building2,
  History,
} from "lucide-react";
import { useAdminAuthStore } from "../../store/adminAuthStore";
import { NepalProvince } from "@/lib/customer-store";
import { DeliverySettings, DeliveryZoneRate } from "@/lib/delivery-rates";

const NEPAL_PROVINCES: NepalProvince[] = [
  "Koshi",
  "Madhesh",
  "Bagmati",
  "Gandaki",
  "Lumbini",
  "Karnali",
  "Sudurpashchim",
];

export default function FullAdminDashboard() {
  const { user, ready } = useAdminAuthStore();
  const router = useRouter();
  const searchParams = useSearchParams();

  // Primary operational tabs: Orders, Inventory, Delivery Rates & Hub
  const [activeTab, setActiveTab] = useState<"orders" | "inventory" | "delivery-rates">("orders");

  useEffect(() => {
    const tab = searchParams.get("tab");
    if (tab && ["orders", "inventory", "delivery-rates"].includes(tab)) {
      setActiveTab(tab as "orders" | "inventory" | "delivery-rates");
    }
  }, [searchParams]);

  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState<any[]>([]);
  const [inventory, setInventory] = useState<any>({ movements: [], balances: [] });
  const [deliverySettings, setDeliverySettings] = useState<DeliverySettings | null>(null);
  const [error, setError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date());

  // Inventory adjustment modal form
  const [adjSku, setAdjSku] = useState("");
  const [adjDelta, setAdjDelta] = useState(10);
  const [adjReason, setAdjReason] = useState("");
  const [isAdjusting, setIsAdjusting] = useState(false);

  // Orders filter & search
  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("all");

  // Delivery Rates & Hub Form State
  const [isSavingDispatch, setIsSavingDispatch] = useState(false);
  const [hubLabel, setHubLabel] = useState("");
  const [hubProvince, setHubProvince] = useState<NepalProvince>("Bagmati");
  const [hubDistrict, setHubDistrict] = useState("");
  const [hubMunicipality, setHubMunicipality] = useState("");
  const [hubWard, setHubWard] = useState("1");
  const [hubTole, setHubTole] = useState("");
  const [hubPhone, setHubPhone] = useState("");

  // Zone Modal / Form
  const [zoneModalOpen, setZoneModalOpen] = useState(false);
  const [isSavingZone, setIsSavingZone] = useState(false);
  const [editingZoneId, setEditingZoneId] = useState<string | null>(null);
  const [zoneName, setZoneName] = useState("");
  const [zoneProvince, setZoneProvince] = useState<NepalProvince>("Bagmati");
  const [zoneDistricts, setZoneDistricts] = useState("");
  const [zoneFee, setZoneFee] = useState<number>(50);
  const [zoneMinOrder, setZoneMinOrder] = useState<string>("");
  const [zoneDays, setZoneDays] = useState("1-2 business days");

  // Check admin authorization
  useEffect(() => {
    if (ready && (!user || user.role !== "admin")) {
      router.push("/admin-login");
    }
  }, [user, ready, router]);

  // Fetch full operational data
  const fetchData = async () => {
    setLoading(true);
    setError("");
    try {
      // 1. Orders
      const oRes = await fetch(`/api/admin/orders?status=${orderStatusFilter}&search=${encodeURIComponent(orderSearch)}`);
      const oData = await oRes.json();
      if (oData.success) setOrders(oData.data);

      // 2. Inventory & Ledger
      const iRes = await fetch("/api/admin/inventory/movements");
      const iData = await iRes.json();
      if (iData.success) setInventory(iData.data);

      // 3. Delivery Rates & Hub
      const dRes = await fetch("/api/admin/delivery-rates");
      const dData = await dRes.json();
      if (dData.success && dData.data) {
        setDeliverySettings(dData.data);
        if (dData.data.dispatchLocation?.isConfigured) {
          setHubLabel(dData.data.dispatchLocation.label || "");
          setHubProvince(dData.data.dispatchLocation.province || "Bagmati");
          setHubDistrict(dData.data.dispatchLocation.district || "");
          setHubMunicipality(dData.data.dispatchLocation.municipality || "");
          setHubWard(dData.data.dispatchLocation.ward || "1");
          setHubTole(dData.data.dispatchLocation.toleStreet || "");
          setHubPhone(dData.data.dispatchLocation.phone || "");
        }
      }

      setLastRefreshed(new Date());
    } catch (err: any) {
      setError(err.message || "Failed to load admin data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user && user.role === "admin") {
      fetchData();
    }
  }, [user, orderStatusFilter]);

  // Handle order search on submit
  const handleOrderSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchData();
  };

  // Update order status action
  const handleUpdateOrderStatus = async (orderId: string, status: string, trackingNumber?: string) => {
    try {
      const res = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, status, trackingNumber }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setActionSuccess(data.message || `Order status updated to ${status}`);
      setTimeout(() => setActionSuccess(""), 4000);
      fetchData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Manual inventory adjustment
  const handleAdjustInventory = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsAdjusting(true);
    try {
      const res = await fetch("/api/admin/inventory/adjust", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sku: adjSku,
          quantityDelta: adjDelta,
          reason: adjReason,
          actorId: (user as any)?.walletAddress || "admin-system",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setActionSuccess(data.message || "Inventory adjusted successfully");
      setTimeout(() => setActionSuccess(""), 4000);
      setAdjSku("");
      setAdjReason("");
      fetchData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsAdjusting(false);
    }
  };

  // Save Dispatch Warehouse Hub
  const handleSaveDispatchHub = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingDispatch(true);
    setError("");
    try {
      const res = await fetch("/api/admin/delivery-rates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_dispatch",
          label: hubLabel,
          province: hubProvince,
          district: hubDistrict,
          municipality: hubMunicipality,
          ward: hubWard,
          toleStreet: hubTole,
          phone: hubPhone,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to update dispatch hub.");

      setActionSuccess("Dispatch warehouse hub saved successfully.");
      setTimeout(() => setActionSuccess(""), 4000);
      setDeliverySettings(json.data);
    } catch (err: any) {
      setError(err.message || "Failed to update dispatch hub.");
    } finally {
      setIsSavingDispatch(false);
    }
  };

  // Open Zone Modal for Add
  const handleOpenAddZone = () => {
    setEditingZoneId(null);
    setZoneName("");
    setZoneProvince("Bagmati");
    setZoneDistricts("Kathmandu, Lalitpur, Bhaktapur");
    setZoneFee(50);
    setZoneMinOrder("");
    setZoneDays("1-2 business days");
    setZoneModalOpen(true);
  };

  // Open Zone Modal for Edit
  const handleOpenEditZone = (zone: DeliveryZoneRate) => {
    setEditingZoneId(zone.id);
    setZoneName(zone.name);
    setZoneProvince(zone.province);
    setZoneDistricts(zone.districts.join(", "));
    setZoneFee(zone.deliveryFeeNpr);
    setZoneMinOrder(zone.minOrderForFreeDelivery ? String(zone.minOrderForFreeDelivery) : "");
    setZoneDays(zone.estimatedDeliveryDays || "1-2 business days");
    setZoneModalOpen(true);
  };

  // Save Zone (Add or Edit)
  const handleSaveZone = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingZone(true);
    setError("");
    try {
      const res = await fetch("/api/admin/delivery-rates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_zone",
          id: editingZoneId,
          name: zoneName,
          province: zoneProvince,
          districts: zoneDistricts,
          deliveryFeeNpr: zoneFee,
          minOrderForFreeDelivery: zoneMinOrder ? Number(zoneMinOrder) : null,
          estimatedDeliveryDays: zoneDays,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save delivery zone.");

      setActionSuccess(json.message || "Delivery zone saved successfully.");
      setTimeout(() => setActionSuccess(""), 4000);
      setDeliverySettings(json.data);
      setZoneModalOpen(false);
    } catch (err: any) {
      setError(err.message || "Failed to save delivery zone.");
    } finally {
      setIsSavingZone(false);
    }
  };

  // Delete Zone
  const handleDeleteZone = async (zoneId: string, name: string) => {
    if (!window.confirm(`Are you sure you want to remove delivery zone "${name}"?`)) return;
    try {
      const res = await fetch("/api/admin/delivery-rates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete_zone", zoneId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to delete zone.");

      setActionSuccess(`Zone "${name}" removed.`);
      setTimeout(() => setActionSuccess(""), 4000);
      setDeliverySettings(json.data);
    } catch (err: any) {
      setError(err.message || "Failed to delete zone.");
    }
  };

  // Toggle Zone Status
  const handleToggleZone = async (zoneId: string, currentActive: boolean) => {
    try {
      const res = await fetch("/api/admin/delivery-rates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggle_zone", zoneId, isActive: !currentActive }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to toggle zone.");

      setDeliverySettings(json.data);
    } catch (err: any) {
      setError(err.message || "Failed to update zone.");
    }
  };

  if (!user || user.role !== "admin") {
    return (
      <div className="container mx-auto px-4 py-24 text-center">
        <p className="text-slate-500 font-semibold">Verifying administrator permissions...</p>
      </div>
    );
  }

  const pendingOrders = orders.filter((o) => o.status === "confirmed" || o.status === "pending_payment");
  const lowStockBalances = inventory.balances?.filter((b: any) => b.available <= 5) || [];
  const isHubConfigured = deliverySettings?.dispatchLocation?.isConfigured;
  const activeZonesCount = deliverySettings?.zones?.filter((z) => z.isActive).length || 0;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* ======================================================== */}
      {/* STORE OWNER COMMAND HEADER & NEEDS ATTENTION TRIAGE */}
      {/* ======================================================== */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs p-5 sm:p-7 relative overflow-hidden">
        {/* Subtle decorative sky backdrop element */}
        <div className="absolute top-0 right-0 w-80 h-40 bg-gradient-to-bl from-[#EAF5FF] via-sky-50/50 to-transparent pointer-events-none rounded-bl-full" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 relative z-10">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-black uppercase tracking-wider text-[#0284c7] bg-[#EAF5FF] px-2.5 py-0.5 rounded-full border border-[#D6EBFF]">
                Store Operations Command
              </span>
              <span className="text-xs font-semibold text-slate-400">
                • Synced {lastRefreshed.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-[#263746] tracking-tight mt-1.5">
              Namaste, Store Owner 🇳🇵
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl mt-1">
              Real-time multi-province order fulfilment, statutory Nepal VAT compliance, delivery zones &amp; rates, and immutable stock ledger management.
            </p>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={fetchData}
              disabled={loading}
              className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 transition-all text-xs font-bold flex items-center gap-2 shadow-2xs min-h-[44px] focus:outline-none focus:ring-2 focus:ring-[#0284c7]"
              title="Refresh operational data"
            >
              <RefreshCw size={15} className={`text-[#0284c7] ${loading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>

            <Link
              href="/admin/products"
              className="px-4 py-2.5 rounded-xl bg-[#F85606] hover:bg-[#e04e05] text-white transition-all text-xs font-bold flex items-center gap-2 shadow-xs min-h-[44px] focus:outline-none focus:ring-2 focus:ring-[#F85606]"
            >
              <Plus size={16} />
              <span>Add Product</span>
            </Link>

            <Link
              href="/admin/delivery-partners"
              className="px-4 py-2.5 rounded-xl bg-[#125B96] hover:bg-[#0e4875] text-white transition-all text-xs font-bold flex items-center gap-2 shadow-xs min-h-[44px] focus:outline-none focus:ring-2 focus:ring-[#125B96]"
            >
              <Truck size={16} />
              <span>Couriers</span>
            </Link>

            {/* Direct CSV Export Relocated From Removed Database Tab */}
            <div className="flex items-center gap-1 bg-[#EAF5FF]/80 p-1 rounded-xl border border-[#D6EBFF]">
              <span className="text-[10px] font-extrabold text-[#125B96] px-2 flex items-center gap-1">
                <FileSpreadsheet size={13} /> Export:
              </span>
              <a
                href="/api/admin/database?action=export&type=orders"
                download
                className="text-[11px] font-bold bg-white hover:bg-sky-50 text-[#0284c7] px-2.5 py-1.5 rounded-lg border border-[#D6EBFF] transition-colors"
                title="Download Orders CSV"
              >
                Orders
              </a>
              <a
                href="/api/admin/database?action=export&type=tax"
                download
                className="text-[11px] font-bold bg-white hover:bg-purple-50 text-purple-700 px-2.5 py-1.5 rounded-lg border border-purple-200 transition-colors"
                title="Download Nepal Tax CSV"
              >
                Tax
              </a>
              <a
                href="/api/admin/database?action=export&type=inventory"
                download
                className="text-[11px] font-bold bg-white hover:bg-emerald-50 text-emerald-700 px-2.5 py-1.5 rounded-lg border border-emerald-200 transition-colors"
                title="Download Inventory CSV"
              >
                Stock
              </a>
            </div>
          </div>
        </div>

        {/* Store Owner "Needs Attention" Triage Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-5 mt-5 border-t border-slate-100">
          <button
            type="button"
            onClick={() => {
              setActiveTab("orders");
              setOrderStatusFilter("confirmed");
            }}
            className={`p-3.5 rounded-2xl border transition-all cursor-pointer text-left flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-[#0284c7] ${
              pendingOrders.length > 0
                ? "bg-amber-50/70 border-amber-200 hover:border-amber-300"
                : "bg-slate-50/70 border-slate-200 hover:border-slate-300"
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm ${
                  pendingOrders.length > 0 ? "bg-amber-100 text-amber-800" : "bg-slate-200 text-slate-700"
                }`}
              >
                <Clock size={18} />
              </div>
              <div>
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                  Pending Orders
                </span>
                <span className="text-base font-black text-slate-900">
                  {pendingOrders.length} {pendingOrders.length === 1 ? "order" : "orders"} awaiting action
                </span>
              </div>
            </div>
            <ArrowUpRight size={16} className="text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("inventory")}
            className={`p-3.5 rounded-2xl border transition-all cursor-pointer text-left flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-[#0284c7] ${
              lowStockBalances.length > 0
                ? "bg-rose-50/70 border-rose-200 hover:border-rose-300"
                : "bg-slate-50/70 border-slate-200 hover:border-slate-300"
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm ${
                  lowStockBalances.length > 0 ? "bg-rose-100 text-rose-800" : "bg-emerald-100 text-emerald-800"
                }`}
              >
                <AlertCircle size={18} />
              </div>
              <div>
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                  Stock Alerts
                </span>
                <span className="text-base font-black text-slate-900">
                  {lowStockBalances.length > 0 ? `${lowStockBalances.length} low stock SKUs` : "All SKUs well stocked"}
                </span>
              </div>
            </div>
            <ArrowUpRight size={16} className="text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("delivery-rates")}
            className={`p-3.5 rounded-2xl border transition-all cursor-pointer text-left flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-[#0284c7] ${
              !isHubConfigured || activeZonesCount === 0
                ? "bg-amber-50/70 border-amber-200 hover:border-amber-300"
                : "bg-slate-50/70 border-slate-200 hover:border-sky-300"
            }`}
          >
            <div className="flex items-center gap-3">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm ${
                isHubConfigured && activeZonesCount > 0 ? "bg-sky-100 text-sky-800" : "bg-amber-100 text-amber-800"
              }`}>
                <Navigation size={18} />
              </div>
              <div>
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                  Delivery Rates &amp; Hub
                </span>
                <span className="text-base font-black text-slate-900">
                  {isHubConfigured ? `${activeZonesCount} Active Delivery Zones` : "Hub Setup Required"}
                </span>
              </div>
            </div>
            <ArrowUpRight size={16} className="text-slate-400" />
          </button>
        </div>
      </div>

      {/* ======================================================== */}
      {/* OPERATIONS TAB NAVIGATION STRIP (SIMPLIFIED) */}
      {/* ======================================================== */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-2">
        <div className="flex items-center justify-between gap-3 overflow-x-auto scrollbar-none">
          <div className="flex items-center gap-1.5">
            {[
              { id: "orders", label: `Orders (${orders.length})`, icon: Truck },
              { id: "inventory", label: `Inventory Ledger (${inventory.movements?.length || 0})`, icon: Package },
              { id: "delivery-rates", label: `Delivery Rates & Hub (${deliverySettings?.zones?.length || 0})`, icon: Navigation },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap min-h-[40px] focus:outline-none focus:ring-2 focus:ring-[#0284c7] ${
                    isActive
                      ? "bg-[#0284c7] text-white shadow-xs font-extrabold"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Icon size={16} className={isActive ? "text-white" : "text-slate-400"} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 pr-2 shrink-0">
            <Link
              href="/admin/products"
              className="text-xs font-bold text-slate-600 hover:text-[#0284c7] px-3 py-1.5 rounded-lg hover:bg-slate-100 transition-colors"
            >
              Catalog →
            </Link>
            <Link
              href="/admin/delivery-partners"
              className="text-xs font-bold text-slate-600 hover:text-[#0284c7] px-3 py-1.5 rounded-lg hover:bg-slate-100 transition-colors"
            >
              Couriers →
            </Link>
          </div>
        </div>
      </div>

      {/* Alerts & Action Feedback */}
      {actionSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2.5 shadow-2xs animate-in fade-in duration-200">
          <CheckCircle2 size={17} className="text-emerald-600 shrink-0" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2.5 shadow-2xs">
          <AlertTriangle size={17} className="text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 1: ORDERS MANAGEMENT */}
      {/* ======================================================== */}
      {activeTab === "orders" && (
        <div className="space-y-4 bg-white p-5 sm:p-7 rounded-3xl border border-slate-200/90 shadow-2xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-xl font-black text-[#263746]">Orders &amp; Fulfilment Hub</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Manage orders, inspect authoritative delivery quotes, update courier tracking numbers, and audit Nepal VAT invoices.
              </p>
            </div>

            {/* Search & Filter Controls */}
            <div className="flex flex-wrap items-center gap-3">
              <form onSubmit={handleOrderSearchSubmit} className="relative min-w-[220px]">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search order #, customer..."
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#0284c7] min-h-[40px]"
                />
              </form>

              <div className="flex items-center gap-2">
                <Filter size={14} className="text-slate-400" />
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0284c7] min-h-[40px]"
                >
                  <option value="all">All Statuses ({orders.length})</option>
                  <option value="pending_payment">Pending Payment</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="shipped">Shipped / In Transit</option>
                  <option value="delivered">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="refunded">Refunded</option>
                </select>
              </div>
            </div>
          </div>

          {/* Orders Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 font-extrabold uppercase text-[10px] tracking-wider bg-slate-50/50">
                  <th className="py-3 px-3">Order Number</th>
                  <th className="py-3 px-3">Customer &amp; Location</th>
                  <th className="py-3 px-3">Delivery Zone Quote</th>
                  <th className="py-3 px-3">Payment</th>
                  <th className="py-3 px-3">Nepal Tax (VAT)</th>
                  <th className="py-3 px-3">Total Payable</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400 space-y-2">
                      <Truck size={32} className="mx-auto text-slate-300 stroke-1" />
                      <p className="font-semibold text-slate-600">No orders found matching the filter criteria.</p>
                      <button
                        type="button"
                        onClick={() => {
                          setOrderStatusFilter("all");
                          setOrderSearch("");
                          fetchData();
                        }}
                        className="text-xs font-bold text-[#0284c7] hover:underline"
                      >
                        Reset filters
                      </button>
                    </td>
                  </tr>
                ) : (
                  orders.map((o) => (
                    <tr key={o.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-3 font-mono font-bold text-[#263746]">
                        {o.orderNumber}
                        <span className="block text-[10px] text-slate-400 font-normal">
                          {new Date(o.createdAt).toLocaleDateString()}
                        </span>
                      </td>
                      <td className="py-3.5 px-3">
                        <p className="font-bold text-slate-800">{o.customerName || (o.shippingAddress as any)?.fullName}</p>
                        <p className="text-[11px] text-slate-500">{o.city}, {o.province}</p>
                      </td>
                      <td className="py-3.5 px-3">
                        {o.deliveryQuoteSnapshot ? (
                          <div className="space-y-0.5">
                            <span className="text-[11px] font-bold text-slate-800 block">
                              {o.deliveryQuoteSnapshot.zoneName || "Zone Quotation"}
                            </span>
                            <span className="text-[10px] font-mono text-[#0284c7] font-semibold block">
                              {o.deliveryQuoteSnapshot.isFreeDelivery ? "FREE (Threshold met)" : `Rs. ${o.deliveryQuoteSnapshot.feeNpr}`}
                            </span>
                            <span className="text-[10px] text-slate-400 block">
                              Est: {o.deliveryQuoteSnapshot.estimatedDays || "Standard"}
                            </span>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">
                            Standard
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-3">
                        <span className="font-bold uppercase text-[11px] text-slate-700">
                          {o.paymentMethod}
                        </span>
                        <span className="block text-[10px] text-emerald-600 font-bold">
                          {o.paymentStatus}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 font-mono font-semibold text-purple-700">
                        Rs. {((Number(o.taxCents) / 100) || 0).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-3 font-mono font-bold text-[#0284c7]">
                        Rs. {((Number(o.totalCents) / 100) || 0).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-3">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                          o.status === "delivered" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" :
                          o.status === "shipped" ? "bg-sky-50 text-sky-700 border border-sky-200" :
                          o.status === "cancelled" ? "bg-rose-50 text-rose-700 border border-rose-200" :
                          o.status === "refunded" ? "bg-purple-50 text-purple-700 border border-purple-200" :
                          "bg-amber-50 text-amber-700 border border-amber-200"
                        }`}>
                          {o.status}
                        </span>
                        {o.trackingNumber && (
                          <span className="block text-[10px] text-slate-400 font-mono mt-0.5">
                            {o.trackingNumber}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {o.status === "confirmed" && (
                            <button
                              type="button"
                              onClick={() => handleUpdateOrderStatus(o.id, "shipped", `GK-EXP-${Date.now().toString().slice(-4)}`)}
                              className="px-3 py-1.5 bg-[#0284c7] hover:bg-sky-700 text-white rounded-xl text-xs font-bold min-h-[36px] inline-flex items-center justify-center transition-colors shadow-2xs focus:outline-none focus:ring-2 focus:ring-[#0284c7]"
                            >
                              Dispatch
                            </button>
                          )}
                          {o.status === "shipped" && (
                            <button
                              type="button"
                              onClick={() => handleUpdateOrderStatus(o.id, "delivered")}
                              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold min-h-[36px] inline-flex items-center justify-center transition-colors shadow-2xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            >
                              Delivered
                            </button>
                          )}
                          {o.status !== "cancelled" && o.status !== "delivered" && (
                            <button
                              type="button"
                              onClick={() => handleUpdateOrderStatus(o.id, "cancelled")}
                              className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold min-h-[36px] inline-flex items-center justify-center transition-colors shadow-2xs focus:outline-none focus:ring-2 focus:ring-rose-500"
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 2: INVENTORY MOVEMENTS LEDGER */}
      {/* ======================================================== */}
      {activeTab === "inventory" && (
        <div className="space-y-6">
          {/* Manual Inventory Adjustment Card */}
          <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200/90 shadow-2xs space-y-4">
            <h3 className="font-black text-base text-[#263746] flex items-center gap-2">
              <Sliders size={18} className="text-[#0284c7]" />
              <span>Perform Audited Stock Adjustment</span>
            </h3>
            <p className="text-xs text-slate-500">
              Every stock delta is audited and recorded permanently into the immutable movement ledger.
            </p>

            <form onSubmit={handleAdjustInventory} className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-1">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Product SKU *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. GK-TEA-HIM001"
                  value={adjSku}
                  onChange={(e) => setAdjSku(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#0284c7]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Adjustment Delta (+ / -) *</label>
                <input
                  type="number"
                  required
                  value={adjDelta}
                  onChange={(e) => setAdjDelta(parseInt(e.target.value, 10) || 0)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#0284c7]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Audit Reason *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Warehouse restock shipment #402"
                  value={adjReason}
                  onChange={(e) => setAdjReason(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#0284c7]"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={isAdjusting}
                  className="w-full py-2.5 bg-[#0284c7] hover:bg-sky-700 text-white rounded-xl font-bold text-xs shadow-xs transition-colors min-h-[42px] focus:outline-none focus:ring-2 focus:ring-[#0284c7]"
                >
                  {isAdjusting ? "Recording..." : "Commit Adjustment"}
                </button>
              </div>
            </form>
          </div>

          {/* Movement Audit Table */}
          <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200/90 shadow-2xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-black text-base text-[#263746]">Immutable Stock Movement Ledger</h3>
                <p className="text-xs text-slate-500">Every receipt, reservation, sale, and return is permanently recorded.</p>
              </div>
              <span className="text-xs font-mono font-bold text-slate-400">
                {inventory.movements?.length || 0} Movements Logged
              </span>
            </div>

            <div className="overflow-x-auto max-h-96">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-white">
                  <tr className="border-b border-slate-200 text-slate-400 font-extrabold uppercase text-[10px] tracking-wider bg-slate-50/50">
                    <th className="py-2.5 px-3">Movement ID</th>
                    <th className="py-2.5 px-3">SKU</th>
                    <th className="py-2.5 px-3">Action Type</th>
                    <th className="py-2.5 px-3">Prev Qty</th>
                    <th className="py-2.5 px-3">Delta</th>
                    <th className="py-2.5 px-3">Resulting Qty</th>
                    <th className="py-2.5 px-3">Reason</th>
                    <th className="py-2.5 px-3">Actor</th>
                    <th className="py-2.5 px-3">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono">
                  {inventory.movements?.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-slate-400 font-sans">
                        No inventory movements recorded yet.
                      </td>
                    </tr>
                  ) : (
                    inventory.movements?.map((m: any) => (
                      <tr key={m.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-2.5 px-3 text-slate-400 text-[10px]">{m.id}</td>
                        <td className="py-2.5 px-3 font-bold text-slate-900">{m.sku}</td>
                        <td className="py-2.5 px-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            m.changeType === "SALE_FULFILLED" ? "bg-sky-50 text-sky-800 border border-sky-200" :
                            m.changeType === "STOCK_RESERVATION" ? "bg-amber-50 text-amber-800 border border-amber-200" :
                            m.changeType === "ORDER_CANCELLED" ? "bg-emerald-50 text-emerald-800 border border-emerald-200" :
                            "bg-slate-100 text-slate-700"
                          }`}>
                            {m.changeType}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-500">{m.previousQuantity}</td>
                        <td className={`py-2.5 px-3 font-bold ${m.quantityChanged > 0 ? "text-emerald-600" : "text-rose-600"}`}>
                          {m.quantityChanged > 0 ? `+${m.quantityChanged}` : m.quantityChanged}
                        </td>
                        <td className="py-2.5 px-3 font-bold text-slate-900">{m.resultingQuantity}</td>
                        <td className="py-2.5 px-3 font-sans text-slate-700 max-w-[200px] truncate" title={m.reason}>
                          {m.reason}
                        </td>
                        <td className="py-2.5 px-3 text-[10px] text-slate-500">{m.actorId}</td>
                        <td className="py-2.5 px-3 text-[10px] text-slate-400">
                          {new Date(m.timestamp).toLocaleTimeString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 3: DELIVERY RATES & DISPATCH HUB */}
      {/* ======================================================== */}
      {activeTab === "delivery-rates" && (
        <div className="space-y-6">
          {/* Dispatch Warehouse Hub Configuration */}
          <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200/90 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <h3 className="font-black text-base text-[#263746] flex items-center gap-2">
                  <Building2 size={18} className="text-[#0284c7]" />
                  <span>Store Dispatch Warehouse Hub</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  The primary physical fulfillment center where customer orders are packaged and handed over to courier partners.
                </p>
              </div>
              <div>
                {isHubConfigured ? (
                  <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 inline-flex items-center gap-1.5">
                    <CheckCircle2 size={13} className="text-emerald-600" />
                    Hub Active
                  </span>
                ) : (
                  <span className="text-xs font-bold text-amber-800 bg-amber-50 px-3 py-1 rounded-full border border-amber-200 inline-flex items-center gap-1.5">
                    <AlertTriangle size={13} className="text-amber-600" />
                    Not Configured Yet
                  </span>
                )}
              </div>
            </div>

            {!isHubConfigured && (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-900 space-y-1">
                <p className="font-bold">⚠️ Dispatch Hub Required for Accurate Order Quotations</p>
                <p className="text-amber-800">
                  Please configure your storefront warehouse location below. Customer checkout will accurately calculate delivery charges based on this origin.
                </p>
              </div>
            )}

            <form onSubmit={handleSaveDispatchHub} className="space-y-4 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Warehouse / Storefront Label *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Gorkhacart Central Warehouse Kathmandu"
                    value={hubLabel}
                    onChange={(e) => setHubLabel(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#0284c7]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Contact Phone Number
                  </label>
                  <input
                    type="tel"
                    placeholder="98XXXXXXXX"
                    value={hubPhone}
                    onChange={(e) => setHubPhone(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#0284c7]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Province *
                  </label>
                  <select
                    value={hubProvince}
                    onChange={(e) => setHubProvince(e.target.value as NepalProvince)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0284c7]"
                  >
                    {NEPAL_PROVINCES.map((p) => (
                      <option key={p} value={p}>{p} Province</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    District *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Kathmandu"
                    value={hubDistrict}
                    onChange={(e) => setHubDistrict(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#0284c7]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Municipality / City *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Kathmandu Metro"
                    value={hubMunicipality}
                    onChange={(e) => setHubMunicipality(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#0284c7]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Ward No. *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="1"
                    value={hubWard}
                    onChange={(e) => setHubWard(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#0284c7]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Street / Tole *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. New Baneshwor, Shankhamul Road"
                  value={hubTole}
                  onChange={(e) => setHubTole(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#0284c7]"
                />
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={isSavingDispatch}
                  className="px-5 py-2.5 bg-[#0284c7] hover:bg-sky-700 text-white rounded-xl font-bold text-xs shadow-xs transition-colors min-h-[42px] focus:outline-none focus:ring-2 focus:ring-[#0284c7]"
                >
                  {isSavingDispatch ? "Saving..." : "Save Dispatch Hub Location"}
                </button>
              </div>
            </form>
          </div>

          {/* Delivery Zones & Rates Manager */}
          <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200/90 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <h3 className="font-black text-base text-[#263746] flex items-center gap-2">
                  <Navigation size={18} className="text-[#0284c7]" />
                  <span>Authoritative Delivery Zones &amp; Rates</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Configure delivery pricing and free delivery thresholds by Nepal Province and District.
                </p>
              </div>

              <button
                type="button"
                onClick={handleOpenAddZone}
                className="px-4 py-2.5 rounded-xl bg-[#F85606] hover:bg-[#e04e05] text-white transition-all text-xs font-bold flex items-center gap-2 shadow-xs min-h-[42px] focus:outline-none focus:ring-2 focus:ring-[#F85606]"
              >
                <Plus size={16} />
                <span>Add Delivery Zone</span>
              </button>
            </div>

            {/* Note on Distance vs Zones */}
            <div className="p-3.5 bg-[#EAF5FF] rounded-2xl border border-[#D6EBFF] text-xs text-[#125B96] flex items-start gap-2.5">
              <Info size={16} className="text-[#0284c7] shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Third-Party Map &amp; Routing Service Notice:</p>
                <p className="text-slate-600 mt-0.5">
                  No third-party map matrix API (e.g. Google Maps or Mapbox) is configured. All delivery quotes are authoritatively calculated based on customer-selected administrative divisions (Province and District) and the rates configured below.
                </p>
              </div>
            </div>

            {/* Zone List */}
            {(!deliverySettings?.zones || deliverySettings.zones.length === 0) ? (
              <div className="py-12 text-center text-slate-400 space-y-2">
                <Navigation size={32} className="mx-auto text-slate-300 stroke-1" />
                <p className="font-bold text-slate-600">No delivery zones configured yet.</p>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  Click &ldquo;Add Delivery Zone&rdquo; above to set your delivery fee and estimated delivery time for Kathmandu Valley and other Nepal provinces.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-400 font-extrabold uppercase text-[10px] tracking-wider bg-slate-50/50">
                      <th className="py-3 px-3">Zone Name</th>
                      <th className="py-3 px-3">Province</th>
                      <th className="py-3 px-3">Covered Districts</th>
                      <th className="py-3 px-3">Delivery Fee</th>
                      <th className="py-3 px-3">Free Delivery Minimum</th>
                      <th className="py-3 px-3">Est. Days</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {deliverySettings.zones.map((zone) => (
                      <tr key={zone.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-3 font-bold text-slate-800">
                          {zone.name}
                        </td>
                        <td className="py-3.5 px-3">
                          <span className="text-[10px] font-bold text-[#0284c7] bg-[#EAF5FF] px-2 py-0.5 rounded border border-[#D6EBFF]">
                            {zone.province}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 text-slate-600 max-w-xs truncate" title={zone.districts.join(", ")}>
                          {zone.districts.join(", ")}
                        </td>
                        <td className="py-3.5 px-3 font-mono font-bold text-slate-900">
                          Rs. {zone.deliveryFeeNpr.toLocaleString()}
                        </td>
                        <td className="py-3.5 px-3 text-slate-600">
                          {zone.minOrderForFreeDelivery ? (
                            <span className="text-emerald-700 font-semibold font-mono">
                              Orders Rs. {zone.minOrderForFreeDelivery.toLocaleString()}+
                            </span>
                          ) : (
                            <span className="text-slate-400 italic">No free threshold</span>
                          )}
                        </td>
                        <td className="py-3.5 px-3 text-slate-600 font-medium">
                          {zone.estimatedDeliveryDays}
                        </td>
                        <td className="py-3.5 px-3">
                          <button
                            type="button"
                            onClick={() => handleToggleZone(zone.id, zone.isActive)}
                            className="inline-flex items-center gap-1 text-xs font-bold focus:outline-none"
                            title="Toggle active status"
                          >
                            {zone.isActive ? (
                              <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                                <ToggleRight size={16} className="text-emerald-600" /> Active
                              </span>
                            ) : (
                              <span className="text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200 flex items-center gap-1">
                                <ToggleLeft size={16} className="text-slate-400" /> Disabled
                              </span>
                            )}
                          </button>
                        </td>
                        <td className="py-3.5 px-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenEditZone(zone)}
                              className="p-1.5 text-slate-600 hover:text-[#0284c7] rounded-lg hover:bg-slate-100 transition-colors"
                              title="Edit Zone"
                            >
                              <Edit2 size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteZone(zone.id, zone.name)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                              title="Delete Zone"
                            >
                              <Trash2 size={15} />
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

          {/* Audit History Log */}
          {deliverySettings?.auditLog && deliverySettings.auditLog.length > 0 && (
            <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200/90 shadow-2xs space-y-3">
              <h3 className="font-black text-sm text-[#263746] flex items-center gap-2">
                <History size={16} className="text-[#0284c7]" />
                <span>Delivery Settings Audit Log</span>
              </h3>
              <div className="overflow-x-auto max-h-56">
                <table className="w-full text-left text-xs font-mono">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-400 font-extrabold uppercase text-[10px] tracking-wider bg-slate-50/50">
                      <th className="py-2 px-3">Timestamp</th>
                      <th className="py-2 px-3">Action</th>
                      <th className="py-2 px-3">Actor</th>
                      <th className="py-2 px-3">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {deliverySettings.auditLog.slice().reverse().map((log, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-2 px-3 text-slate-500 text-[11px]">{new Date(log.timestamp).toLocaleString()}</td>
                        <td className="py-2 px-3 font-bold text-slate-800">{log.action}</td>
                        <td className="py-2 px-3 text-slate-600">{log.actorId}</td>
                        <td className="py-2 px-3 text-slate-700 font-sans max-w-sm truncate" title={log.details}>
                          {log.details}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* ZONE MODAL (ADD / EDIT) */}
      {/* ======================================================== */}
      {zoneModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-lg p-6 sm:p-7 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-black text-lg text-[#263746]">
                {editingZoneId ? "Edit Delivery Zone" : "Add Delivery Zone"}
              </h3>
              <button
                type="button"
                onClick={() => setZoneModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveZone} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Zone Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kathmandu Valley Express"
                  value={zoneName}
                  onChange={(e) => setZoneName(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#0284c7]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Province *
                </label>
                <select
                  value={zoneProvince}
                  onChange={(e) => setZoneProvince(e.target.value as NepalProvince)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0284c7]"
                >
                  {NEPAL_PROVINCES.map((p) => (
                    <option key={p} value={p}>{p} Province</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Covered Districts (Comma Separated) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kathmandu, Lalitpur, Bhaktapur"
                  value={zoneDistricts}
                  onChange={(e) => setZoneDistricts(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#0284c7]"
                />
                <span className="text-[10px] text-slate-400 mt-0.5 block">
                  Enter one or more districts covered by this rate.
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Delivery Fee (NPR) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    placeholder="50"
                    value={zoneFee}
                    onChange={(e) => setZoneFee(Number(e.target.value))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#0284c7]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Free Delivery Threshold (NPR)
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="Optional (e.g. 500)"
                    value={zoneMinOrder}
                    onChange={(e) => setZoneMinOrder(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#0284c7]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Estimated Delivery Time *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 1-2 business days"
                  value={zoneDays}
                  onChange={(e) => setZoneDays(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#0284c7]"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setZoneModalOpen(false)}
                  className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingZone}
                  className="px-5 py-2.5 bg-[#0284c7] hover:bg-sky-700 text-white rounded-xl font-bold text-xs shadow-xs transition-colors min-h-[42px] focus:outline-none focus:ring-2 focus:ring-[#0284c7]"
                >
                  {isSavingZone ? "Saving..." : "Save Zone Rate"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
