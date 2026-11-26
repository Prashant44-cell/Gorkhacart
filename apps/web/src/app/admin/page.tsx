"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Package,
  MapPin,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Truck,
  Search,
  Plus,
  AlertCircle,
  Clock,
  ArrowUpRight,
  Filter,
  Navigation,
  Edit2,
  Trash2,
  Info,
  Building2,
  History,
  TrendingUp,
  DollarSign,
  ShoppingBag,
  Users,
  CreditCard,
  ShieldCheck,
  ChevronRight,
  ExternalLink,
  SlidersHorizontal,
  X,
  FileText,
  Boxes,
} from "lucide-react";
import { useAdminAuthStore } from "../../store/adminAuthStore";
import { NepalProvince } from "@/lib/customer-store";
import { DeliverySettings, DeliveryZoneRate } from "@/lib/delivery-rates";
import clsx from "clsx";

const NEPAL_PROVINCES: NepalProvince[] = [
  "Koshi",
  "Madhesh",
  "Bagmati",
  "Gandaki",
  "Lumbini",
  "Karnali",
  "Sudurpashchim",
];

export default function AdminDashboardPage() {
  const { user, ready } = useAdminAuthStore();
  const router = useRouter();
  const searchParams = useSearchParams();

  // Navigation tabs
  const [activeTab, setActiveTab] = useState<"overview" | "orders" | "inventory" | "delivery-rates">("overview");

  useEffect(() => {
    const tab = searchParams.get("tab");
    if (tab && ["overview", "orders", "inventory", "delivery-rates"].includes(tab)) {
      setActiveTab(tab as any);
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

  // Delete order state
  const [deletingOrderId, setDeletingOrderId] = useState<string | null>(null);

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
      if (oData.success) setOrders(oData.data || []);

      // 2. Inventory & Ledger
      const iRes = await fetch("/api/admin/inventory/movements");
      const iData = await iRes.json();
      if (iData.success) setInventory(iData.data || { movements: [], balances: [] });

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

  // Analytics & KPI metrics
  const stats = useMemo(() => {
    const totalOrders = orders.length;
    const deliveredOrders = orders.filter((o) => o.status === "delivered");
    const pendingOrders = orders.filter((o) => o.status === "pending_payment" || o.status === "confirmed");
    const cancelledOrders = orders.filter((o) => o.status === "cancelled");

    const totalRevenueNpr = deliveredOrders.reduce((sum, o) => sum + (Number(o.totalNpr || o.totalAmount) || 0), 0);
    const totalVatNpr = deliveredOrders.reduce((sum, o) => sum + (Number(o.vatNpr || o.taxNpr) || 0), 0);

    const activeSkus = inventory.balances?.length || 0;
    const lowStockItems = inventory.balances?.filter((b: any) => (b.availableQuantity ?? b.quantity) <= 3) || [];

    return {
      totalOrders,
      deliveredOrdersCount: deliveredOrders.length,
      pendingOrdersCount: pendingOrders.length,
      cancelledOrdersCount: cancelledOrders.length,
      totalRevenueNpr,
      totalVatNpr,
      activeSkus,
      lowStockCount: lowStockItems.length,
    };
  }, [orders, inventory]);

  // Handle order status change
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

  // Delete Order
  const handleDeleteOrder = async (orderNumberOrId: string) => {
    if (!window.confirm(`Are you sure you want to permanently delete Order #${orderNumberOrId}?`)) {
      return;
    }
    setDeletingOrderId(orderNumberOrId);
    try {
      const res = await fetch(`/api/admin/orders?orderId=${encodeURIComponent(orderNumberOrId)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete order");

      setActionSuccess(data.message || `Order #${orderNumberOrId} deleted successfully.`);
      setTimeout(() => setActionSuccess(""), 4000);
      fetchData();
    } catch (err: any) {
      setError(err.message || "Failed to delete order");
    } finally {
      setDeletingOrderId(null);
    }
  };

  // Inventory adjustment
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

  // Save Dispatch Hub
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

  // Save Zone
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
        body: JSON.stringify({ action: "delete_zone", id: zoneId }),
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

  const handleToggleZone = async (zoneId: string, currentState: boolean) => {
    try {
      const res = await fetch("/api/admin/delivery-rates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggle_zone", id: zoneId, isActive: !currentState }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setDeliverySettings(json.data);
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50/50 pb-16">
      {/* Top Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30 shadow-2xs">
        <div className="container mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-sky-600 text-white flex items-center justify-center font-black text-xl shadow-xs">
              G
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-black text-gray-900 tracking-tight flex items-center gap-2">
                <span>GorkhaKart Admin</span>
                <span className="text-[10px] uppercase font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  Live Hub
                </span>
              </h1>
              <p className="text-[11px] text-gray-500">
                Single-Owner Nepali E-Commerce Management Platform
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="text-gray-400 hidden sm:inline">
              Refreshed {lastRefreshed.toLocaleTimeString()}
            </span>
            <button
              onClick={fetchData}
              disabled={loading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-gray-200 hover:border-gray-300 bg-white font-semibold text-gray-700 transition-all shadow-2xs"
            >
              <RefreshCw size={14} className={clsx(loading && "animate-spin text-sky-600")} />
              <span>Refresh</span>
            </button>
            <Link
              href="/admin/products"
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold transition-all shadow-xs"
            >
              <ShoppingBag size={14} />
              <span>Catalog Manager</span>
            </Link>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="container mx-auto px-4 sm:px-6 flex items-center gap-2 overflow-x-auto pt-2 border-t border-gray-100">
          <button
            onClick={() => setActiveTab("overview")}
            className={clsx(
              "px-4 py-2.5 text-xs font-bold border-b-2 transition-all flex items-center gap-2",
              activeTab === "overview"
                ? "border-sky-600 text-sky-700"
                : "border-transparent text-gray-500 hover:text-gray-800"
            )}
          >
            <TrendingUp size={15} />
            <span>Overview & Analytics</span>
          </button>

          <button
            onClick={() => setActiveTab("orders")}
            className={clsx(
              "px-4 py-2.5 text-xs font-bold border-b-2 transition-all flex items-center gap-2",
              activeTab === "orders"
                ? "border-sky-600 text-sky-700"
                : "border-transparent text-gray-500 hover:text-gray-800"
            )}
          >
            <ShoppingBag size={15} />
            <span>Orders & Delivery ({orders.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("inventory")}
            className={clsx(
              "px-4 py-2.5 text-xs font-bold border-b-2 transition-all flex items-center gap-2",
              activeTab === "inventory"
                ? "border-sky-600 text-sky-700"
                : "border-transparent text-gray-500 hover:text-gray-800"
            )}
          >
            <Boxes size={15} />
            <span>Inventory & Ledger</span>
          </button>

          <button
            onClick={() => setActiveTab("delivery-rates")}
            className={clsx(
              "px-4 py-2.5 text-xs font-bold border-b-2 transition-all flex items-center gap-2",
              activeTab === "delivery-rates"
                ? "border-sky-600 text-sky-700"
                : "border-transparent text-gray-500 hover:text-gray-800"
            )}
          >
            <Truck size={15} />
            <span>Delivery Zones & Dispatch Hub</span>
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="container mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Alerts / Success Notifications */}
        {error && (
          <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl flex items-center justify-between text-xs font-semibold">
            <div className="flex items-center gap-2">
              <AlertCircle size={16} className="text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
            <button onClick={() => setError("")} className="text-rose-500 hover:text-rose-800">
              <X size={16} />
            </button>
          </div>
        )}

        {actionSuccess && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl flex items-center justify-between text-xs font-semibold">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
              <span>{actionSuccess}</span>
            </div>
            <button onClick={() => setActionSuccess("")} className="text-emerald-500 hover:text-emerald-800">
              <X size={16} />
            </button>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* TAB 1: OVERVIEW & ANALYTICS                                   */}
        {/* ------------------------------------------------------------- */}
        {activeTab === "overview" && (
          <div className="space-y-8">
            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-5 bg-white rounded-3xl border border-gray-200 shadow-2xs space-y-2">
                <div className="flex items-center justify-between text-gray-500 text-xs font-bold">
                  <span>Gross Sales (Delivered)</span>
                  <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <DollarSign size={16} />
                  </div>
                </div>
                <div className="text-2xl font-black text-gray-900">
                  Rs. {stats.totalRevenueNpr.toLocaleString()}
                </div>
                <div className="text-[11px] text-gray-500">
                  {stats.deliveredOrdersCount} orders successfully delivered
                </div>
              </div>

              <div className="p-5 bg-white rounded-3xl border border-gray-200 shadow-2xs space-y-2">
                <div className="flex items-center justify-between text-gray-500 text-xs font-bold">
                  <span>Total Orders Received</span>
                  <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
                    <ShoppingBag size={16} />
                  </div>
                </div>
                <div className="text-2xl font-black text-gray-900">{stats.totalOrders}</div>
                <div className="text-[11px] text-amber-600 font-semibold">
                  {stats.pendingOrdersCount} pending fulfillment
                </div>
              </div>

              <div className="p-5 bg-white rounded-3xl border border-gray-200 shadow-2xs space-y-2">
                <div className="flex items-center justify-between text-gray-500 text-xs font-bold">
                  <span>VAT Collected (13%)</span>
                  <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                    <FileText size={16} />
                  </div>
                </div>
                <div className="text-2xl font-black text-gray-900">
                  Rs. {stats.totalVatNpr.toLocaleString()}
                </div>
                <div className="text-[11px] text-purple-700">Nepal IRD Compliant Tax Ledger</div>
              </div>

              <div className="p-5 bg-white rounded-3xl border border-gray-200 shadow-2xs space-y-2">
                <div className="flex items-center justify-between text-gray-500 text-xs font-bold">
                  <span>Active Stock Items</span>
                  <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                    <Boxes size={16} />
                  </div>
                </div>
                <div className="text-2xl font-black text-gray-900">{stats.activeSkus}</div>
                <div className="text-[11px] text-rose-600 font-semibold">
                  {stats.lowStockCount} items low on stock
                </div>
              </div>
            </div>

            {/* Quick Actions & Recent Orders Preview */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Recent Orders Overview */}
              <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-gray-200 shadow-2xs space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                  <div>
                    <h2 className="text-base font-extrabold text-gray-900">Recent Customer Orders</h2>
                    <p className="text-xs text-gray-500">Live order queue and payment verification</p>
                  </div>
                  <button
                    onClick={() => setActiveTab("orders")}
                    className="text-xs font-bold text-sky-700 hover:text-sky-900"
                  >
                    View All Orders →
                  </button>
                </div>

                {orders.length === 0 ? (
                  <div className="py-12 text-center text-gray-400 space-y-2">
                    <ShoppingBag size={32} className="mx-auto text-gray-300" />
                    <p className="text-xs">No customer orders recorded yet.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {orders.slice(0, 5).map((order) => (
                      <div key={order.id} className="py-3 flex items-center justify-between text-xs">
                        <div>
                          <div className="font-bold text-gray-900 flex items-center gap-2">
                            <span>#{order.orderNumber}</span>
                            <span
                              className={clsx(
                                "px-2 py-0.5 rounded text-[10px] font-bold uppercase",
                                order.status === "delivered" && "bg-emerald-100 text-emerald-800",
                                order.status === "confirmed" && "bg-sky-100 text-sky-800",
                                order.status === "cancelled" && "bg-rose-100 text-rose-800",
                                order.status === "pending_payment" && "bg-amber-100 text-amber-800"
                              )}
                            >
                              {order.status}
                            </span>
                          </div>
                          <p className="text-[11px] text-gray-500 mt-0.5">
                            {order.customerName || "Customer"} • {order.city || "Nepal"}
                          </p>
                        </div>
                        <div className="text-right">
                          <div className="font-extrabold text-gray-900">
                            Rs. {(order.totalNpr || order.totalAmount || 0).toLocaleString()}
                          </div>
                          <p className="text-[10px] text-gray-400 uppercase">{order.paymentMethod || "COD"}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Hub & System Status */}
              <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-2xs space-y-4">
                <h2 className="text-base font-extrabold text-gray-900 flex items-center gap-2">
                  <Building2 size={18} className="text-sky-600" />
                  Dispatch Hub & Setup
                </h2>
                <div className="p-4 bg-sky-50/60 rounded-2xl border border-sky-100 text-xs space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Warehouse Hub:</span>
                    <strong className="text-gray-900">
                      {deliverySettings?.dispatchLocation?.label || "Kathmandu Central"}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Hub District:</span>
                    <span className="font-semibold text-gray-800">
                      {deliverySettings?.dispatchLocation?.district || "Kathmandu"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Active Delivery Zones:</span>
                    <span className="font-bold text-emerald-700">
                      {deliverySettings?.zones?.filter((z) => z.isActive).length || 0} Zones
                    </span>
                  </div>
                </div>

                <div className="space-y-2 pt-2">
                  <button
                    onClick={() => setActiveTab("delivery-rates")}
                    className="w-full py-2.5 px-4 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl font-bold text-xs transition-colors text-center"
                  >
                    Configure Zones & Rates
                  </button>
                  <Link
                    href="/admin/products"
                    className="w-full inline-block py-2.5 px-4 bg-sky-600 hover:bg-sky-700 text-white rounded-xl font-bold text-xs transition-colors text-center"
                  >
                    Manage Products & Add Item
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* TAB 2: ORDERS MANAGEMENT                                      */}
        {/* ------------------------------------------------------------- */}
        {activeTab === "orders" && (
          <div className="space-y-6">
            {/* Search and Filter Bar */}
            <div className="bg-white p-4 sm:p-6 rounded-3xl border border-gray-200 shadow-2xs flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3 flex-1">
                <div className="relative min-w-[240px] flex-1 max-w-md">
                  <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search by Order #, Customer Name, or Phone..."
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && fetchData()}
                    className="w-full pl-9 pr-4 py-2 text-xs bg-gray-50 border border-gray-300 rounded-xl focus:ring-2 focus:ring-sky-500"
                  />
                </div>

                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="text-xs bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 font-medium focus:ring-2 focus:ring-sky-500"
                >
                  <option value="all">All Statuses ({orders.length})</option>
                  <option value="pending_payment">Pending Payment</option>
                  <option value="confirmed">Confirmed / Processing</option>
                  <option value="shipped">Shipped</option>
                  <option value="delivered">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              <button
                onClick={fetchData}
                className="px-4 py-2 bg-gray-900 text-white text-xs font-bold rounded-xl hover:bg-gray-800 transition-colors"
              >
                Apply Filters
              </button>
            </div>

            {/* Orders List Table */}
            <div className="bg-white rounded-3xl border border-gray-200 shadow-2xs overflow-hidden">
              {orders.length === 0 ? (
                <div className="py-16 text-center text-gray-400 space-y-2">
                  <ShoppingBag size={36} className="mx-auto text-gray-300" />
                  <p className="text-sm font-semibold">No orders match your filter criteria.</p>
                  <p className="text-xs text-gray-400">All customer purchases will appear here in real time.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs divide-y divide-gray-100">
                    <thead className="bg-gray-50 text-gray-500 uppercase font-bold text-[10px]">
                      <tr>
                        <th className="py-3.5 px-4">Order #</th>
                        <th className="py-3.5 px-4">Customer & Location</th>
                        <th className="py-3.5 px-4">Items</th>
                        <th className="py-3.5 px-4">Amount & Tax</th>
                        <th className="py-3.5 px-4">Payment</th>
                        <th className="py-3.5 px-4">Status</th>
                        <th className="py-3.5 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {orders.map((order) => (
                        <tr key={order.id} className="hover:bg-gray-50/50 transition-colors">
                          <td className="py-4 px-4 font-mono font-bold text-gray-900">
                            #{order.orderNumber}
                            <div className="text-[10px] text-gray-400 font-sans mt-0.5">
                              {new Date(order.createdAt).toLocaleDateString()}
                            </div>
                          </td>

                          <td className="py-4 px-4">
                            <div className="font-semibold text-gray-900">{order.customerName || "Customer"}</div>
                            <div className="text-[11px] text-gray-500">
                              {order.phone || "No phone"} • {order.city}, {order.province}
                            </div>
                          </td>

                          <td className="py-4 px-4">
                            <div className="font-medium text-gray-800">
                              {order.items?.length || 0} item(s)
                            </div>
                            <div className="text-[11px] text-gray-400 truncate max-w-[200px]">
                              {order.items?.map((i: any) => i.name).join(", ")}
                            </div>
                          </td>

                          <td className="py-4 px-4">
                            <div className="font-bold text-gray-900">
                              Rs. {(order.totalNpr || order.totalAmount || 0).toLocaleString()}
                            </div>
                            <div className="text-[10px] text-emerald-700">
                              VAT: Rs. {(order.vatNpr || order.taxNpr || 0).toLocaleString()}
                            </div>
                          </td>

                          <td className="py-4 px-4">
                            <span className="px-2 py-0.5 rounded font-extrabold uppercase text-[10px] bg-gray-100 text-gray-700">
                              {order.paymentMethod || "COD"}
                            </span>
                            <div className="text-[10px] text-gray-400 mt-0.5">{order.paymentStatus}</div>
                          </td>

                          <td className="py-4 px-4">
                            <span
                              className={clsx(
                                "px-2.5 py-1 rounded-full font-bold text-[10px] uppercase",
                                order.status === "delivered" && "bg-emerald-100 text-emerald-800",
                                order.status === "confirmed" && "bg-sky-100 text-sky-800",
                                order.status === "shipped" && "bg-purple-100 text-purple-800",
                                order.status === "cancelled" && "bg-rose-100 text-rose-800",
                                order.status === "pending_payment" && "bg-amber-100 text-amber-800"
                              )}
                            >
                              {order.status}
                            </span>
                          </td>

                          <td className="py-4 px-4 text-right space-x-1">
                            {order.status !== "delivered" && order.status !== "cancelled" && (
                              <button
                                onClick={() => handleUpdateOrderStatus(order.id, "delivered")}
                                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold"
                              >
                                Mark Delivered
                              </button>
                            )}

                            {order.status !== "cancelled" && (
                              <button
                                onClick={() => handleUpdateOrderStatus(order.id, "cancelled")}
                                className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-[11px] font-bold"
                              >
                                Cancel
                              </button>
                            )}

                            {/* Delete Order Action */}
                            <button
                              onClick={() => handleDeleteOrder(order.orderNumber)}
                              disabled={deletingOrderId === order.orderNumber}
                              title="Delete Order"
                              className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg text-[11px] font-bold border border-rose-200"
                            >
                              <Trash2 size={13} className="inline mr-1" />
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* TAB 3: INVENTORY & LEDGER                                     */}
        {/* ------------------------------------------------------------- */}
        {activeTab === "inventory" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Manual Adjustment Card */}
              <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-2xs space-y-4">
                <h2 className="text-base font-extrabold text-gray-900 flex items-center gap-2">
                  <SlidersHorizontal size={18} className="text-sky-600" />
                  Manual Inventory Adjustment
                </h2>
                <form onSubmit={handleAdjustInventory} className="space-y-3 text-xs">
                  <div>
                    <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                      Product SKU
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. GK-HAN-195012"
                      value={adjSku}
                      onChange={(e) => setAdjSku(e.target.value)}
                      className="w-full p-2 bg-gray-50 border border-gray-300 rounded-xl"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                      Stock Delta (+ or -)
                    </label>
                    <input
                      type="number"
                      required
                      value={adjDelta}
                      onChange={(e) => setAdjDelta(Number(e.target.value))}
                      className="w-full p-2 bg-gray-50 border border-gray-300 rounded-xl font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                      Reason for Adjustment
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Supplier delivery received"
                      value={adjReason}
                      onChange={(e) => setAdjReason(e.target.value)}
                      className="w-full p-2 bg-gray-50 border border-gray-300 rounded-xl"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isAdjusting}
                    className="w-full py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-bold rounded-xl shadow-xs"
                  >
                    {isAdjusting ? "Recording..." : "Record Adjustment"}
                  </button>
                </form>
              </div>

              {/* Balances List */}
              <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-gray-200 shadow-2xs space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-gray-100">
                  <h2 className="text-base font-extrabold text-gray-900">Current SKU Inventory Balances</h2>
                  <span className="text-xs font-bold text-gray-500">
                    {inventory.balances?.length || 0} Products Managed
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs divide-y divide-gray-100">
                    <thead className="bg-gray-50 text-gray-500 uppercase font-bold text-[10px]">
                      <tr>
                        <th className="py-2.5 px-3">SKU</th>
                        <th className="py-2.5 px-3">Available</th>
                        <th className="py-2.5 px-3">Reserved</th>
                        <th className="py-2.5 px-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {inventory.balances?.map((b: any) => (
                        <tr key={b.sku}>
                          <td className="py-3 px-3 font-mono font-bold text-gray-900">{b.sku}</td>
                          <td className="py-3 px-3 font-extrabold text-gray-800">
                            {b.availableQuantity ?? b.quantity ?? 0}
                          </td>
                          <td className="py-3 px-3 text-amber-600 font-semibold">{b.reservedQuantity ?? 0}</td>
                          <td className="py-3 px-3">
                            {(b.availableQuantity ?? b.quantity ?? 0) <= 0 ? (
                              <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded">
                                Out of Stock
                              </span>
                            ) : (
                              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                                In Stock
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* TAB 4: DELIVERY ZONES & DISPATCH HUB                          */}
        {/* ------------------------------------------------------------- */}
        {activeTab === "delivery-rates" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Dispatch Warehouse Location Form */}
              <div className="lg:col-span-5 bg-white p-6 rounded-3xl border border-gray-200 shadow-2xs space-y-4">
                <div className="flex items-center gap-2 text-sky-800 font-bold text-sm">
                  <Building2 size={18} />
                  <span>Central Dispatch Warehouse</span>
                </div>
                <p className="text-xs text-gray-500">
                  Origin facility for all doorstep deliveries across Nepal.
                </p>

                <form onSubmit={handleSaveDispatchHub} className="space-y-3 text-xs">
                  <div>
                    <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                      Warehouse / Hub Label
                    </label>
                    <input
                      type="text"
                      required
                      value={hubLabel}
                      onChange={(e) => setHubLabel(e.target.value)}
                      className="w-full p-2 bg-gray-50 border border-gray-300 rounded-xl"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                        Province
                      </label>
                      <select
                        value={hubProvince}
                        onChange={(e) => setHubProvince(e.target.value as NepalProvince)}
                        className="w-full p-2 bg-gray-50 border border-gray-300 rounded-xl"
                      >
                        {NEPAL_PROVINCES.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                        District
                      </label>
                      <input
                        type="text"
                        required
                        value={hubDistrict}
                        onChange={(e) => setHubDistrict(e.target.value)}
                        className="w-full p-2 bg-gray-50 border border-gray-300 rounded-xl"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                      Contact Phone
                    </label>
                    <input
                      type="text"
                      required
                      value={hubPhone}
                      onChange={(e) => setHubPhone(e.target.value)}
                      className="w-full p-2 bg-gray-50 border border-gray-300 rounded-xl"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSavingDispatch}
                    className="w-full py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-bold rounded-xl shadow-xs"
                  >
                    {isSavingDispatch ? "Saving..." : "Save Dispatch Hub"}
                  </button>
                </form>
              </div>

              {/* Delivery Zones Table */}
              <div className="lg:col-span-7 bg-white p-6 rounded-3xl border border-gray-200 shadow-2xs space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-gray-100">
                  <div>
                    <h2 className="text-base font-extrabold text-gray-900">Configured Delivery Zones</h2>
                    <p className="text-xs text-gray-500">Tiered courier rates across Nepal's 77 districts</p>
                  </div>
                  <button
                    onClick={() => {
                      setEditingZoneId(null);
                      setZoneName("");
                      setZoneProvince("Bagmati");
                      setZoneDistricts("Kathmandu, Lalitpur, Bhaktapur");
                      setZoneFee(50);
                      setZoneMinOrder("");
                      setZoneDays("1-2 business days");
                      setZoneModalOpen(true);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold"
                  >
                    <Plus size={14} />
                    <span>Add Zone</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {deliverySettings?.zones?.map((zone) => (
                    <div
                      key={zone.id}
                      className="p-4 bg-gray-50 rounded-2xl border border-gray-200 flex items-center justify-between gap-4 text-xs"
                    >
                      <div>
                        <div className="font-extrabold text-gray-900 flex items-center gap-2">
                          <span>{zone.name}</span>
                          <span
                            className={clsx(
                              "text-[10px] font-bold px-2 py-0.5 rounded",
                              zone.isActive ? "bg-emerald-100 text-emerald-800" : "bg-gray-200 text-gray-600"
                            )}
                          >
                            {zone.isActive ? "Active" : "Disabled"}
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-500 mt-1">
                          {zone.province} • Districts: {zone.districts.join(", ")}
                        </p>
                        <p className="text-[11px] text-gray-600 font-semibold mt-0.5">
                          Delivery Fee: Rs. {zone.deliveryFeeNpr} • {zone.estimatedDeliveryDays}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleToggleZone(zone.id, zone.isActive)}
                          className="px-2.5 py-1 rounded-lg border border-gray-300 bg-white font-bold text-[11px]"
                        >
                          {zone.isActive ? "Disable" : "Enable"}
                        </button>
                        <button
                          onClick={() => handleDeleteZone(zone.id, zone.name)}
                          className="px-2.5 py-1 rounded-lg border border-rose-200 bg-rose-50 text-rose-600 font-bold text-[11px]"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Zone Modal */}
      {zoneModalOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full space-y-4 shadow-xl">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h3 className="font-bold text-sm text-gray-900">
                {editingZoneId ? "Edit Delivery Zone" : "Add Delivery Zone"}
              </h3>
              <button onClick={() => setZoneModalOpen(false)} className="text-gray-400 hover:text-gray-700">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveZone} className="space-y-3 text-xs">
              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Zone Name</label>
                <input
                  type="text"
                  required
                  value={zoneName}
                  onChange={(e) => setZoneName(e.target.value)}
                  className="w-full p-2 bg-gray-50 border border-gray-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Province</label>
                <select
                  value={zoneProvince}
                  onChange={(e) => setZoneProvince(e.target.value as NepalProvince)}
                  className="w-full p-2 bg-gray-50 border border-gray-300 rounded-xl"
                >
                  {NEPAL_PROVINCES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                  Covered Districts (comma-separated)
                </label>
                <input
                  type="text"
                  required
                  value={zoneDistricts}
                  onChange={(e) => setZoneDistricts(e.target.value)}
                  className="w-full p-2 bg-gray-50 border border-gray-300 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Fee (NPR)</label>
                  <input
                    type="number"
                    required
                    value={zoneFee}
                    onChange={(e) => setZoneFee(Number(e.target.value))}
                    className="w-full p-2 bg-gray-50 border border-gray-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Transit Time</label>
                  <input
                    type="text"
                    value={zoneDays}
                    onChange={(e) => setZoneDays(e.target.value)}
                    className="w-full p-2 bg-gray-50 border border-gray-300 rounded-xl"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setZoneModalOpen(false)}
                  className="px-4 py-2 border border-gray-300 rounded-xl text-gray-700 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingZone}
                  className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl font-bold shadow-xs"
                >
                  {isSavingZone ? "Saving..." : "Save Zone"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
