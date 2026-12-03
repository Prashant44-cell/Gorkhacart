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
  MessageCircle,
  Copy,
  Send,
} from "lucide-react";
import { useAdminAuthStore } from "../../store/adminAuthStore";
import { NepalProvince } from "@/lib/customer-store";
import type { DeliverySettings, DeliveryZoneRate } from "@/lib/delivery-rates";
import { AdminDeliveryRatesPanel } from "@/components/admin/AdminDeliveryRatesPanel";
import { AdminWhatsAppPanel } from "@/components/admin/AdminWhatsAppPanel";
import { TextScramble } from "@/components/ui/TextScramble";
import {
  buildWhatsAppWebUrl,
  extractOrderSummaryForWhatsApp,
  formatOrderWhatsAppMessage,
} from "@/lib/whatsapp-message";
import type {
  PublicAdminWhatsAppSettings,
  WhatsAppDispatchResult,
} from "@/lib/admin-whatsapp-server";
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
  const [activeTab, setActiveTab] = useState<
    "overview" | "orders" | "inventory" | "delivery-rates" | "whatsapp-alerts"
  >("overview");

  useEffect(() => {
    const tab = searchParams.get("tab");
    if (
      tab &&
      ["overview", "orders", "inventory", "delivery-rates", "whatsapp-alerts"].includes(tab)
    ) {
      setActiveTab(tab as any);
    }
  }, [searchParams]);

  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState<any[]>([]);
  const [inventory, setInventory] = useState<any>({ movements: [], balances: [] });
  const [deliverySettings, setDeliverySettings] = useState<DeliverySettings | null>(null);
  const [deliveryAnalytics, setDeliveryAnalytics] = useState<any>(null);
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

  // Admin WhatsApp alert state
  const [whatsappSettings, setWhatsappSettings] = useState<PublicAdminWhatsAppSettings | null>(null);
  const [sendingWhatsAppOrderId, setSendingWhatsAppOrderId] = useState<string | null>(null);
  const [whatsappBanner, setWhatsappBanner] = useState<{
    orderNumber: string;
    messageText: string;
    waMeUrl: string;
    dispatched: boolean;
    mode?: string;
    formattedNumber?: string;
    error?: string;
  } | null>(null);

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
        if (dData.analytics) setDeliveryAnalytics(dData.analytics);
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

  // Auto-refresh Admin Dashboard when a live order alert arrives
  useEffect(() => {
    if (!user || user.role !== "admin") return;
    const handleLiveNewOrders = () => {
      void fetchData();
    };
    window.addEventListener("gk:admin-new-orders", handleLiveNewOrders);
    return () => window.removeEventListener("gk:admin-new-orders", handleLiveNewOrders);
  }, [user, orderStatusFilter, orderSearch]);

  // Keep WhatsApp notification settings synced cleanly
  useEffect(() => {
    if (!user || user.role !== "admin") return;
    let active = true;

    const loadWhatsAppSettings = async () => {
      try {
        const res = await fetch("/api/admin/whatsapp/settings", { cache: "no-store" });
        if (!res.ok) return;
        const json = await res.json();
        if (active && json?.success && json.data) {
          setWhatsappSettings(json.data);
        }
      } catch {
        // Ignore transient network errors
      }
    };

    void loadWhatsAppSettings();
    window.addEventListener("gk:admin-whatsapp-updated", loadWhatsAppSettings);
    return () => {
      active = false;
      window.removeEventListener("gk:admin-whatsapp-updated", loadWhatsAppSettings);
    };
  }, [user]);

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

  // Fast send order details to configured Admin WhatsApp number
  const handleFastSendWhatsApp = async (order: any, eventLabel?: string) => {
    if (!whatsappSettings?.whatsappNumber) {
      setActiveTab("whatsapp-alerts");
      setError("Please save your WhatsApp number in WhatsApp Alerts first.");
      return;
    }

    const orderKey = order.id || order.orderNumber;
    const label = eventLabel || `Order Dispatch (#${order.orderNumber})`;
    setSendingWhatsAppOrderId(orderKey);
    setError("");

    try {
      const localMsg = formatOrderWhatsAppMessage(order, {
        eventLabel: label,
        includeBreakdown: whatsappSettings.includeBreakdown,
      });
      const localWaUrl = buildWhatsAppWebUrl(whatsappSettings.whatsappNumber, localMsg);

      if (whatsappSettings.provider === "manual_wa_me" || !whatsappSettings.enabled) {
        if (localWaUrl && typeof window !== "undefined") {
          window.open(localWaUrl, "_blank", "noopener,noreferrer");
        }
        setWhatsappBanner({
          orderNumber: order.orderNumber,
          messageText: localMsg,
          waMeUrl: localWaUrl,
          dispatched: false,
          mode: "manual_wa_me",
          formattedNumber: whatsappSettings.formattedNumber,
        });
        void fetch("/api/admin/whatsapp/notify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId: orderKey,
            eventType: "manual_fast_send",
            eventLabel: label,
            recordManualLog: true,
          }),
        }).catch(() => {});
        return;
      }

      const res = await fetch("/api/admin/whatsapp/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: orderKey,
          eventType: "manual_fast_send",
          eventLabel: label,
        }),
      });
      const json = (await res.json()) as {
        success?: boolean;
        result?: WhatsAppDispatchResult;
        error?: string;
      };
      if (!res.ok || !json.success || !json.result) {
        throw new Error(json.error || "Failed to send WhatsApp notification.");
      }

      setWhatsappBanner({
        orderNumber: order.orderNumber,
        messageText: json.result.messageText || localMsg,
        waMeUrl: json.result.waMeUrl || localWaUrl,
        dispatched: Boolean(json.result.dispatched),
        mode: json.result.mode,
        formattedNumber: json.result.formattedNumber,
        error: json.result.error,
      });

      if (json.result.dispatched) {
        setActionSuccess(
          `Order #${order.orderNumber} sent to WhatsApp (${json.result.formattedNumber}).`
        );
        setTimeout(() => setActionSuccess(""), 4000);
      } else if (json.result.error) {
        setError(`WhatsApp API fallback ready: ${json.result.error}`);
      }
    } catch (err: any) {
      setError(err.message || "Failed to send WhatsApp message");
    } finally {
      setSendingWhatsAppOrderId(null);
    }
  };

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

      const wa = data.whatsapp as WhatsAppDispatchResult | null | undefined;
      if (wa?.waMeUrl || wa?.messageText) {
        setWhatsappBanner({
          orderNumber: data.data?.orderNumber || orderId,
          messageText: wa.messageText,
          waMeUrl: wa.waMeUrl,
          dispatched: Boolean(wa.dispatched),
          mode: wa.mode,
          formattedNumber: wa.formattedNumber,
          error: wa.error,
        });

        if (
          whatsappSettings?.autoOpenWaMeOnTransition &&
          whatsappSettings.provider === "manual_wa_me" &&
          wa.waMeUrl &&
          typeof window !== "undefined"
        ) {
          window.open(wa.waMeUrl, "_blank", "noopener,noreferrer");
        }
      }

      const waSuffix = wa?.dispatched
        ? ` & pushed to WhatsApp (${wa.formattedNumber})`
        : "";
      setActionSuccess(
        (data.message || `Order status updated to ${status}`) + waSuffix
      );
      setTimeout(() => setActionSuccess(""), 5000);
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

  return (
    <div className="min-h-screen bg-transparent pb-16">
      {/* Top Header */}
      <header className="bg-surface-primary border-b border-border-default sticky top-0 z-20 shadow-2xs transition-colors">
        <div className="container mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-accent-info text-text-inverse flex items-center justify-center font-black text-xl shadow-xs">
              G
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-black text-text-primary tracking-tight flex items-center gap-2">
                <span>GorkhaKart Admin</span>
                <span className="text-[10px] uppercase font-extrabold px-2 py-0.5 rounded-full bg-surface-success-soft border border-border-default text-text-success">
                  Live Hub
                </span>
              </h1>
              <p className="text-[11px] text-text-secondary">
                Single-Owner Nepali E-Commerce Management Platform
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="text-text-muted hidden sm:inline">
              Refreshed {lastRefreshed.toLocaleTimeString()}
            </span>
            <button
              onClick={fetchData}
              disabled={loading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border-default hover:border-accent-info bg-surface-primary font-semibold text-text-primary transition-all shadow-2xs"
            >
              <RefreshCw size={14} className={clsx(loading && "animate-spin text-text-info")} />
              <span>Refresh</span>
            </button>
            <Link
              href="/admin/products"
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-accent-info hover:opacity-90 text-text-inverse font-bold transition-all shadow-xs"
            >
              <ShoppingBag size={14} />
              <span>Catalog Manager</span>
            </Link>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="container mx-auto px-4 sm:px-6 flex items-center gap-2 overflow-x-auto pt-2 border-t border-border-subtle">
          <button
            onClick={() => setActiveTab("overview")}
            className={clsx(
              "px-4 py-2.5 text-xs font-bold border-b-2 transition-all flex items-center gap-2",
              activeTab === "overview"
                ? "border-accent-info text-text-info"
                : "border-transparent text-text-secondary hover:text-text-primary"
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
                ? "border-accent-info text-text-info"
                : "border-transparent text-text-secondary hover:text-text-primary"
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
                ? "border-accent-info text-text-info"
                : "border-transparent text-text-secondary hover:text-text-primary"
            )}
          >
            <Boxes size={15} />
            <span>Inventory & Ledger</span>
          </button>

          <button
            onClick={() => setActiveTab("delivery-rates")}
            className={clsx(
              "px-4 py-2.5 text-xs font-bold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap",
              activeTab === "delivery-rates"
                ? "border-accent-info text-text-info"
                : "border-transparent text-text-secondary hover:text-text-primary"
            )}
          >
            <Truck size={15} />
            <span>Delivery Zones & Dispatch Hub</span>
          </button>

          <button
            onClick={() => setActiveTab("whatsapp-alerts")}
            className={clsx(
              "px-4 py-2.5 text-xs font-bold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap",
              activeTab === "whatsapp-alerts"
                ? "border-accent-info text-text-info"
                : "border-transparent text-text-secondary hover:text-text-primary"
            )}
          >
            <MessageCircle size={15} />
            <span>WhatsApp Alerts</span>
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="container mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Alerts / Success Notifications */}
        {error && (
          <div className="p-4 bg-surface-danger-soft border border-border-default text-text-danger rounded-2xl flex items-center justify-between text-xs font-semibold">
            <div className="flex items-center gap-2">
              <AlertCircle size={16} className="text-text-danger shrink-0" />
              <span>{error}</span>
            </div>
            <button onClick={() => setError("")} className="text-text-danger hover:underline">
              <X size={16} />
            </button>
          </div>
        )}

        {actionSuccess && (
          <div className="p-4 bg-surface-success-soft border border-border-default text-text-success rounded-2xl flex items-center justify-between text-xs font-semibold">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-text-success shrink-0" />
              <span>{actionSuccess}</span>
            </div>
            <button onClick={() => setActionSuccess("")} className="text-text-success hover:underline">
              <X size={16} />
            </button>
          </div>
        )}

        {whatsappBanner && (
          <div className="p-4 bg-surface-primary border border-border-default rounded-2xl shadow-2xs flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-surface-success-soft text-text-success border border-border-default flex items-center justify-center shrink-0">
                <MessageCircle size={16} />
              </div>
              <div className="min-w-0">
                <p className="font-bold text-text-primary">
                  {whatsappBanner.dispatched ? (
                    <>
                      Order <TextScramble prefix="#" text={whatsappBanner.orderNumber} className="font-mono" />{" "}
                      pushed automatically to {whatsappBanner.formattedNumber}
                    </>
                  ) : (
                    <>
                      Fast WhatsApp Ready for{" "}
                      <TextScramble prefix="#" text={whatsappBanner.orderNumber} className="font-mono" />{" "}
                      ({whatsappBanner.formattedNumber || "WhatsApp"})
                    </>
                  )}
                </p>
                {whatsappBanner.error && (
                  <p className="text-[11px] text-text-danger truncate">{whatsappBanner.error}</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {whatsappBanner.waMeUrl && (
                <a
                  href={whatsappBanner.waMeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-xl bg-accent-success-solid text-white font-bold inline-flex items-center gap-1.5 hover:opacity-90"
                >
                  <Send size={13} />
                  <span>Send on WhatsApp</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(whatsappBanner.messageText);
                }}
                className="px-3 py-1.5 rounded-xl bg-surface-secondary border border-border-default text-text-primary font-semibold inline-flex items-center gap-1 hover:bg-surface-elevated"
              >
                <Copy size={13} />
                <span>Copy Text</span>
              </button>
              <button
                type="button"
                onClick={() => setWhatsappBanner(null)}
                aria-label="Dismiss WhatsApp banner"
                className="p-1.5 text-text-muted hover:text-text-primary"
              >
                <X size={15} />
              </button>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* TAB 1: OVERVIEW & ANALYTICS                                   */}
        {/* ------------------------------------------------------------- */}
        {activeTab === "overview" && (
          <div className="space-y-8">
            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-5 bg-surface-primary rounded-3xl border border-border-default shadow-2xs space-y-2 transition-colors">
                <div className="flex items-center justify-between text-text-secondary text-xs font-bold">
                  <span>Gross Sales (Delivered)</span>
                  <div className="w-8 h-8 rounded-xl bg-surface-success-soft text-text-success border border-border-subtle flex items-center justify-center">
                    <DollarSign size={16} />
                  </div>
                </div>
                <div className="text-2xl font-black text-text-primary">
                  Rs. {stats.totalRevenueNpr.toLocaleString()}
                </div>
                <div className="text-[11px] text-text-secondary">
                  {stats.deliveredOrdersCount} orders successfully delivered
                </div>
              </div>

              <div className="p-5 bg-surface-primary rounded-3xl border border-border-default shadow-2xs space-y-2 transition-colors">
                <div className="flex items-center justify-between text-text-secondary text-xs font-bold">
                  <span>Total Orders Received</span>
                  <div className="w-8 h-8 rounded-xl bg-surface-info-soft text-text-info border border-border-subtle flex items-center justify-center">
                    <ShoppingBag size={16} />
                  </div>
                </div>
                <div className="text-2xl font-black text-text-primary">{stats.totalOrders}</div>
                <div className="text-[11px] text-text-warning font-semibold">
                  {stats.pendingOrdersCount} pending fulfillment
                </div>
              </div>

              <div className="p-5 bg-surface-primary rounded-3xl border border-border-default shadow-2xs space-y-2 transition-colors">
                <div className="flex items-center justify-between text-text-secondary text-xs font-bold">
                  <span>VAT Collected (13%)</span>
                  <div className="w-8 h-8 rounded-xl bg-surface-accent-soft text-text-accent border border-border-subtle flex items-center justify-center">
                    <FileText size={16} />
                  </div>
                </div>
                <div className="text-2xl font-black text-text-primary">
                  Rs. {stats.totalVatNpr.toLocaleString()}
                </div>
                <div className="text-[11px] text-text-accent">Nepal IRD Compliant Tax Ledger</div>
              </div>

              <div className="p-5 bg-surface-primary rounded-3xl border border-border-default shadow-2xs space-y-2 transition-colors">
                <div className="flex items-center justify-between text-text-secondary text-xs font-bold">
                  <span>Active Stock Items</span>
                  <div className="w-8 h-8 rounded-xl bg-surface-warning-soft text-text-warning border border-border-subtle flex items-center justify-center">
                    <Boxes size={16} />
                  </div>
                </div>
                <div className="text-2xl font-black text-text-primary">{stats.activeSkus}</div>
                <div className="text-[11px] text-text-danger font-semibold">
                  {stats.lowStockCount} items low on stock
                </div>
              </div>
            </div>

            {/* Quick Actions & Recent Orders Preview */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Recent Orders Overview */}
              <div className="lg:col-span-2 bg-surface-primary p-6 rounded-3xl border border-border-default shadow-2xs space-y-4 transition-colors">
                <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
                  <div>
                    <h2 className="text-base font-extrabold text-text-primary">Recent Customer Orders</h2>
                    <p className="text-xs text-text-secondary">Live order queue and payment verification</p>
                  </div>
                  <button
                    onClick={() => setActiveTab("orders")}
                    className="text-xs font-bold text-text-info hover:underline"
                  >
                    View All Orders →
                  </button>
                </div>

                {orders.length === 0 ? (
                  <div className="py-12 text-center text-text-muted space-y-2">
                    <ShoppingBag size={32} className="mx-auto text-text-muted opacity-70" aria-hidden="true" />
                    <p className="text-xs text-text-secondary">No customer orders recorded yet.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-border-subtle">
                    {orders.slice(0, 5).map((order) => {
                      const summary = extractOrderSummaryForWhatsApp(order);
                      return (
                        <div key={order.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                          <div className="min-w-0">
                            <div className="font-bold text-text-primary flex items-center gap-2">
                              <TextScramble prefix="#" text={order.orderNumber} className="font-mono" />
                              <span
                                className={clsx(
                                  "px-2 py-0.5 rounded border border-border-default text-[11px] font-bold uppercase",
                                  order.status === "delivered" && "bg-surface-success-soft text-text-success",
                                  order.status === "confirmed" && "bg-surface-info-soft text-text-info",
                                  order.status === "shipped" && "bg-surface-elevated text-text-primary",
                                  order.status === "cancelled" && "bg-surface-danger-soft text-text-danger",
                                  order.status === "pending_payment" && "bg-surface-warning-soft text-text-warning"
                                )}
                              >
                                {order.status}
                              </span>
                            </div>
                            <p className="text-[11px] text-text-secondary mt-0.5 truncate">
                              {summary.customerName} • {summary.address} • Qty: {summary.totalQuantity || 1}
                            </p>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <div className="text-right">
                              <div className="font-extrabold text-text-primary">
                                Rs. {(order.totalNpr || order.totalAmount || 0).toLocaleString()}
                              </div>
                              <p className="text-[11px] text-text-muted uppercase">{order.paymentMethod || "COD"}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleFastSendWhatsApp(order)}
                              disabled={sendingWhatsAppOrderId === (order.id || order.orderNumber)}
                              title="Fast Send to WhatsApp"
                              className="p-2 rounded-xl bg-surface-success-soft text-text-success border border-border-default hover:opacity-90 disabled:opacity-50"
                            >
                              <MessageCircle size={14} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Hub & System Status */}
              <div className="bg-surface-primary p-6 rounded-3xl border border-border-default shadow-2xs space-y-4 transition-colors">
                <h2 className="text-base font-extrabold text-text-primary flex items-center gap-2">
                  <Building2 size={18} className="text-text-info" aria-hidden="true" />
                  Dispatch Hub & Setup
                </h2>
                <div className="p-4 bg-surface-secondary rounded-2xl border border-border-default text-xs space-y-2">
                  <div className="flex justify-between">
                    <span className="text-text-secondary">Warehouse Hub:</span>
                    <strong className="text-text-primary">
                      {deliverySettings?.dispatchLocation?.label || "Kathmandu Central"}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-secondary">Hub District:</span>
                    <span className="font-semibold text-text-primary">
                      {deliverySettings?.dispatchLocation?.district || "Kathmandu"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-secondary">Active Delivery Zones:</span>
                    <span className="font-bold text-text-success">
                      {deliverySettings?.zones?.filter((z) => z.isActive).length || 0} Zones
                    </span>
                  </div>
                </div>

                <div className="space-y-2 pt-2">
                  <button
                    onClick={() => setActiveTab("delivery-rates")}
                    className="w-full py-2.5 px-4 bg-surface-secondary hover:bg-surface-elevated border border-border-default text-text-primary rounded-xl font-bold text-xs transition-colors text-center"
                  >
                    Configure Zones & Rates
                  </button>
                  <Link
                    href="/admin/products"
                    className="w-full inline-block py-2.5 px-4 bg-accent-info text-text-inverse hover:opacity-90 rounded-xl font-bold text-xs transition-opacity text-center"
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
            <div className="bg-surface-primary p-4 sm:p-6 rounded-3xl border border-border-default shadow-2xs flex flex-wrap items-center justify-between gap-4 transition-colors">
              <div className="flex flex-wrap items-center gap-3 flex-1">
                <div className="relative min-w-[240px] flex-1 max-w-md">
                  <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" aria-hidden="true" />
                  <input
                    type="text"
                    placeholder="Search by Order #, Customer Name, or Phone..."
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && fetchData()}
                    className="w-full pl-9 pr-4 py-2 text-xs bg-input-background border border-input-border rounded-xl focus:ring-2 focus:ring-focus-ring text-text-primary placeholder:text-placeholder-text"
                  />
                </div>

                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="text-xs bg-input-background border border-input-border rounded-xl px-3 py-2 font-medium focus:ring-2 focus:ring-focus-ring text-text-primary"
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
                className="px-4 py-2 bg-accent-info text-text-inverse text-xs font-bold rounded-xl hover:opacity-90 transition-opacity"
              >
                Apply Filters
              </button>
            </div>

            {/* Orders List Table */}
            <div className="bg-surface-primary rounded-3xl border border-border-default shadow-2xs overflow-hidden transition-colors">
              {orders.length === 0 ? (
                <div className="py-16 text-center text-text-muted space-y-2">
                  <ShoppingBag size={36} className="mx-auto text-text-muted opacity-70" aria-hidden="true" />
                  <p className="text-sm font-semibold text-text-primary">No orders match your filter criteria.</p>
                  <p className="text-xs text-text-secondary">All customer purchases will appear here in real time.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs divide-y divide-border-subtle">
                    <thead className="bg-surface-secondary text-text-secondary uppercase font-bold text-[11px]">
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
                    <tbody className="divide-y divide-border-subtle text-text-primary">
                      {orders.map((order) => {
                        const summary = extractOrderSummaryForWhatsApp(order);
                        return (
                        <tr key={order.id} className="hover:bg-surface-secondary transition-colors">
                          <td className="py-4 px-4 font-mono font-bold text-text-primary">
                            <TextScramble prefix="#" text={order.orderNumber} />
                            <div className="text-[11px] text-text-muted font-sans mt-0.5">
                              {new Date(order.createdAt).toLocaleDateString()}
                            </div>
                          </td>

                          <td className="py-4 px-4">
                            <div className="font-semibold text-text-primary">{summary.customerName}</div>
                            <div className="text-[11px] text-text-secondary">
                              {summary.phone} • {summary.address}
                            </div>
                          </td>

                          <td className="py-4 px-4">
                            <div className="font-medium text-text-primary">
                              {order.items?.length || 0} item(s) • Qty: {summary.totalQuantity || 0}
                            </div>
                            <div className="text-[11px] text-text-secondary truncate max-w-[200px]">
                              {order.items?.map((i: any) => `${i.name} (x${i.quantity || 1})`).join(", ")}
                            </div>
                          </td>

                          <td className="py-4 px-4">
                            <div className="font-bold text-text-primary">
                              Rs. {(order.totalNpr || order.totalAmount || 0).toLocaleString()}
                            </div>
                            <div className="text-[11px] text-text-success">
                              VAT: Rs. {(order.vatNpr || order.taxNpr || 0).toLocaleString()}
                            </div>
                          </td>

                          <td className="py-4 px-4">
                            <span className="px-2 py-0.5 rounded font-extrabold uppercase text-[11px] bg-surface-secondary border border-border-default text-text-primary">
                              {order.paymentMethod || "COD"}
                            </span>
                            <div className="text-[11px] text-text-secondary mt-0.5">{order.paymentStatus}</div>
                          </td>

                          <td className="py-4 px-4">
                            <span
                              className={clsx(
                                "px-2.5 py-1 rounded-full font-bold text-[11px] uppercase border border-border-default",
                                order.status === "delivered" && "bg-surface-success-soft text-text-success",
                                order.status === "confirmed" && "bg-surface-info-soft text-text-info",
                                order.status === "shipped" && "bg-surface-elevated text-text-primary",
                                order.status === "cancelled" && "bg-surface-danger-soft text-text-danger",
                                order.status === "pending_payment" && "bg-surface-warning-soft text-text-warning"
                              )}
                            >
                              {order.status}
                            </span>
                          </td>

                          <td className="py-4 px-4 text-right space-x-1 whitespace-nowrap">
                            {order.status === "pending_payment" && (
                              <button
                                onClick={() => handleUpdateOrderStatus(order.id, "confirmed")}
                                className="px-2.5 py-1 bg-accent-info hover:opacity-90 text-text-inverse rounded-lg text-[11px] font-bold"
                              >
                                Confirm
                              </button>
                            )}

                            {order.status === "confirmed" && (
                              <button
                                onClick={() => handleUpdateOrderStatus(order.id, "shipped")}
                                className="px-2.5 py-1 bg-accent-info hover:opacity-90 text-text-inverse rounded-lg text-[11px] font-bold"
                              >
                                Mark Shipped
                              </button>
                            )}

                            {order.status === "shipped" && (
                              <button
                                onClick={() => handleUpdateOrderStatus(order.id, "delivered")}
                                className="px-2.5 py-1 bg-accent-success-solid hover:opacity-90 text-white rounded-lg text-[11px] font-bold"
                              >
                                Mark Delivered
                              </button>
                            )}

                            {order.status !== "cancelled" &&
                              order.status !== "delivered" &&
                              order.status !== "refunded" && (
                              <button
                                onClick={() => handleUpdateOrderStatus(order.id, "cancelled")}
                                className="px-2.5 py-1 bg-accent-primary hover:bg-accent-hover text-white rounded-lg text-[11px] font-bold"
                              >
                                Cancel
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => handleFastSendWhatsApp(order)}
                              disabled={sendingWhatsAppOrderId === (order.id || order.orderNumber)}
                              title="Send Order Summary to WhatsApp"
                              className="px-2.5 py-1 bg-surface-success-soft hover:opacity-90 text-text-success rounded-lg text-[11px] font-bold border border-border-default inline-flex items-center gap-1 disabled:opacity-50"
                            >
                              <MessageCircle size={12} aria-hidden="true" />
                              <span>WhatsApp</span>
                            </button>

                            {/* Delete Order Action */}
                            <button
                              onClick={() => handleDeleteOrder(order.orderNumber)}
                              disabled={deletingOrderId === order.orderNumber}
                              title="Delete Order"
                              className="px-2.5 py-1 bg-surface-danger-soft hover:opacity-90 text-text-danger rounded-lg text-[11px] font-bold border border-border-default"
                            >
                              <Trash2 size={13} className="inline mr-1" aria-hidden="true" />
                              Delete
                            </button>
                          </td>
                        </tr>
                        );
                      })}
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
              <div className="bg-surface-primary p-6 rounded-3xl border border-border-default shadow-2xs space-y-4 transition-colors">
                <h2 className="text-base font-extrabold text-text-primary flex items-center gap-2">
                  <SlidersHorizontal size={18} className="text-text-info" aria-hidden="true" />
                  Manual Inventory Adjustment
                </h2>
                <form onSubmit={handleAdjustInventory} className="space-y-3 text-xs">
                  <div>
                    <label className="block text-[11px] font-bold text-text-secondary uppercase mb-1">
                      Product SKU
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. GK-HAN-195012"
                      value={adjSku}
                      onChange={(e) => setAdjSku(e.target.value)}
                      className="w-full p-2 bg-input-background border border-input-border rounded-xl text-text-primary placeholder:text-placeholder-text"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-text-secondary uppercase mb-1">
                      Stock Delta (+ or -)
                    </label>
                    <input
                      type="number"
                      required
                      value={adjDelta}
                      onChange={(e) => setAdjDelta(Number(e.target.value))}
                      className="w-full p-2 bg-input-background border border-input-border rounded-xl font-mono text-text-primary"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-text-secondary uppercase mb-1">
                      Reason for Adjustment
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Supplier delivery received"
                      value={adjReason}
                      onChange={(e) => setAdjReason(e.target.value)}
                      className="w-full p-2 bg-input-background border border-input-border rounded-xl text-text-primary placeholder:text-placeholder-text"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isAdjusting}
                    className="w-full py-2.5 bg-accent-info text-text-inverse hover:opacity-90 font-bold rounded-xl shadow-xs disabled:opacity-50"
                  >
                    {isAdjusting ? "Recording..." : "Record Adjustment"}
                  </button>
                </form>
              </div>

              {/* Balances List */}
              <div className="lg:col-span-2 bg-surface-primary p-6 rounded-3xl border border-border-default shadow-2xs space-y-4 transition-colors">
                <div className="flex items-center justify-between pb-2 border-b border-border-subtle">
                  <h2 className="text-base font-extrabold text-text-primary">Current SKU Inventory Balances</h2>
                  <span className="text-xs font-bold text-text-secondary">
                    {inventory.balances?.length || 0} Products Managed
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs divide-y divide-border-subtle">
                    <thead className="bg-surface-secondary text-text-secondary uppercase font-bold text-[11px]">
                      <tr>
                        <th className="py-2.5 px-3">SKU</th>
                        <th className="py-2.5 px-3">Available</th>
                        <th className="py-2.5 px-3">Reserved</th>
                        <th className="py-2.5 px-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle">
                      {inventory.balances?.map((b: any) => (
                        <tr key={b.sku}>
                          <td className="py-3 px-3 font-mono font-bold text-text-primary">{b.sku}</td>
                          <td className="py-3 px-3 font-extrabold text-text-primary">
                            {b.availableQuantity ?? b.quantity ?? 0}
                          </td>
                          <td className="py-3 px-3 text-text-warning font-semibold">{b.reservedQuantity ?? 0}</td>
                          <td className="py-3 px-3">
                            {(b.availableQuantity ?? b.quantity ?? 0) <= 0 ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-text-danger bg-surface-danger-soft border border-border-default px-2 py-0.5 rounded">
                                ● Out of Stock
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-text-success bg-surface-success-soft border border-border-default px-2 py-0.5 rounded">
                                ✓ In Stock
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
        {/* TAB 4: DELIVERY ZONES & DISPATCH HUB (KATHMANDU-CENTRIC)      */}
        {/* ------------------------------------------------------------- */}
        {activeTab === "delivery-rates" && (
          <AdminDeliveryRatesPanel
            deliverySettings={deliverySettings}
            deliveryAnalytics={deliveryAnalytics}
            onRefresh={fetchData}
            onSuccess={(msg) => {
              setActionSuccess(msg);
              setTimeout(() => setActionSuccess(""), 4000);
            }}
            onError={(msg) => setError(msg)}
          />
        )}

        {/* ------------------------------------------------------------- */}
        {/* TAB 5: WHATSAPP ORDER & TRANSITION ALERTS                     */}
        {/* ------------------------------------------------------------- */}
        {activeTab === "whatsapp-alerts" && (
          <AdminWhatsAppPanel
            onSuccess={(msg) => {
              setActionSuccess(msg);
              setTimeout(() => setActionSuccess(""), 4000);
            }}
            onError={(msg) => setError(msg)}
          />
        )}
      </main>
    </div>
  );
}
