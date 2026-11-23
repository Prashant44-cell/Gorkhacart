"use client";

import { useEffect, useState, useTransition } from "react";
import { useAuthStore } from "../../store/authStore";
import { useCartStore } from "../../store/cart-store";
import { useRouter } from "next/navigation";
import {
  Package,
  MapPin,
  CreditCard,
  ChevronRight,
  User,
  Phone,
  Mail,
  ShieldCheck,
  Trash2,
  AlertTriangle,
  Shield,
  Heart,
  RotateCcw,
  ArrowRight,
  Edit3,
  Plus,
  Check,
  Lock,
  Globe,
  Loader2,
  X,
  ExternalLink,
  ShoppingCart,
} from "lucide-react";
import Link from "next/link";
import { NepalProvince } from "@/lib/customer-store";

const NEPAL_PROVINCES: NepalProvince[] = [
  "Koshi",
  "Madhesh",
  "Bagmati",
  "Gandaki",
  "Lumbini",
  "Karnali",
  "Sudurpashchim",
];

interface OrderItem {
  id: string;
  sku: string;
  name: string;
  quantity: number;
  unitPriceCents: number;
  unitPriceNpr?: number;
  image?: string;
}

interface Order {
  id: string;
  orderNumber: string;
  customerName?: string;
  status: string;
  totalCents: string | number;
  totalNpr?: number;
  subtotalNpr?: number;
  shippingNpr?: number;
  taxNpr?: number;
  vatNpr?: number;
  paymentMethod: string;
  paymentStatus: string;
  trackingNumber?: string;
  createdAt: string;
  shippingAddress?: {
    fullName: string;
    phone: string;
    province: string;
    city: string;
    address: string;
  };
  items: OrderItem[];
}

interface CustomerAddress {
  id: string;
  label: "Home" | "Work" | "Other";
  recipientName: string;
  phone: string;
  province: NepalProvince;
  district: string;
  municipality: string;
  ward: number;
  street: string;
  landmark?: string;
  isDefault: boolean;
}

interface CustomerProfileData {
  customerId: string;
  email: string;
  fullName: string;
  phone: string;
  preferredLanguage: "ne" | "en";
  memberSince: string;
}

interface ReturnRequest {
  id: string;
  orderNumber: string;
  itemName: string;
  quantity: number;
  reason: string;
  status: string;
  refundAmountNpr: number;
  customerVisibleNotes?: string;
  createdAt: string;
}

interface WishlistItem {
  id: string;
  productId: string;
  productTitle: string;
  productPrice: number;
  productImage: string;
  productCategory: string;
  inStock: boolean;
}

type TabType = "overview" | "addresses" | "orders" | "wishlist" | "returns" | "security";

export default function ProfilePage() {
  const { user, ready, logout } = useAuthStore();
  const { addItem } = useCartStore();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<TabType>("overview");

  // Profile Form State
  const [profile, setProfile] = useState<CustomerProfileData | null>(null);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [language, setLanguage] = useState<"ne" | "en">("en");
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMessage, setProfileMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Address State
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [loadingAddresses, setLoadingAddresses] = useState(false);
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [addressForm, setAddressForm] = useState({
    label: "Home" as "Home" | "Work" | "Other",
    recipientName: "",
    phone: "",
    province: "Bagmati" as NepalProvince,
    district: "Kathmandu",
    municipality: "Kathmandu Metropolitan City",
    ward: 10,
    street: "",
    landmark: "",
    isDefault: false,
  });
  const [addressError, setAddressError] = useState("");
  const [addressSaving, setAddressSaving] = useState(false);

  // Orders State
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [ordersError, setOrdersError] = useState("");
  const [selectedOrderDetails, setSelectedOrderDetails] = useState<Order | null>(null);

  // Return Request Modal State
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [returnOrder, setReturnOrder] = useState<Order | null>(null);
  const [returnItemId, setReturnItemId] = useState("");
  const [returnReason, setReturnReason] = useState<string>("defective");
  const [returnNotes, setReturnNotes] = useState("");
  const [submittingReturn, setSubmittingReturn] = useState(false);
  const [returnMessage, setReturnMessage] = useState("");

  // Returns list
  const [returnsList, setReturnsList] = useState<ReturnRequest[]>([]);
  const [loadingReturns, setLoadingReturns] = useState(false);

  // Wishlist State
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [loadingWishlist, setLoadingWishlist] = useState(false);

  // Password Change State
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Account Deletion Modal State
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteReason, setDeleteReason] = useState("");
  const [deletePassword, setDeletePassword] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteSuccess, setDeleteSuccess] = useState(false);

  // Initial Auth Guard & Profile Fetch
  useEffect(() => {
    if (!ready) return;
    if (!user || user.role !== "customer") {
      router.replace("/login");
      return;
    }

    // Fetch Profile
    fetch("/api/user/profile", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.profile) {
          setProfile(data.profile);
          setFullName(data.profile.fullName || user.name || "");
          setPhone(data.profile.phone || "");
          setLanguage(data.profile.preferredLanguage || "en");
        } else {
          setFullName(user.name || "");
        }
      })
      .catch(() => {
        setFullName(user.name || "");
      });

    // Fetch Addresses
    setLoadingAddresses(true);
    fetch("/api/user/addresses", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.addresses) setAddresses(data.addresses);
      })
      .finally(() => setLoadingAddresses(false));

    // Fetch Orders
    const controller = new AbortController();
    setOrders([]);
    setLoadingOrders(true);
    setOrdersError("");
    fetch("/api/orders/my-orders", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to load orders. Please try again.");
        return response.json();
      })
      .then((result) => {
        if (!controller.signal.aborted) setOrders(result.data || []);
      })
      .catch((error) => {
        if (!controller.signal.aborted) setOrdersError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingOrders(false);
      });

    // Fetch Returns
    fetch("/api/orders/returns", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.returns) setReturnsList(data.returns);
      })
      .catch(() => {});

    // Fetch Wishlist
    fetch("/api/user/wishlist", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.items) setWishlist(data.items);
      })
      .catch(() => {});

    return () => controller.abort();
  }, [user, ready, router]);

  // Sync hash to active tab (e.g. #orders, #wishlist from navigation dropdown)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const updateTabFromHash = () => {
      const hash = window.location.hash.replace("#", "");
      if (["overview", "addresses", "orders", "wishlist", "returns", "security"].includes(hash)) {
        setActiveTab(hash as TabType);
      }
    };
    updateTabFromHash();
    window.addEventListener("hashchange", updateTabFromHash);
    return () => window.removeEventListener("hashchange", updateTabFromHash);
  }, []);

  // Profile Update Handler
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileMessage(null);

    try {
      const res = await fetch("/api/user/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          phone,
          preferredLanguage: language,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update profile.");
      setProfile(data.profile);
      setProfileMessage({ type: "success", text: "Profile details updated successfully." });
    } catch (err) {
      setProfileMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to save profile.",
      });
    } finally {
      setProfileSaving(false);
    }
  };

  // Address Handlers
  const handleOpenAddAddress = () => {
    setEditingAddressId(null);
    setAddressForm({
      label: "Home",
      recipientName: fullName || user?.name || "",
      phone: phone || "",
      province: "Bagmati",
      district: "Kathmandu",
      municipality: "Kathmandu Metropolitan City",
      ward: 10,
      street: "",
      landmark: "",
      isDefault: addresses.length === 0,
    });
    setAddressError("");
    setShowAddressModal(true);
  };

  const handleOpenEditAddress = (addr: CustomerAddress) => {
    setEditingAddressId(addr.id);
    setAddressForm({
      label: addr.label,
      recipientName: addr.recipientName,
      phone: addr.phone,
      province: addr.province,
      district: addr.district,
      municipality: addr.municipality,
      ward: addr.ward,
      street: addr.street,
      landmark: addr.landmark || "",
      isDefault: addr.isDefault,
    });
    setAddressError("");
    setShowAddressModal(true);
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddressSaving(true);
    setAddressError("");

    try {
      const url = "/api/user/addresses";
      const method = editingAddressId ? "PUT" : "POST";
      const payload = editingAddressId ? { id: editingAddressId, ...addressForm } : addressForm;

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save address.");

      // Refresh addresses
      const refetch = await fetch("/api/user/addresses", { cache: "no-store" });
      const refetchData = await refetch.json();
      if (refetchData.addresses) setAddresses(refetchData.addresses);
      setShowAddressModal(false);
    } catch (err) {
      setAddressError(err instanceof Error ? err.message : "Unable to save address.");
    } finally {
      setAddressSaving(false);
    }
  };

  const handleDeleteAddress = async (addressId: string) => {
    if (!confirm("Are you sure you want to remove this delivery address?")) return;
    try {
      const res = await fetch(`/api/user/addresses?id=${encodeURIComponent(addressId)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete address.");
      setAddresses((prev) => prev.filter((a) => a.id !== addressId));
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to delete address.");
    }
  };

  const handleSetDefaultAddress = async (addressId: string) => {
    try {
      const res = await fetch("/api/user/addresses", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: addressId, action: "set_default" }),
      });
      if (!res.ok) throw new Error("Failed to set default address.");
      setAddresses((prev) =>
        prev.map((a) => ({
          ...a,
          isDefault: a.id === addressId,
        }))
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to update default address.");
    }
  };

  // Password Change Handler
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordFeedback(null);

    if (newPassword.length < 8) {
      setPasswordFeedback({ type: "error", text: "New password must be at least 8 characters long." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordFeedback({ type: "error", text: "Passwords do not match." });
      return;
    }

    setPasswordSaving(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: newPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update password.");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordFeedback({ type: "success", text: "Password successfully updated." });
    } catch (err) {
      setPasswordFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to update password.",
      });
    } finally {
      setPasswordSaving(false);
    }
  };

  // Wishlist item removal & move to cart
  const handleRemoveWishlist = async (productId: string) => {
    try {
      await fetch(`/api/user/wishlist?productId=${encodeURIComponent(productId)}`, { method: "DELETE" });
      setWishlist((prev) => prev.filter((w) => w.productId !== productId));
    } catch {}
  };

  const handleMoveToCart = (item: WishlistItem) => {
    addItem(
      {
        id: item.productId,
        title: item.productTitle,
        basePrice: item.productPrice,
        slug: item.productId,
        category: item.productCategory,
        inStock: item.inStock,
        images: [item.productImage],
      } as any,
      1
    );
    handleRemoveWishlist(item.productId);
  };

  // Return Request Handlers
  const handleOpenReturnModal = (order: Order, item: OrderItem) => {
    setReturnOrder(order);
    setReturnItemId(item.id);
    setReturnReason("defective");
    setReturnNotes("");
    setReturnMessage("");
    setShowReturnModal(true);
  };

  const handleSubmitReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnOrder || !returnItemId) return;
    setSubmittingReturn(true);
    setReturnMessage("");

    try {
      const res = await fetch("/api/orders/returns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: returnOrder.id,
          itemId: returnItemId,
          quantity: 1,
          reason: returnReason,
          customerNotes: returnNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to submit return request.");
      setReturnMessage("Return request submitted! Our Kathmandu hub team will review your parcel.");
      // Refresh returns list
      const refetch = await fetch("/api/orders/returns", { cache: "no-store" });
      const refetchData = await refetch.json();
      if (refetchData.returns) setReturnsList(refetchData.returns);
      setTimeout(() => {
        setShowReturnModal(false);
        setActiveTab("returns");
      }, 1500);
    } catch (err) {
      setReturnMessage(err instanceof Error ? err.message : "Failed to submit return.");
    } finally {
      setSubmittingReturn(false);
    }
  };

  // Account Deletion Handler
  const handleAccountDeletion = async () => {
    if (!user) return;
    if (!deletePassword) {
      alert("Please enter your current password to confirm account deletion.");
      return;
    }
    setIsDeleting(true);
    try {
      const res = await fetch("/api/user/delete-account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.id,
          email: user.email,
          password: deletePassword,
          reason: deleteReason,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setDeleteSuccess(true);
        setTimeout(() => {
          logout();
          router.push("/");
        }, 2500);
      } else {
        setDeletePassword("");
        alert(data.error || "Failed to process deletion request");
      }
    } catch {
      setDeletePassword("");
      alert("Network error. Please try again or contact privacy@gorkhakart.com");
    } finally {
      setIsDeleting(false);
    }
  };

  if (!user) return null;

  return (
    <div className="max-w-6xl mx-auto py-8 px-4 sm:px-6">
      {ordersError && <p role="alert" className="p-3 mb-4 rounded-lg text-red-800 bg-red-50 border border-red-200">{ordersError}</p>}

      {/* Top Profile Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 pb-6 border-b border-gray-200">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-sky-500 rounded-full flex items-center justify-center text-white text-2xl font-bold shadow-md">
            {fullName ? fullName.charAt(0).toUpperCase() : user.name ? user.name.charAt(0).toUpperCase() : "U"}
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-bold uppercase tracking-wider bg-sky-100 text-sky-800 px-2.5 py-0.5 rounded-full border border-sky-200">
                Verified Customer 🇳🇵
              </span>
              <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                Gorkhacart Club
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900">{fullName || user.name || "Nepali Shopper"}</h1>
            <p className="text-xs text-gray-500 flex items-center gap-1.5 mt-0.5">
              <Mail size={13} className="text-gray-400" /> {user.email}
              {profile?.memberSince && (
                <>
                  <span className="text-gray-300">•</span>
                  <span>Member since {new Date(profile.memberSince).toLocaleDateString("en-US", { year: "numeric", month: "short" })}</span>
                </>
              )}
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            logout();
            router.push("/");
          }}
          className="text-xs font-semibold px-4 py-2 border border-gray-300 hover:border-red-500 hover:text-red-600 rounded-lg transition-colors bg-white shadow-xs focus:ring-2 focus:ring-red-400 focus:outline-none"
        >
          Logout of Account
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="flex overflow-x-auto gap-2 mb-8 pb-2 border-b border-gray-200 scrollbar-none">
        <button
          onClick={() => setActiveTab("overview")}
          className={`px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-colors flex items-center gap-2 ${
            activeTab === "overview"
              ? "bg-sky-500 text-white shadow-xs"
              : "text-gray-600 hover:bg-gray-100"
          }`}
        >
          <User size={15} /> Personal Details
        </button>
        <button
          onClick={() => setActiveTab("addresses")}
          className={`px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-colors flex items-center gap-2 ${
            activeTab === "addresses"
              ? "bg-sky-500 text-white shadow-xs"
              : "text-gray-600 hover:bg-gray-100"
          }`}
        >
          <MapPin size={15} /> Delivery Addresses ({addresses.length})
        </button>
        <button
          id="orders"
          onClick={() => setActiveTab("orders")}
          className={`px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-colors flex items-center gap-2 ${
            activeTab === "orders"
              ? "bg-sky-500 text-white shadow-xs"
              : "text-gray-600 hover:bg-gray-100"
          }`}
        >
          <Package size={15} /> My Orders ({orders.length})
        </button>
        <button
          id="wishlist"
          onClick={() => setActiveTab("wishlist")}
          className={`px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-colors flex items-center gap-2 ${
            activeTab === "wishlist"
              ? "bg-sky-500 text-white shadow-xs"
              : "text-gray-600 hover:bg-gray-100"
          }`}
        >
          <Heart size={15} /> Wishlist ({wishlist.length})
        </button>
        <button
          id="returns"
          onClick={() => setActiveTab("returns")}
          className={`px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-colors flex items-center gap-2 ${
            activeTab === "returns"
              ? "bg-sky-500 text-white shadow-xs"
              : "text-gray-600 hover:bg-gray-100"
          }`}
        >
          <RotateCcw size={15} /> Returns &amp; Refunds ({returnsList.length})
        </button>
        <div id="reviews" className="hidden" aria-hidden="true" />
        <button
          onClick={() => setActiveTab("security")}
          className={`px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-colors flex items-center gap-2 ${
            activeTab === "security"
              ? "bg-sky-500 text-white shadow-xs"
              : "text-gray-600 hover:bg-gray-100"
          }`}
        >
          <ShieldCheck size={15} /> Security &amp; Privacy
        </button>
      </div>

      {/* TAB CONTENT */}

      {/* 1. PERSONAL DETAILS TAB */}
      {activeTab === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-6">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-4 pb-3 border-b border-gray-100 flex items-center gap-2">
                <User className="text-sky-600" size={20} /> Personal Profile Details
              </h2>

              {profileMessage && (
                <div
                  role="alert"
                  className={`p-3 mb-4 rounded-lg text-xs font-medium border ${
                    profileMessage.type === "success"
                      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                      : "bg-red-50 text-red-800 border-red-200"
                  }`}
                >
                  {profileMessage.text}
                </div>
              )}

              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div>
                  <label htmlFor="profile-fullname" className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                    Full Name *
                  </label>
                  <input
                    id="profile-fullname"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-gray-300 focus:border-sky-500 focus:ring-1 focus:ring-sky-400 outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="profile-email" className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                      Account Email (Verified)
                    </label>
                    <input
                      id="profile-email"
                      type="email"
                      disabled
                      value={user.email}
                      className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-gray-200 bg-gray-50 text-gray-500 cursor-not-allowed outline-none"
                    />
                    <span className="block text-[11px] text-gray-400 mt-1">Managed via Supabase Auth</span>
                  </div>

                  <div>
                    <label htmlFor="profile-phone" className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                      Nepal Phone (+977)
                    </label>
                    <input
                      id="profile-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="98XXXXXXXX"
                      className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-gray-300 focus:border-sky-500 focus:ring-1 focus:ring-sky-400 outline-none"
                    />
                    <span className="block text-[11px] text-gray-400 mt-1">Used for parcel delivery notifications</span>
                  </div>
                </div>

                <div>
                  <label htmlFor="profile-language" className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                    Preferred Language
                  </label>
                  <select
                    id="profile-language"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as "ne" | "en")}
                    className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-gray-300 focus:border-sky-500 focus:ring-1 focus:ring-sky-400 outline-none bg-white"
                  >
                    <option value="en">English (Default)</option>
                    <option value="ne">नेपाली (Nepali)</option>
                  </select>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={profileSaving}
                    className="px-5 py-2.5 bg-sky-500 hover:bg-sky-600 disabled:opacity-60 text-white rounded-lg text-xs font-bold transition-colors shadow-xs flex items-center gap-1.5 focus:ring-2 focus:ring-sky-400 focus:outline-none"
                  >
                    {profileSaving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                    <span>{profileSaving ? "Saving..." : "Save Profile Changes"}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-4">
              <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider flex items-center gap-1.5">
                <Shield size={16} className="text-sky-600" /> Account Trust &amp; Isolation
              </h3>
              <p className="text-xs text-gray-600 leading-relaxed">
                Your customer account is strictly isolated. All orders, delivery addresses, and personal details belong solely to your verified Supabase user identity.
              </p>
              <div className="p-3 bg-gray-50 rounded-lg space-y-2 text-xs text-gray-700">
                <div className="flex justify-between">
                  <span className="text-gray-500">Account Type:</span>
                  <span className="font-semibold text-gray-900">Customer Shopper</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Security Encryption:</span>
                  <span className="font-semibold text-emerald-700">AES-256-GCM Sealed</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Administrative Access:</span>
                  <span className="font-semibold text-gray-500">Isolated &amp; Blocked (403)</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. DELIVERY ADDRESSES TAB */}
      {activeTab === "addresses" && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div>
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <MapPin className="text-sky-600" size={20} /> Saved Delivery Addresses (Nepal)
              </h2>
              <p className="text-xs text-gray-500 mt-1">
                Manage your home, office, and regional delivery locations for faster checkout across Nepal.
              </p>
            </div>
            <button
              onClick={handleOpenAddAddress}
              className="px-4 py-2 bg-sky-500 hover:bg-sky-600 text-white rounded-lg text-xs font-bold transition-colors shadow-xs flex items-center gap-1.5 focus:ring-2 focus:ring-sky-400 focus:outline-none"
            >
              <Plus size={14} />
              <span>Add New Address</span>
            </button>
          </div>

          {loadingAddresses ? (
            <div className="p-8 text-center bg-white rounded-xl border border-gray-200">
              <Loader2 className="w-8 h-8 animate-spin text-sky-600 mx-auto mb-2" />
              <p className="text-xs text-gray-500">Loading delivery addresses...</p>
            </div>
          ) : addresses.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-xl border border-dashed border-gray-200 space-y-3">
              <MapPin className="mx-auto text-gray-400" size={36} />
              <h3 className="text-base font-bold text-gray-900">No Delivery Addresses Saved Yet</h3>
              <p className="text-xs text-gray-500 max-w-md mx-auto">
                Add your primary address in Nepal (Province, District, Municipality, Ward) to expedite checkout.
              </p>
              <button
                onClick={handleOpenAddAddress}
                className="mt-2 px-4 py-2 bg-sky-500 hover:bg-sky-600 text-white rounded-lg text-xs font-bold transition-colors"
              >
                Add Your First Address
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {addresses.map((addr) => (
                <div
                  key={addr.id}
                  className={`bg-white rounded-xl p-5 border transition-all ${
                    addr.isDefault
                      ? "border-sky-400 shadow-sm ring-1 ring-sky-300"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <div className="flex items-center justify-between mb-3 pb-2 border-b border-gray-100">
                    <span className="text-xs font-bold uppercase tracking-wider bg-gray-100 text-gray-800 px-2 py-0.5 rounded">
                      {addr.label}
                    </span>
                    {addr.isDefault ? (
                      <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 flex items-center gap-1">
                        <Check size={12} /> Default Address
                      </span>
                    ) : (
                      <button
                        onClick={() => handleSetDefaultAddress(addr.id)}
                        className="text-[11px] text-sky-600 hover:underline font-semibold"
                      >
                        Set as Default
                      </button>
                    )}
                  </div>

                  <div className="space-y-1.5 text-xs text-gray-700 mb-4">
                    <p className="font-bold text-sm text-gray-900">{addr.recipientName}</p>
                    <p className="text-gray-600 flex items-center gap-1">
                      <Phone size={12} className="text-gray-400" /> {addr.phone}
                    </p>
                    <p className="text-gray-800">
                      {addr.street}, Ward {addr.ward}
                    </p>
                    {addr.landmark && <p className="text-gray-500 italic">Near: {addr.landmark}</p>}
                    <p className="text-gray-600 font-medium">
                      {addr.municipality}, {addr.district}
                    </p>
                    <p className="text-sky-700 font-semibold">{addr.province} Province</p>
                  </div>

                  <div className="pt-3 border-t border-gray-100 flex items-center justify-end gap-2">
                    <button
                      onClick={() => handleOpenEditAddress(addr)}
                      className="px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-100 border border-gray-300 rounded-lg font-semibold transition-colors flex items-center gap-1"
                    >
                      <Edit3 size={12} /> Edit
                    </button>
                    <button
                      onClick={() => handleDeleteAddress(addr.id)}
                      className="px-3 py-1.5 text-xs text-red-600 hover:bg-red-50 border border-red-200 rounded-lg font-semibold transition-colors flex items-center gap-1"
                    >
                      <Trash2 size={12} /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="p-4 bg-sky-50/70 border border-sky-200 rounded-xl text-xs text-sky-900 leading-relaxed">
            <span className="font-bold">Address Snapshot Policy:</span> Addresses saved in your profile provide fast 1-click checkout. Existing order invoices permanently retain the immutable delivery address snapshot captured at checkout time to guarantee tax and delivery integrity under Nepal VAT Act 2052.
          </div>
        </div>
      )}

      {/* 3. ORDERS TAB */}
      {activeTab === "orders" && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-4 border-b border-gray-100">
            <div>
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Package className="text-sky-600" size={20} /> My Orders &amp; Shipment Tracking
              </h2>
              <p className="text-xs text-gray-500">
                Track your active parcels across Nepal with genuine fulfillment milestones.
              </p>
            </div>
            <Link
              href="/track-order"
              className="text-xs font-semibold text-sky-600 hover:underline flex items-center gap-1"
            >
              Track by Order ID <ChevronRight size={14} />
            </Link>
          </div>

          {loadingOrders ? (
            <div className="p-8 text-center">
              <Loader2 className="w-8 h-8 animate-spin text-sky-600 mx-auto mb-2" />
              <p className="text-xs text-gray-500">Loading your orders...</p>
            </div>
          ) : orders.length === 0 ? (
            <div className="text-center py-12 bg-gray-50 rounded-xl border border-dashed border-gray-200">
              <Package className="mx-auto text-gray-400 mb-3" size={36} />
              <h3 className="text-base font-bold text-gray-900 mb-1">No Orders Yet</h3>
              <p className="text-xs text-gray-500 mb-4">
                Explore authentic Nepali craftsmanship, electronics, and local essentials.
              </p>
              <Link
                href="/catalog"
                className="px-5 py-2.5 bg-sky-500 hover:bg-sky-600 text-white rounded-lg text-xs font-bold transition-colors shadow-xs"
              >
                Explore Catalog
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => {
                const totalNpr = order.totalNpr ?? Number(order.totalCents) / 100;
                return (
                  <div key={order.id} className="border border-gray-200 rounded-xl p-5 hover:border-gray-300 transition-colors">
                    <div className="flex flex-wrap justify-between items-start gap-4 mb-4 pb-3 border-b border-gray-100">
                      <div>
                        <div className="text-xs text-gray-500 mb-1">
                          Order <span className="font-mono font-bold text-gray-800">#{order.orderNumber}</span>
                        </div>
                        <div className="text-xs text-gray-600">
                          Placed on: {new Date(order.createdAt).toLocaleDateString("en-US", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          })}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-base font-bold text-sky-700 mb-1">
                          Rs. {totalNpr.toLocaleString()}
                        </div>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 capitalize">
                          {order.status.replace(/_/g, " ")}
                        </span>
                      </div>
                    </div>

                    {/* Order Fulfillment Pipeline */}
                    <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500 mb-2">Fulfillment Milestone</p>
                      <div className="flex items-center gap-1.5 flex-wrap text-xs font-semibold">
                        {["pending", "confirmed", "processing", "packed", "shipped", "delivered"].map((stage, idx) => {
                          const isCurrent = order.status.toLowerCase().includes(stage);
                          const isDone =
                            order.status === "delivered" ||
                            (order.status === "shipped" && stage !== "delivered") ||
                            (order.status === "confirmed" && ["pending", "confirmed"].includes(stage));
                          return (
                            <span
                              key={stage}
                              className={`px-2 py-0.5 rounded text-[11px] capitalize ${
                                isCurrent
                                  ? "bg-sky-500 text-white font-bold"
                                  : isDone
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-gray-200 text-gray-500"
                              }`}
                            >
                              {stage}
                            </span>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-2 mb-4">
                      <p className="text-xs font-bold uppercase tracking-wider text-gray-400">Items Ordered</p>
                      {order.items.map((item) => (
                        <div key={item.id} className="flex justify-between items-center text-xs py-1">
                          <span className="text-gray-900 font-medium">{item.name}</span>
                          <span className="text-gray-500">Qty: {item.quantity}</span>
                          <span className="font-semibold text-gray-900">
                            Rs. {(((item.unitPriceNpr ?? item.unitPriceCents / 100) * item.quantity)).toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="pt-3 border-t border-gray-100 flex flex-wrap justify-between items-center gap-2">
                      <div className="flex gap-2">
                        {order.items.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleOpenReturnModal(order, item)}
                            className="text-xs font-semibold text-amber-700 hover:text-amber-800 hover:underline flex items-center gap-1"
                          >
                            <RotateCcw size={12} /> Request Return ({item.name.slice(0, 15)}...)
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setSelectedOrderDetails(order)}
                          className="text-xs font-semibold text-gray-700 hover:text-gray-900 hover:underline"
                        >
                          View Full Details &amp; Invoice
                        </button>
                        <Link
                          href={`/track-order?orderId=${order.orderNumber}`}
                          className="text-xs font-semibold text-sky-600 hover:underline"
                        >
                          Track Live Parcel →
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 4. WISHLIST TAB */}
      {activeTab === "wishlist" && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-gray-100">
            <div>
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Heart className="text-rose-500" size={20} /> Saved Wishlist
              </h2>
              <p className="text-xs text-gray-500">
                Favorite items saved for fast ordering.
              </p>
            </div>
            <Link
              href="/catalog"
              className="text-xs font-semibold text-sky-600 hover:underline"
            >
              Browse Catalog →
            </Link>
          </div>

          {wishlist.length === 0 ? (
            <div className="p-12 text-center bg-gray-50 rounded-xl border border-dashed border-gray-200 space-y-3">
              <Heart className="mx-auto text-gray-300" size={36} />
              <h3 className="text-base font-bold text-gray-900">Your Wishlist is Empty</h3>
              <p className="text-xs text-gray-500">
                Browse our marketplace to find authentic Nepali handicrafts and tech essentials to save.
              </p>
              <Link
                href="/catalog"
                className="inline-block px-5 py-2.5 bg-sky-500 hover:bg-sky-600 text-white rounded-lg text-xs font-bold transition-colors"
              >
                Browse Catalog
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {wishlist.map((item) => (
                <div key={item.id} className="border border-gray-200 rounded-xl p-4 flex flex-col justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-gray-900 mb-1">{item.productTitle}</h4>
                    <span className="text-xs font-bold text-sky-700">Rs. {item.productPrice.toLocaleString()}</span>
                    <span className="block text-[11px] text-gray-500 mt-1 capitalize">Category: {item.productCategory}</span>
                  </div>
                  <div className="pt-3 mt-3 border-t border-gray-100 flex gap-2">
                    <button
                      onClick={() => handleMoveToCart(item)}
                      className="flex-1 py-1.5 bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1"
                    >
                      <ShoppingCart size={13} /> Add to Cart
                    </button>
                    <button
                      onClick={() => handleRemoveWishlist(item.productId)}
                      className="px-2.5 py-1.5 border border-gray-300 hover:bg-gray-50 text-gray-600 text-xs rounded-lg transition-colors"
                      title="Remove from wishlist"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 5. RETURNS & REFUNDS TAB */}
      {activeTab === "returns" && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-gray-100">
            <div>
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <RotateCcw className="text-amber-600" size={20} /> My Returns &amp; Replacements
              </h2>
              <p className="text-xs text-gray-500">
                7-Day Replacement Guarantee under Nepal Consumer Protection Act 2075.
              </p>
            </div>
            <Link
              href="/refunds"
              className="text-xs font-semibold text-amber-700 hover:underline flex items-center gap-1"
            >
              7-Day Policy Details <ArrowRight size={13} />
            </Link>
          </div>

          {returnsList.length === 0 ? (
            <div className="p-8 text-center bg-gray-50 rounded-xl border border-dashed border-gray-200 space-y-2">
              <RotateCcw className="mx-auto text-gray-400" size={32} />
              <h3 className="text-sm font-bold text-gray-900">No Return Requests Submitted</h3>
              <p className="text-xs text-gray-500 max-w-md mx-auto">
                Need to return an item from a delivered order? Go to &quot;My Orders&quot; and click &quot;Request Return&quot; next to the item.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {returnsList.map((ret) => (
                <div key={ret.id} className="border border-gray-200 rounded-xl p-4 bg-gray-50/50">
                  <div className="flex flex-wrap justify-between items-start gap-2 mb-2">
                    <div>
                      <span className="font-mono font-bold text-xs text-gray-800">{ret.id}</span>
                      <span className="text-xs text-gray-500 ml-2">Order #{ret.orderNumber}</span>
                    </div>
                    <span className="text-xs font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded capitalize">
                      {ret.status.replace(/_/g, " ")}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-gray-900">{ret.itemName} (Qty: {ret.quantity})</p>
                  <p className="text-xs text-gray-500 mt-1">
                    Refund Amount: <strong className="text-sky-700">Rs. {ret.refundAmountNpr.toLocaleString()}</strong>
                  </p>
                  {ret.customerVisibleNotes && (
                    <div className="mt-2 p-2.5 bg-white rounded-lg border border-gray-200 text-xs text-gray-600">
                      <span className="font-bold text-gray-700">Status Update: </span>
                      {ret.customerVisibleNotes}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 6. SECURITY & PRIVACY TAB */}
      {activeTab === "security" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-6">
            {/* Change Password Card */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-4 pb-3 border-b border-gray-100 flex items-center gap-2">
                <Lock className="text-sky-600" size={20} /> Update Account Password
              </h2>

              {passwordFeedback && (
                <div
                  role="alert"
                  className={`p-3 mb-4 rounded-lg text-xs font-medium border ${
                    passwordFeedback.type === "success"
                      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                      : "bg-red-50 text-red-800 border-red-200"
                  }`}
                >
                  {passwordFeedback.text}
                </div>
              )}

              <form onSubmit={handleChangePassword} className="space-y-4">
                <div>
                  <label htmlFor="sec-new-password" className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                    New Password (Min 8 Characters) *
                  </label>
                  <input
                    id="sec-new-password"
                    type="password"
                    required
                    minLength={8}
                    maxLength={72}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter strong password"
                    className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-gray-300 focus:border-sky-500 focus:ring-1 focus:ring-sky-400 outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="sec-confirm-password" className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                    Confirm New Password *
                  </label>
                  <input
                    id="sec-confirm-password"
                    type="password"
                    required
                    minLength={8}
                    maxLength={72}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                    className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-gray-300 focus:border-sky-500 focus:ring-1 focus:ring-sky-400 outline-none"
                  />
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={passwordSaving}
                    className="px-5 py-2.5 bg-sky-500 hover:bg-sky-600 disabled:opacity-60 text-white rounded-lg text-xs font-bold transition-colors shadow-xs flex items-center gap-1.5 focus:ring-2 focus:ring-sky-400 focus:outline-none"
                  >
                    {passwordSaving ? <Loader2 size={14} className="animate-spin" /> : <Lock size={14} />}
                    <span>{passwordSaving ? "Updating..." : "Update Password"}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6">
            {/* Statutory Privacy & Erasure Card */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                <span className="text-xs font-bold text-gray-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Shield size={16} className="text-sky-600" /> Statutory Data Privacy
                </span>
                <span className="text-[10px] text-gray-500 font-semibold">Nepal Privacy Act 2075</span>
              </div>
              <p className="text-xs text-gray-600 leading-relaxed">
                You have the statutory right under the laws of Nepal to request complete erasure of your customer profile, preferences, and delivery locations.
              </p>
              <div className="p-3 bg-gray-50 rounded-lg text-[11px] text-gray-600 space-y-1">
                <p className="font-semibold text-gray-800">Statutory Tax Retention:</p>
                <p>Tax invoices for past purchases are retained anonymously for 6 years pursuant to Section 16 of the Nepal Value Added Tax Act 2052.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowDeleteModal(true)}
                className="w-full mt-2 px-3 py-2 text-xs font-semibold text-red-600 hover:text-red-700 hover:bg-red-50 border border-red-200 rounded-lg transition-colors flex items-center justify-center gap-1.5 focus:ring-2 focus:ring-red-400 focus:outline-none"
              >
                <Trash2 size={14} />
                <span>Delete Account &amp; Personal Data</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADD / EDIT ADDRESS */}
      {showAddressModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="address-modal-title"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
        >
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-200 max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 id="address-modal-title" className="text-base font-bold text-gray-900 flex items-center gap-2">
                <MapPin className="text-sky-600" size={18} />
                <span>{editingAddressId ? "Edit Delivery Address" : "Add New Delivery Address (Nepal)"}</span>
              </h3>
              <button
                onClick={() => setShowAddressModal(false)}
                className="text-gray-400 hover:text-gray-600 p-1"
                aria-label="Close address modal"
              >
                <X size={18} />
              </button>
            </div>

            {addressError && (
              <p role="alert" className="p-2.5 rounded-lg bg-red-50 text-red-800 text-xs border border-red-200">
                {addressError}
              </p>
            )}

            <form onSubmit={handleSaveAddress} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Address Label</label>
                  <select
                    value={addressForm.label}
                    onChange={(e) => setAddressForm({ ...addressForm, label: e.target.value as any })}
                    className="w-full text-xs p-2.5 rounded-lg border border-gray-300 focus:outline-none focus:border-sky-500 bg-white"
                  >
                    <option value="Home">Home</option>
                    <option value="Work">Work / Office</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Province *</label>
                  <select
                    value={addressForm.province}
                    onChange={(e) => setAddressForm({ ...addressForm, province: e.target.value as any })}
                    className="w-full text-xs p-2.5 rounded-lg border border-gray-300 focus:outline-none focus:border-sky-500 bg-white"
                  >
                    {NEPAL_PROVINCES.map((p) => (
                      <option key={p} value={p}>
                        {p} Province
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Recipient Name *</label>
                  <input
                    type="text"
                    required
                    value={addressForm.recipientName}
                    onChange={(e) => setAddressForm({ ...addressForm, recipientName: e.target.value })}
                    placeholder="e.g. Ramesh Shrestha"
                    className="w-full text-xs p-2.5 rounded-lg border border-gray-300 focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Phone (+977) *</label>
                  <input
                    type="tel"
                    required
                    value={addressForm.phone}
                    onChange={(e) => setAddressForm({ ...addressForm, phone: e.target.value })}
                    placeholder="98XXXXXXXX"
                    className="w-full text-xs p-2.5 rounded-lg border border-gray-300 focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">District *</label>
                  <input
                    type="text"
                    required
                    value={addressForm.district}
                    onChange={(e) => setAddressForm({ ...addressForm, district: e.target.value })}
                    placeholder="e.g. Kathmandu, Lalitpur, Kaski"
                    className="w-full text-xs p-2.5 rounded-lg border border-gray-300 focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Ward Number *</label>
                  <input
                    type="number"
                    min={1}
                    max={35}
                    required
                    value={addressForm.ward}
                    onChange={(e) => setAddressForm({ ...addressForm, ward: Number(e.target.value) })}
                    className="w-full text-xs p-2.5 rounded-lg border border-gray-300 focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Municipality / Rural Municipality *</label>
                <input
                  type="text"
                  required
                  value={addressForm.municipality}
                  onChange={(e) => setAddressForm({ ...addressForm, municipality: e.target.value })}
                  placeholder="e.g. Kathmandu Metropolitan City"
                  className="w-full text-xs p-2.5 rounded-lg border border-gray-300 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Street / Tole / Locality *</label>
                <input
                  type="text"
                  required
                  value={addressForm.street}
                  onChange={(e) => setAddressForm({ ...addressForm, street: e.target.value })}
                  placeholder="e.g. New Baneshwor, Thamel Marg"
                  className="w-full text-xs p-2.5 rounded-lg border border-gray-300 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Landmark / Building (Optional)</label>
                <input
                  type="text"
                  value={addressForm.landmark}
                  onChange={(e) => setAddressForm({ ...addressForm, landmark: e.target.value })}
                  placeholder="e.g. Near Everest Hotel, White Building 2nd Floor"
                  className="w-full text-xs p-2.5 rounded-lg border border-gray-300 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="pt-1">
                <label className="flex items-center gap-2 cursor-pointer text-xs text-gray-700">
                  <input
                    type="checkbox"
                    checked={addressForm.isDefault}
                    onChange={(e) => setAddressForm({ ...addressForm, isDefault: e.target.checked })}
                    className="h-4 w-4 rounded border-gray-300 text-sky-600 focus:ring-sky-500 cursor-pointer"
                  />
                  <span>Set as my default delivery address</span>
                </label>
              </div>

              <div className="pt-3 border-t border-gray-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddressModal(false)}
                  disabled={addressSaving}
                  className="px-4 py-2 text-xs font-semibold rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addressSaving}
                  className="px-4 py-2 text-xs font-bold rounded-lg bg-sky-500 hover:bg-sky-600 text-white transition-colors flex items-center gap-1.5 shadow-xs disabled:opacity-50"
                >
                  {addressSaving ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
                  <span>{addressSaving ? "Saving..." : editingAddressId ? "Save Changes" : "Save Address"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ORDER DETAILS INVOICE VIEW */}
      {selectedOrderDetails && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="order-details-title"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
        >
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-gray-200 max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <h3 id="order-details-title" className="text-base font-bold text-gray-900">
                  Order Details: <span className="font-mono text-sky-700">{selectedOrderDetails.orderNumber}</span>
                </h3>
                <p className="text-xs text-gray-500">
                  Placed on {new Date(selectedOrderDetails.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                onClick={() => setSelectedOrderDetails(null)}
                className="text-gray-400 hover:text-gray-600 p-1"
                aria-label="Close order details modal"
              >
                <X size={18} />
              </button>
            </div>

            {/* Immutable Delivery Address Snapshot */}
            <div className="p-3.5 bg-gray-50 rounded-xl border border-gray-200 space-y-1 text-xs">
              <span className="block font-bold text-gray-700 uppercase tracking-wider text-[10px]">
                Immutable Delivery Address Snapshot (Purchase Time)
              </span>
              <p className="font-semibold text-gray-900">{selectedOrderDetails.shippingAddress?.fullName || selectedOrderDetails.customerName || "Customer"}</p>
              <p className="text-gray-600">{selectedOrderDetails.shippingAddress?.phone || "Phone verified"}</p>
              <p className="text-gray-700">
                {selectedOrderDetails.shippingAddress?.address}, {selectedOrderDetails.shippingAddress?.city}, {selectedOrderDetails.shippingAddress?.province}
              </p>
            </div>

            {/* Line Items */}
            <div className="space-y-2">
              <span className="block font-bold text-gray-700 uppercase tracking-wider text-[10px]">Items Purchased</span>
              <div className="divide-y divide-gray-100 border border-gray-200 rounded-xl overflow-hidden">
                {selectedOrderDetails.items.map((item) => (
                  <div key={item.id} className="p-3 flex justify-between items-center text-xs bg-white">
                    <div>
                      <p className="font-semibold text-gray-900">{item.name}</p>
                      <p className="text-[11px] text-gray-400 font-mono">SKU: {item.sku}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium text-gray-700">Qty: {item.quantity}</p>
                      <p className="font-bold text-sky-700">
                        Rs. {(((item.unitPriceNpr ?? item.unitPriceCents / 100) * item.quantity)).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Financial Breakdown */}
            <div className="space-y-2 pt-2 border-t border-gray-100 text-xs text-gray-600">
              <div className="flex justify-between">
                <span>Payment Method:</span>
                <span className="font-bold uppercase text-gray-900">{selectedOrderDetails.paymentMethod}</span>
              </div>
              <div className="flex justify-between">
                <span>Payment Status:</span>
                <span className="font-semibold text-emerald-700">{selectedOrderDetails.paymentStatus}</span>
              </div>
              <div className="flex justify-between">
                <span>Delivery Charge:</span>
                <span className="font-semibold text-gray-900">
                  Rs. {(selectedOrderDetails.shippingNpr ?? 0).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Nepal 13% VAT Included:</span>
                <span className="font-semibold text-gray-900">
                  Rs. {(selectedOrderDetails.vatNpr ?? 0).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between text-sm font-bold text-gray-900 pt-2 border-t border-gray-200">
                <span>Total Amount Paid:</span>
                <span className="text-base text-sky-700">
                  Rs. {(selectedOrderDetails.totalNpr ?? Number(selectedOrderDetails.totalCents) / 100).toLocaleString()}
                </span>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedOrderDetails(null)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg text-xs font-semibold transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: SUBMIT RETURN REQUEST */}
      {showReturnModal && returnOrder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="return-modal-title"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 id="return-modal-title" className="text-base font-bold text-gray-900 flex items-center gap-2">
                <RotateCcw className="text-amber-600" size={18} /> Request Item Return
              </h3>
              <button onClick={() => setShowReturnModal(false)} className="text-gray-400 hover:text-gray-600 p-1">
                <X size={18} />
              </button>
            </div>

            {returnMessage && (
              <p
                role="alert"
                className={`p-3 rounded-lg text-xs font-semibold ${
                  returnMessage.includes("submitted")
                    ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                    : "bg-red-50 text-red-800 border border-red-200"
                }`}
              >
                {returnMessage}
              </p>
            )}

            <form onSubmit={handleSubmitReturn} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Return Reason *</label>
                <select
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-lg border border-gray-300 focus:outline-none focus:border-amber-500 bg-white"
                >
                  <option value="defective">Defective / Not working properly</option>
                  <option value="damaged_in_transit">Damaged during parcel delivery</option>
                  <option value="wrong_item">Received incorrect item or variant</option>
                  <option value="quality_not_as_described">Quality not as described on site</option>
                  <option value="other">Other reason</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Customer Notes (Optional)</label>
                <textarea
                  rows={3}
                  value={returnNotes}
                  onChange={(e) => setReturnNotes(e.target.value)}
                  placeholder="Describe the issue with the item..."
                  className="w-full text-xs p-2.5 rounded-lg border border-gray-300 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="p-3 bg-amber-50/70 rounded-lg text-[11px] text-amber-900 leading-relaxed border border-amber-200">
                <p className="font-bold">Operational Inspection Flow:</p>
                <p>1. Parcel pickup is scheduled &rarr; 2. Item received at Kathmandu hub &rarr; 3. Inspection &rarr; 4. Refund processed.</p>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowReturnModal(false)}
                  disabled={submittingReturn}
                  className="px-4 py-2 text-xs font-semibold rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingReturn}
                  className="px-4 py-2 text-xs font-bold rounded-lg bg-amber-600 hover:bg-amber-700 text-white transition-colors flex items-center gap-1.5 shadow-xs disabled:opacity-50"
                >
                  {submittingReturn ? <Loader2 size={13} className="animate-spin" /> : <RotateCcw size={13} />}
                  <span>{submittingReturn ? "Submitting..." : "Submit Return Request"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ACCOUNT DELETION */}
      {showDeleteModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-dialog-title"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-200 space-y-4">
            <div className="flex items-center gap-3 text-red-600">
              <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center shrink-0 border border-red-200">
                <AlertTriangle size={22} />
              </div>
              <div>
                <h3 id="delete-dialog-title" className="text-base font-bold text-gray-900">
                  Delete Account &amp; Personal Data
                </h3>
                <p className="text-xs text-gray-500">Under The Privacy Act, 2075 (Nepal)</p>
              </div>
            </div>

            {deleteSuccess ? (
              <div className="p-4 rounded-xl bg-emerald-50 text-emerald-800 text-xs sm:text-sm border border-emerald-200">
                <p className="font-bold">✓ Request Processed Successfully</p>
                <p className="mt-1">
                  Your personal data and account have been scheduled for permanent erasure. Logging you out now...
                </p>
              </div>
            ) : (
              <>
                <p className="text-xs text-gray-600 leading-relaxed">
                  Are you sure you want to delete your account? All saved delivery addresses, profile details, and account preferences will be permanently wiped from our systems. Order invoices required for statutory VAT and tax compliance will be anonymized pursuant to Section 16 of the Nepal Value Added Tax Act 2052.
                </p>

                <div>
                  <label htmlFor="delete-password" className="block text-xs font-semibold text-gray-700 mb-1">
                    Current Password (Required for identity verification):
                  </label>
                  <input
                    id="delete-password"
                    type="password"
                    value={deletePassword}
                    onChange={(e) => setDeletePassword(e.target.value)}
                    required
                    placeholder="Enter your current password"
                    className="w-full text-xs p-2.5 rounded-lg border border-gray-300 focus:outline-none focus:border-red-500"
                  />
                </div>

                <div>
                  <label htmlFor="delete-reason" className="block text-xs font-semibold text-gray-700 mb-1">
                    Reason for leaving (Optional):
                  </label>
                  <input
                    id="delete-reason"
                    type="text"
                    value={deleteReason}
                    onChange={(e) => setDeleteReason(e.target.value)}
                    placeholder="e.g. No longer shopping, moving, privacy concern"
                    className="w-full text-xs p-2.5 rounded-lg border border-gray-300 focus:outline-none focus:border-red-500"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setShowDeleteModal(false)}
                    disabled={isDeleting}
                    className="px-4 py-2 text-xs font-semibold rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 transition-colors focus:ring-2 focus:ring-gray-300 focus:outline-none"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleAccountDeletion}
                    disabled={isDeleting}
                    className="px-4 py-2 text-xs font-bold rounded-lg bg-red-600 hover:bg-red-700 text-white transition-colors flex items-center gap-1.5 focus:ring-2 focus:ring-red-500 focus:outline-none shadow-xs disabled:opacity-50"
                  >
                    <Trash2 size={14} />
                    <span>{isDeleting ? "Processing Erasure..." : "Permanently Delete My Data"}</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
