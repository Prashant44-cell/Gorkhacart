"use client";

import { useCartStore, calculateCartTotals } from "@/store/cart-store";
import { useState, useEffect, useMemo } from "react";
import { Loader2, CheckCircle2, ShieldCheck, Truck, CreditCard, ArrowLeft, MapPin, User, LogIn, AlertCircle, Check } from "lucide-react";
import Link from "next/link";
import { ProductImage } from "@/components/ProductImage";
import { useAuthStore } from "@/store/authStore";

export default function CheckoutPage() {
  const { items, isRestoring, hasHydrated, clearCart } = useCartStore();
  const { user, toggleAuthPortal } = useAuthStore();
  const [mounted, setMounted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Nepali delivery form state
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [province, setProvince] = useState("Bagmati");
  const [district, setDistrict] = useState("Kathmandu");
  const [municipality, setMunicipality] = useState("");
  const [ward, setWard] = useState("");
  const [landmark, setLandmark] = useState("");
  const [city, setCity] = useState("Kathmandu");
  const [address, setAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"cod" | "esewa" | "khalti" | "fonepay">("cod");

  // Delivery quotation state
  const [deliveryQuote, setDeliveryQuote] = useState<any>(null);
  const [isQuoting, setIsQuoting] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  // Saved addresses
  const [savedAddresses, setSavedAddresses] = useState<any[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string | "new">("new");
  const [isLoadingAddresses, setIsLoadingAddresses] = useState(false);

  useEffect(() => {
    if (user?.name && !fullName) {
      setFullName(user.name);
    }
  }, [user, fullName]);

  // Fetch saved customer addresses if signed in
  useEffect(() => {
    if (!user) {
      setSavedAddresses([]);
      setSelectedAddressId("new");
      return;
    }

    let isMounted = true;
    setIsLoadingAddresses(true);

    fetch("/api/user/addresses")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!isMounted || !data?.success || !Array.isArray(data.addresses)) return;
        setSavedAddresses(data.addresses);
        if (data.addresses.length > 0) {
          const defaultAddr = data.addresses.find((a: any) => a.isDefault) || data.addresses[0];
          setSelectedAddressId(defaultAddr.id);
          applySavedAddress(defaultAddr);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) setIsLoadingAddresses(false);
      });

    return () => {
      isMounted = false;
    };
  }, [user]);

  const applySavedAddress = (addr: any) => {
    setFullName(addr.recipientName || "");
    setPhone(addr.phone || "");
    setProvince(addr.province || "Bagmati");
    setDistrict(addr.district || "Kathmandu");
    setMunicipality(addr.municipality || "");
    setWard(addr.ward !== undefined && addr.ward !== null ? String(addr.ward) : "");
    setLandmark(addr.landmark || "");
    setCity(addr.municipality || addr.district || "Kathmandu");
    setAddress(addr.toleStreet || "");
  };

  const handleSelectAddress = (addr: any) => {
    setSelectedAddressId(addr.id);
    applySavedAddress(addr);
  };

  const handleSelectNewAddress = () => {
    setSelectedAddressId("new");
    setAddress("");
    setLandmark("");
    setWard("");
  };

  const { subtotal } = useMemo(() => calculateCartTotals(items), [items]);

  // Dynamic server-authoritative delivery quotation based on recipient address
  useEffect(() => {
    if (!items.length) {
      setDeliveryQuote(null);
      return;
    }
    const destDistrict = district.trim() || city.trim();
    if (!province || !destDistrict) {
      setDeliveryQuote(null);
      setQuoteError(null);
      return;
    }

    let isCancelled = false;
    setIsQuoting(true);
    setQuoteError(null);

    const safeCity = String(city || "").trim();
    const safeMunicipality = String(municipality || "").trim();
    const safeWard = String(ward || "").trim();
    const safeAddress = String(address || "").trim();

    fetch("/api/checkout/delivery-quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items,
        shippingAddress: {
          province,
          district: destDistrict,
          city: safeCity || destDistrict,
          municipality: safeMunicipality || safeCity,
          ward: safeWard || "1",
          toleStreet: safeAddress || "Main Road",
        },
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (isCancelled) return;
        const q = data.data || data.quote;
        if (data.success && q) {
          setDeliveryQuote(q);
          if (!q.supported) {
            setQuoteError(q.error || "Delivery not available to this destination.");
          } else {
            setQuoteError(null);
          }
        } else {
          setDeliveryQuote(null);
          setQuoteError(data.error || "Unable to calculate delivery quote.");
        }
      })
      .catch(() => {
        if (!isCancelled) {
          setDeliveryQuote(null);
          setQuoteError("Unable to calculate delivery quote.");
        }
      })
      .finally(() => {
        if (!isCancelled) setIsQuoting(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [items, province, district, city]);

  const serviceFee = 10;
  const deliveryFee = deliveryQuote?.supported ? Number(deliveryQuote.deliveryFeeNpr ?? 0) : 0;
  const isFreeDelivery = deliveryQuote?.supported ? Boolean(deliveryQuote.isFreeDelivery) : false;
  // COD handling is included in the item total (0.1% of subtotal)
  const codHandling = paymentMethod === "cod" ? Math.round(subtotal * 0.001) : 0;
  const grandTotal = subtotal + codHandling + serviceFee + deliveryFee;

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;

    if (!user) {
      setError("Customer sign-in required. Please sign in to place your order.");
      toggleAuthPortal(true);
      return;
    }
    
    if (!fullName || !phone || !address) {
      setError("Please complete all required delivery information.");
      return;
    }

    if (deliveryQuote && !deliveryQuote.supported) {
      setError(deliveryQuote.error || "Delivery is not currently available to the selected address.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/checkout/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items,
          fullName,
          phone,
          province,
          city,
          district: district || city,
          municipality: municipality || city,
          ward,
          landmark,
          address,
          paymentMethod,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to place your order.");
      setOrderId(data.data.orderId);
      clearCart();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to process order. Please try again or choose Cash on Delivery.";
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (orderId) {
    return (
      <div className="max-w-2xl mx-auto py-12 px-4 text-center">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 sm:p-12">
          <div className="w-20 h-20 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm border border-emerald-100">
            <CheckCircle2 size={44} />
          </div>
          <span className="inline-block bg-sky-100 text-sky-800 text-xs font-bold px-3 py-1 rounded-full mb-3 border border-sky-200">
            Made in Nepal 🇳🇵
          </span>
          <h1 className="text-3xl font-extrabold text-gray-900 mb-2">Order Confirmed!</h1>
          <p className="text-gray-600 mb-6">
            Dhanyabad for shopping with Gorkhacart. Your order has been placed successfully.
          </p>

          <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 mb-6 text-left space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Order Number:</span>
              <span className="font-mono font-bold text-gray-900">{orderId}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Delivery Address:</span>
              <span className="font-medium text-gray-900">{address}, {city}, {province}</span>
            </div>
            {deliveryQuote?.zoneName && (
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Delivery Zone:</span>
                <span className="font-semibold text-slate-800">{deliveryQuote.zoneName} ({deliveryQuote.estimatedDeliveryDays})</span>
              </div>
            )}
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Payment Method:</span>
              <span className="font-bold uppercase text-sky-700">{paymentMethod === "cod" ? "Cash on Delivery" : paymentMethod}</span>
            </div>
            <div className="flex justify-between text-sm pt-2 border-t border-gray-200">
              <span className="font-semibold text-gray-900">Total Payable:</span>
              <span className="font-bold text-lg text-sky-700">Rs. {grandTotal.toLocaleString()}</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href={`/track-order?orderId=${orderId}`}
              className="px-6 py-3 bg-sky-500 hover:bg-sky-600 text-white rounded-lg font-semibold transition-colors shadow-sm"
            >
              Track Your Order
            </Link>
            <Link
              href="/catalog"
              className="px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg font-semibold transition-colors"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto py-8 px-4 sm:px-6">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/catalog" className="inline-flex items-center gap-1.5 text-sm text-gray-600 hover:text-sky-600">
          <ArrowLeft size={16} /> Back to Catalog
        </Link>
        <span className="text-gray-300">|</span>
        <h1 className="text-2xl font-bold text-gray-900">Checkout &amp; Delivery in Nepal 🇳🇵</h1>
      </div>

      {isRestoring || !hasHydrated ? (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-12 text-center max-w-lg mx-auto space-y-4">
          <Loader2 className="w-10 h-10 animate-spin text-sky-600 mx-auto" />
          <h2 className="text-lg font-bold text-gray-900">Restoring your cart...</h2>
          <p className="text-xs text-gray-500">Checking your items and delivery eligibility</p>
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-12 text-center max-w-lg mx-auto">
          <Truck className="mx-auto text-gray-300 mb-4" size={48} />
          <h2 className="text-xl font-bold text-gray-900 mb-2">Your Shopping Cart is Empty</h2>
          <p className="text-gray-500 mb-6 text-sm">
            Explore authentic Nepali craftsmanship, electronics, fashion, and daily essentials.
          </p>
          <Link
            href="/catalog"
            className="inline-block px-8 py-3 bg-sky-500 hover:bg-sky-600 text-white rounded-lg font-semibold transition-colors shadow-sm"
          >
            Start Shopping
          </Link>
        </div>
      ) : (
        <form onSubmit={handleCheckout} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Delivery & Payment Details */}
          <div className="lg:col-span-7 space-y-6">
            {/* Inline Customer Sign-in Notice if guest */}
            {!user && (
              <div className="p-5 rounded-2xl bg-sky-50 border border-sky-200 text-sky-950 space-y-3 shadow-xs">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="text-sky-600" size={20} />
                  <h3 className="font-bold text-sm text-gray-900">Customer Sign-in Required</h3>
                </div>
                <p className="text-xs text-gray-600 leading-relaxed">
                  Sign in with your customer email and password to confirm delivery details, track your package, and protect your private orders. Your cart items are preserved.
                </p>
                <div className="flex flex-wrap gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => toggleAuthPortal(true)}
                    className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-xl shadow-xs inline-flex items-center gap-1.5 transition-colors"
                  >
                    <LogIn size={15} />
                    <span>Sign In to Continue</span>
                  </button>
                  <Link
                    href="/profile"
                    className="px-4 py-2 bg-white hover:bg-gray-50 text-gray-700 border border-gray-300 font-bold text-xs rounded-xl transition-colors"
                  >
                    Create Account
                  </Link>
                </div>
              </div>
            )}

            {/* Delivery Details Card */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                <div className="flex items-center gap-2">
                  <MapPin className="text-sky-600" size={20} />
                  <h2 className="text-lg font-bold text-gray-900">1. Delivery Address (Nepal)</h2>
                </div>
                {user && (
                  <span className="text-xs text-sky-700 font-semibold flex items-center gap-1">
                    <User size={13} /> {user.email}
                  </span>
                )}
              </div>

              {/* Saved Addresses Selector (for logged-in customer) */}
              {user && savedAddresses.length > 0 && (
                <div className="space-y-2.5 pb-3 border-b border-gray-100">
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                    Select From Your Saved Addresses
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {savedAddresses.map((addr) => (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => handleSelectAddress(addr)}
                        className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                          selectedAddressId === addr.id
                            ? "bg-sky-50/80 border-sky-500 text-sky-950 ring-2 ring-sky-500/20"
                            : "bg-white border-gray-200 hover:border-gray-300 text-gray-700"
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-1 mb-1">
                            <span className="font-bold text-xs text-gray-900">{addr.label || "Saved Address"}</span>
                            {addr.isDefault && (
                              <span className="text-[10px] font-bold bg-sky-100 text-sky-800 px-1.5 py-0.2 rounded">
                                Default
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-semibold text-gray-800 truncate">{addr.recipientName}</p>
                          <p className="text-[11px] text-gray-500 truncate">{addr.toleStreet}, {addr.district}</p>
                          <p className="text-[11px] text-gray-500">{addr.province} Province · {addr.phone}</p>
                        </div>
                      </button>
                    ))}

                    <button
                      type="button"
                      onClick={handleSelectNewAddress}
                      className={`p-3 rounded-xl border border-dashed text-left transition-all flex flex-col justify-center items-center py-4 ${
                        selectedAddressId === "new"
                          ? "bg-sky-50/80 border-sky-500 text-sky-700 ring-2 ring-sky-500/20"
                          : "bg-white border-gray-300 text-gray-600 hover:border-sky-400"
                      }`}
                    >
                      <span className="text-xs font-bold">+ Deliver to Different Location</span>
                      <span className="text-[11px] text-gray-400">Enter custom recipient details</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                      Recipient Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Ramesh Shrestha"
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        if (selectedAddressId !== "new") setSelectedAddressId("new");
                      }}
                      className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-gray-300 focus:border-sky-500 focus:ring-1 focus:ring-sky-400 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                      Phone Number (Nepal +977) *
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="98XXXXXXXX"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (selectedAddressId !== "new") setSelectedAddressId("new");
                      }}
                      className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-gray-300 focus:border-sky-500 focus:ring-1 focus:ring-sky-400 outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                      Province *
                    </label>
                    <select
                      value={province}
                      onChange={(e) => {
                        setProvince(e.target.value);
                        if (selectedAddressId !== "new") setSelectedAddressId("new");
                      }}
                      className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-gray-300 focus:border-sky-500 focus:ring-1 focus:ring-sky-400 outline-none bg-white"
                    >
                      <option value="Koshi">Koshi Province</option>
                      <option value="Madhesh">Madhesh Province</option>
                      <option value="Bagmati">Bagmati Province</option>
                      <option value="Gandaki">Gandaki Province</option>
                      <option value="Lumbini">Lumbini Province</option>
                      <option value="Karnali">Karnali Province</option>
                      <option value="Sudurpashchim">Sudurpashchim Province</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                      City / District *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Kathmandu, Lalitpur, Pokhara"
                      value={district}
                      onChange={(e) => {
                        setDistrict(e.target.value);
                        setCity(e.target.value);
                        if (selectedAddressId !== "new") setSelectedAddressId("new");
                      }}
                      className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-gray-300 focus:border-sky-500 focus:ring-1 focus:ring-sky-400 outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                      Street / Tole *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. New Baneshwor, Main Road"
                      value={address}
                      onChange={(e) => {
                        setAddress(e.target.value);
                        if (selectedAddressId !== "new") setSelectedAddressId("new");
                      }}
                      className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-gray-300 focus:border-sky-500 focus:ring-1 focus:ring-sky-400 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                      Nearby Landmark / Ward (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Near Everest Hotel, Ward 10"
                      value={landmark}
                      onChange={(e) => {
                        setLandmark(e.target.value);
                        if (selectedAddressId !== "new") setSelectedAddressId("new");
                      }}
                      className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-gray-300 focus:border-sky-500 focus:ring-1 focus:ring-sky-400 outline-none"
                    />
                  </div>
                </div>

                {/* Authoritative Server Delivery Quote Display */}
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                      <Truck size={15} className="text-[#0284c7]" />
                      Delivery Quotation
                    </span>
                    {isQuoting && (
                      <span className="text-[11px] text-sky-600 animate-pulse font-medium">
                        Calculating quote...
                      </span>
                    )}
                  </div>

                  {!province || !(district.trim() || city.trim()) ? (
                    <p className="text-xs text-slate-500">
                      Delivery charge will be calculated after you select your address.
                    </p>
                  ) : quoteError ? (
                    <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800 font-medium flex items-center gap-2">
                      <AlertCircle size={15} className="text-rose-600 shrink-0" />
                      <span>{quoteError}</span>
                    </div>
                  ) : deliveryQuote?.supported ? (
                    <div className="space-y-1">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-semibold text-slate-800">
                          {deliveryQuote.zoneName} ({deliveryQuote.matchedDistrict})
                        </span>
                        <span className="font-mono font-bold text-[#0284c7]">
                          {isFreeDelivery ? (
                            <span className="text-emerald-700 font-extrabold uppercase">FREE DELIVERY</span>
                          ) : (
                            `Rs. ${deliveryQuote.deliveryFeeNpr}`
                          )}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Estimated Delivery: <span className="font-medium text-slate-700">{deliveryQuote.estimatedDeliveryDays}</span>
                        {deliveryQuote.freeDeliveryThreshold && (
                          <span className="block text-[10px] text-slate-500 pt-0.5">
                            {isFreeDelivery
                              ? `✓ Free delivery applied for orders over Rs. ${deliveryQuote.freeDeliveryThreshold.toLocaleString()}`
                              : `Add Rs. ${Math.max(0, deliveryQuote.freeDeliveryThreshold - subtotal).toLocaleString()} more for free delivery`}
                          </span>
                        )}
                      </p>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">
                      Delivery charge will be calculated after you select your address.
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Payment Method Card */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center font-bold text-xs border border-sky-100">
                    <CreditCard size={18} />
                  </div>
                  <h2 className="text-base sm:text-lg font-bold text-gray-900">2. Select Payment Method</h2>
                </div>
                <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  <Check size={12} /> Instant Protection
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* Cash on Delivery (Active & Selected) */}
                <label
                  className={`relative rounded-2xl p-4 flex items-start gap-3.5 cursor-pointer transition-all border-2 ${
                    paymentMethod === "cod"
                      ? "border-[#F85606] bg-orange-50/30 shadow-xs"
                      : "border-gray-200 hover:border-gray-300 bg-white"
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    value="cod"
                    checked={paymentMethod === "cod"}
                    onChange={() => setPaymentMethod("cod")}
                    className="sr-only"
                  />
                  <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center font-black text-xs shrink-0 shadow-2xs">
                    COD
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-gray-900">Cash on Delivery</span>
                      {paymentMethod === "cod" && (
                        <span className="w-5 h-5 rounded-full bg-[#F85606] text-white flex items-center justify-center text-xs">
                          <Check size={12} strokeWidth={3} />
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-gray-500 mt-0.5 block">Pay cash or mobile QR upon parcel arrival</span>
                    <span className="inline-block mt-2 text-[10px] font-bold text-emerald-700 bg-emerald-100/60 px-2 py-0.5 rounded">
                      Available across all 77 districts
                    </span>
                  </div>
                </label>

                {/* eSewa Mobile Wallet (Upcoming) */}
                <div
                  className="relative rounded-2xl p-4 flex items-start gap-3.5 border border-dashed border-gray-300 bg-gray-50/70 select-none opacity-75"
                >
                  <span className="absolute top-3 right-3 text-[10px] font-bold bg-amber-50 text-amber-800 px-2 py-0.5 rounded-full border border-amber-200">
                    Coming Soon
                  </span>
                  <div className="w-11 h-11 rounded-xl bg-[#60BB46]/15 border border-[#60BB46]/30 text-[#60BB46] flex items-center justify-center font-black text-xs shrink-0">
                    eSewa
                  </div>
                  <div className="flex-1 min-w-0 pr-16">
                    <span className="font-bold text-sm text-gray-800 block">eSewa Mobile Wallet</span>
                    <span className="text-xs text-gray-500 mt-0.5 block">Direct account &amp; wallet checkout</span>
                  </div>
                </div>

                {/* Khalti Digital Wallet (Upcoming) */}
                <div
                  className="relative rounded-2xl p-4 flex items-start gap-3.5 border border-dashed border-gray-300 bg-gray-50/70 select-none opacity-75"
                >
                  <span className="absolute top-3 right-3 text-[10px] font-bold bg-amber-50 text-amber-800 px-2 py-0.5 rounded-full border border-amber-200">
                    Coming Soon
                  </span>
                  <div className="w-11 h-11 rounded-xl bg-[#5C2D91]/15 border border-[#5C2D91]/30 text-[#5C2D91] flex items-center justify-center font-black text-xs shrink-0">
                    Khalti
                  </div>
                  <div className="flex-1 min-w-0 pr-16">
                    <span className="font-bold text-sm text-gray-800 block">Khalti Digital Wallet</span>
                    <span className="text-xs text-gray-500 mt-0.5 block">Instant payment via Khalti app</span>
                  </div>
                </div>

                {/* Fonepay QR (Upcoming) */}
                <div
                  className="relative rounded-2xl p-4 flex items-start gap-3.5 border border-dashed border-gray-300 bg-gray-50/70 select-none opacity-75"
                >
                  <span className="absolute top-3 right-3 text-[10px] font-bold bg-amber-50 text-amber-800 px-2 py-0.5 rounded-full border border-amber-200">
                    Coming Soon
                  </span>
                  <div className="w-11 h-11 rounded-xl bg-[#ED1C24]/15 border border-[#ED1C24]/30 text-[#ED1C24] flex items-center justify-center font-black text-xs shrink-0">
                    Fonepay
                  </div>
                  <div className="flex-1 min-w-0 pr-16">
                    <span className="font-bold text-sm text-gray-800 block">Fonepay Interbank QR</span>
                    <span className="text-xs text-gray-500 mt-0.5 block">Scan &amp; pay via any Nepal bank app</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 p-3 bg-sky-50/70 border border-sky-100 rounded-xl flex items-center gap-2.5 text-xs text-slate-700">
                <ShieldCheck size={18} className="text-sky-600 shrink-0" />
                <span><strong>100% Safe Checkout:</strong> Gorkhacart Buyer Guarantee covers your order across all 77 districts of Nepal.</span>
              </div>
            </div>
          </div>

          {/* Right Column: Order Summary */}
          <div className="lg:col-span-5">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 sticky top-28">
              <h2 className="text-lg font-bold text-gray-900 mb-4 pb-3 border-b border-gray-100">
                Order Summary ({items.reduce((acc, i) => acc + i.quantity, 0)} Items)
              </h2>

              <div className="max-h-64 overflow-y-auto space-y-3 pr-1 mb-4">
                {items.map((item) => (
                  <div key={item.product.id} className="flex gap-3 items-center py-2 border-b border-gray-100 last:border-0">
                    <div className="w-14 h-14 relative rounded-lg overflow-hidden bg-gray-100 shrink-0 border border-gray-200">
                      <ProductImage
                        src={item.product.images?.[0] || "/product-placeholder.svg"}
                        alt={item.product.name}
                        fill
                        className="object-contain"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs font-semibold text-gray-900 line-clamp-1">{item.product.name}</h4>
                      <p className="text-xs text-gray-500">Qty: {item.quantity}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs font-bold text-sky-700">
                        Rs. {Math.round(item.product.basePrice * (paymentMethod === "cod" ? 1.001 : 1) * item.quantity).toLocaleString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-2.5 pt-3 border-t border-gray-200 text-sm mb-6">
                <div className="flex justify-between text-gray-600">
                  <span>Items Total</span>
                  <span className="font-semibold text-gray-900">Rs. {(subtotal + codHandling).toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Service Fee</span>
                  <span className="font-semibold text-gray-900">Rs. {serviceFee}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Delivery ({deliveryQuote?.zoneName || "Destination Address"})</span>
                  <span className="font-semibold text-gray-900">
                    {!deliveryQuote ? (
                      <span className="text-slate-500 text-xs font-normal">Calculated after address</span>
                    ) : isFreeDelivery ? (
                      <span className="text-emerald-600 uppercase font-bold text-xs">FREE</span>
                    ) : (
                      `Rs. ${deliveryFee}`
                    )}
                  </span>
                </div>
                <div className="flex justify-between text-base font-extrabold text-gray-900 pt-3 border-t border-gray-200">
                  <div>
                    <span>Total Payable:</span>
                    <span className="block text-[10px] font-normal text-gray-400">All taxes included</span>
                  </div>
                  <span className="text-xl text-[#F85606]">Rs. {grandTotal.toLocaleString()}</span>
                </div>
              </div>

              {error && (
                <div className="p-3 mb-4 rounded-lg bg-red-50 text-red-600 border border-red-200 text-xs">
                  {error}
                </div>
              )}

              <div className="mb-4 pt-1">
                <label className="flex items-start gap-2.5 cursor-pointer text-xs text-gray-700 leading-normal">
                  <input
                    type="checkbox"
                    required
                    className="mt-0.5 h-4 w-4 rounded border-gray-300 text-sky-600 focus:ring-sky-500 cursor-pointer"
                  />
                  <span>
                    I agree to the{" "}
                    <Link href="/terms" target="_blank" className="text-sky-600 font-semibold underline hover:text-sky-800">
                      Terms of Service
                    </Link>
                    ,{" "}
                    <Link href="/refunds" target="_blank" className="text-sky-600 font-semibold underline hover:text-sky-800">
                      7-Day Refund Policy
                    </Link>
                    , and{" "}
                    <Link href="/privacy" target="_blank" className="text-sky-600 font-semibold underline hover:text-sky-800">
                      Privacy Policy
                    </Link>.
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={isSubmitting || (deliveryQuote && !deliveryQuote.isDeliverable)}
                className="w-full py-3.5 btn-primary-orange disabled:opacity-70 text-white rounded-xl font-bold text-base transition-colors flex items-center justify-center gap-2 shadow-sm focus:ring-2 focus:ring-sky-500 focus:outline-none"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="animate-spin" size={20} /> Placing Order...
                  </>
                ) : (
                  `Confirm Order (Rs. ${grandTotal.toLocaleString()})`
                )}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
