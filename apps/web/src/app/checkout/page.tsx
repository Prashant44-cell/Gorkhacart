"use client";

import {
  useCartStore,
  calculateCartTotals,
  getCartLineKey,
  getCartLineUnitPrice,
  isCartItemUnavailable,
} from "@/store/cart-store";
import { useState, useEffect, useMemo } from "react";
import { Loader2, CheckCircle2, ShieldCheck, Truck, CreditCard, ArrowLeft, MapPin, User, LogIn, AlertCircle, Check, Navigation, Info, Edit3 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { ProductImage } from "@/components/ProductImage";
import { useAuthStore } from "@/store/authStore";
import { NEPAL_77_DISTRICTS } from "@/lib/delivery-geography";
import { resolveCartDeliveryCareRules } from "@/lib/delivery-care";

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

  // Delivery quotation & fixed-address gate state
  // Delivery cost & route calculation shows ONLY during checkout once address is fixed.
  const [isAddressFixed, setIsAddressFixed] = useState(false);
  const [deliveryQuote, setDeliveryQuote] = useState<any>(null);
  const [isQuoting, setIsQuoting] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [verificationPending, setVerificationPending] = useState(false);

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
      .catch(() => { })
      .finally(() => {
        if (isMounted) setIsLoadingAddresses(false);
      });

    return () => {
      isMounted = false;
    };
  }, [user]);

  const applySavedAddress = (addr: any) => {
    const streetVal = addr.toleStreet || addr.street || "";
    const muniVal = addr.municipality || addr.district || "";
    setFullName(addr.recipientName || "");
    setPhone(addr.phone || "");
    setProvince(addr.province || "Bagmati");
    setDistrict(addr.district || "Kathmandu");
    setMunicipality(muniVal);
    setWard(addr.ward !== undefined && addr.ward !== null ? String(addr.ward) : "");
    setLandmark(addr.landmark || "");
    setCity(muniVal || addr.district || "Kathmandu");
    setAddress(streetVal);
    const complete = Boolean(addr.recipientName && addr.phone && addr.province && addr.district && streetVal);
    setIsAddressFixed(complete);
  };

  const handleSelectAddress = (addr: any) => {
    setSelectedAddressId(addr.id);
    applySavedAddress(addr);
  };

  const handleSelectNewAddress = () => {
    setSelectedAddressId("new");
    setIsAddressFixed(false);
    setDeliveryQuote(null);
    setQuoteError(null);
    setVerificationPending(false);
    setAddress("");
    setMunicipality("");
    setLandmark("");
    setWard("");
  };

  const handleConfirmFixedAddress = () => {
    setError(null);
    if (!fullName.trim() || !phone.trim() || !province.trim() || !district.trim() || !address.trim()) {
      setError("Please fill Recipient Name, Phone, Province, District, and Street/Settlement before confirming your address.");
      return;
    }
    setIsAddressFixed(true);
  };

  const handleUnfixAddress = () => {
    setIsAddressFixed(false);
    setDeliveryQuote(null);
    setQuoteError(null);
    setVerificationPending(false);
  };

  const provinceDistricts = useMemo(
    () => NEPAL_77_DISTRICTS.filter((d) => d.province === province),
    [province]
  );

  const { subtotal } = useMemo(() => calculateCartTotals(items), [items]);
  const hasUnavailableItems = items.some(isCartItemUnavailable);
  const autoCareRules = useMemo(
    () => resolveCartDeliveryCareRules(items, subtotal),
    [items, subtotal]
  );
  const fragileHandling = autoCareRules.fragile;
  const parcelInsurance = autoCareRules.insured;
  const hubToDoorTransfer = autoCareRules.hubToDoorRequested;

  // Dynamic Kathmandu-centric server quotation runs ONLY after the delivery address is fixed.
  useEffect(() => {
    if (!items.length || !isAddressFixed) {
      setDeliveryQuote(null);
      setQuoteError(null);
      setVerificationPending(false);
      return;
    }
    const destDistrict = district.trim() || city.trim();
    if (!province || !destDistrict || !address.trim()) {
      setDeliveryQuote(null);
      setQuoteError(null);
      return;
    }

    let isCancelled = false;
    setIsQuoting(true);
    setQuoteError(null);
    setVerificationPending(false);

    const safeCity = String(city || "").trim();
    const safeMunicipality = String(municipality || "").trim();
    const safeWard = String(ward || "").trim();
    const safeAddress = String(address || "").trim();

    fetch("/api/checkout/delivery-quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items,
        paymentMethod,
        options: {
          fragile: fragileHandling,
          insured: parcelInsurance,
          hubToDoorRequested: hubToDoorTransfer,
        },
        shippingAddress: {
          province,
          district: destDistrict,
          city: safeCity || destDistrict,
          municipality: safeMunicipality || safeCity || destDistrict,
          localLevel: safeMunicipality || safeCity || destDistrict,
          ward: safeWard || "1",
          toleStreet: safeAddress,
          settlementName: safeAddress,
        },
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (isCancelled) return;
        const q = data.data || data.quote;
        if (data.success && q) {
          setDeliveryQuote(q);
          setVerificationPending(false);
          if (!q.supported) {
            setQuoteError(q.error || "Delivery not available to this destination.");
          } else {
            setQuoteError(null);
          }
        } else {
          setDeliveryQuote(null);
          setVerificationPending(Boolean(data.verificationPending));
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
  }, [
    items,
    isAddressFixed,
    province,
    district,
    city,
    municipality,
    ward,
    address,
    paymentMethod,
    fragileHandling,
    parcelInsurance,
    hubToDoorTransfer,
  ]);

  const serviceFee = 10;
  const deliveryFee = isAddressFixed && deliveryQuote?.supported ? Number(deliveryQuote.deliveryFeeNpr ?? 0) : 0;
  const isFreeDelivery = isAddressFixed && deliveryQuote?.supported ? Boolean(deliveryQuote.isFreeDelivery) : false;
  const grandTotal = Math.round((subtotal + serviceFee + deliveryFee) * 100) / 100;

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;

    if (hasUnavailableItems) {
      setError("Remove unavailable products from your cart before checkout.");
      return;
    }

    if (!user) {
      setError("Customer sign-in required. Please sign in to place your order.");
      toggleAuthPortal(true);
      return;
    }

    if (!isAddressFixed) {
      setError("Please confirm and fix your delivery address before placing your order.");
      return;
    }

    if (!fullName || !phone || !address) {
      setError("Please complete all required delivery information.");
      return;
    }

    if (!deliveryQuote || !deliveryQuote.supported) {
      setError(quoteError || "Delivery is not currently available to the selected address.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const idempotencyKey =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `ck-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

      const normalizedOrderItems = items.map((item) => ({
        product: item.product,
        productId: item.product.id,
        variantId: item.variantId,
        sku: item.sku || item.selectedVariant?.sku || item.product.sku,
        quantity: item.quantity,
      }));

      const response = await fetch("/api/checkout/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": idempotencyKey,
        },
        body: JSON.stringify({
          items: normalizedOrderItems,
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
          fragile: fragileHandling,
          insured: parcelInsurance,
          hubToDoorRequested: hubToDoorTransfer,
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
        <div className="bg-surface-primary rounded-2xl shadow-sm border border-border-default p-8 sm:p-12">
          <div className="w-20 h-20 bg-surface-success-soft text-text-success rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm border border-border-default">
            <CheckCircle2 size={44} />
          </div>
          <span className="inline-block bg-surface-info-soft text-text-info text-xs font-bold px-3 py-1 rounded-full mb-3 border border-border-default">
            Made in Nepal 🇳🇵
          </span>
          <h1 className="text-3xl font-extrabold text-text-primary mb-2">Order Confirmed!</h1>
          <p className="text-text-secondary mb-6">
            Dhanyabad for shopping with Gorkhacart. Your order has been placed successfully.
          </p>

          <div className="bg-surface-secondary border border-border-default rounded-xl p-4 mb-6 text-left space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-text-secondary">Order Number:</span>
              <span className="font-mono font-bold text-text-primary">{orderId}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-text-secondary">Delivery Address:</span>
              <span className="font-medium text-text-primary">{address}, {city}, {province}</span>
            </div>
            {deliveryQuote?.zoneName && (
              <>
                <div className="flex justify-between text-sm">
                  <span className="text-text-secondary">Delivery Zone &amp; Distance:</span>
                  <span className="font-semibold text-text-primary">
                    {deliveryQuote.zoneName} · {deliveryQuote.roadDistanceKm} km from Kathmandu
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-text-secondary">Service Mode &amp; ETA:</span>
                  <span className="font-semibold text-text-primary">
                    {deliveryQuote.doorOrHub === "DOOR" ? "Door delivery" : "Hub delivery"} ({deliveryQuote.estimatedDeliveryDays})
                  </span>
                </div>
              </>
            )}
            <div className="flex justify-between text-sm">
              <span className="text-text-secondary">Payment Method:</span>
              <span className="font-bold uppercase text-text-info">{paymentMethod === "cod" ? "Cash on Delivery" : paymentMethod}</span>
            </div>
            <div className="flex justify-between text-sm pt-2 border-t border-border-default">
              <span className="font-semibold text-text-primary">Total Payable:</span>
              <span className="font-bold text-lg text-text-info">Rs. {grandTotal.toLocaleString()}</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href={`/track-order?orderId=${orderId}`}
              className="px-6 py-3 btn-primary-orange rounded-lg font-semibold transition-colors shadow-sm"
            >
              Track Your Order
            </Link>
            <Link
              href="/catalog"
              className="px-6 py-3 bg-surface-secondary border border-border-default hover:bg-surface-elevated text-text-primary rounded-lg font-semibold transition-colors"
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
        <Link href="/catalog" className="inline-flex items-center gap-1.5 text-sm text-text-secondary hover:text-text-info">
          <ArrowLeft size={16} /> Back to Catalog
        </Link>
        <span className="text-text-muted">|</span>
        <h1 className="text-2xl font-bold text-text-primary">Checkout &amp; Delivery in Nepal 🇳🇵</h1>
      </div>

      {isRestoring || !hasHydrated ? (
        <div className="bg-surface-primary rounded-2xl shadow-sm border border-border-default p-12 text-center max-w-lg mx-auto space-y-4">
          <Loader2 className="w-10 h-10 animate-spin text-text-info mx-auto" />
          <h2 className="text-lg font-bold text-text-primary">Restoring your cart...</h2>
          <p className="text-xs text-text-secondary">Checking your items and delivery eligibility</p>
        </div>
      ) : items.length === 0 ? (
        <div className="bg-surface-primary rounded-2xl shadow-sm border border-border-default p-12 text-center max-w-lg mx-auto">
          <Truck className="mx-auto text-text-muted mb-4" size={48} />
          <h2 className="text-xl font-bold text-text-primary mb-2">Your Shopping Cart is Empty</h2>
          <p className="text-text-secondary mb-6 text-sm">
            Explore authentic Nepali craftsmanship, electronics, fashion, and daily essentials.
          </p>
          <Link
            href="/catalog"
            className="inline-block px-8 py-3 btn-primary-orange rounded-lg font-semibold transition-colors shadow-sm"
          >
            Start Shopping
          </Link>
        </div>
      ) : hasUnavailableItems ? (
        <div className="bg-surface-primary rounded-2xl shadow-sm border border-border-default p-8 text-center max-w-lg mx-auto space-y-4">
          <AlertCircle className="mx-auto text-text-warning" size={48} />
          <h2 className="text-xl font-bold text-text-primary">Product unavailable</h2>
          <p className="text-text-secondary text-sm">
            One or more products in your cart are no longer available. Remove them from your cart before checkout.
          </p>
          <Link
            href="/cart"
            className="inline-flex items-center justify-center px-8 py-3 bg-accent-info hover:opacity-90 text-text-inverse rounded-lg font-semibold transition-colors shadow-sm"
          >
            Return to Cart
          </Link>
        </div>
      ) : (
        <form onSubmit={handleCheckout} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Delivery & Payment Details */}
          <div className="lg:col-span-7 space-y-6">
            {/* Inline Customer Sign-in Notice if guest */}
            {!user && (
              <div className="p-5 rounded-2xl bg-surface-info-soft border border-border-default text-text-primary space-y-3 shadow-xs">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="text-text-info" size={20} />
                  <h3 className="font-bold text-sm text-text-primary">Customer Sign-in Required</h3>
                </div>
                <p className="text-xs text-text-secondary leading-relaxed">
                  Sign in with your customer email and password to confirm delivery details, track your package, and protect your private orders. Your cart items are preserved.
                </p>
                <div className="flex flex-wrap gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => toggleAuthPortal(true)}
                    className="px-4 py-2 bg-accent-info hover:opacity-90 text-text-inverse font-bold text-xs rounded-xl shadow-xs inline-flex items-center gap-1.5 transition-colors"
                  >
                    <LogIn size={15} />
                    <span>Sign In to Continue</span>
                  </button>
                  <Link
                    href="/profile"
                    className="px-4 py-2 bg-surface-primary hover:bg-surface-secondary text-text-primary border border-border-default font-bold text-xs rounded-xl transition-colors"
                  >
                    Create Account
                  </Link>
                </div>
              </div>
            )}

            {/* Delivery Details Card */}
            <div className="bg-surface-primary rounded-xl shadow-sm border border-border-default p-6 space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
                <div className="flex items-center gap-2">
                  <MapPin className="text-text-info" size={20} />
                  <h2 className="text-lg font-bold text-text-primary">1. Delivery Address (Nepal)</h2>
                </div>
                {user && (
                  <span className="text-xs text-text-info font-semibold flex items-center gap-1">
                    <User size={13} /> {user.email}
                  </span>
                )}
              </div>

              {/* Saved Addresses Selector (for logged-in customer) */}
              {user && savedAddresses.length > 0 && (
                <div className="space-y-2.5 pb-3 border-b border-border-subtle">
                  <label className="block text-xs font-bold text-text-secondary uppercase tracking-wider">
                    Select From Your Saved Addresses
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {savedAddresses.map((addr) => (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => handleSelectAddress(addr)}
                        className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${selectedAddressId === addr.id
                            ? "bg-surface-info-soft border-accent-info text-text-primary ring-2 ring-focus-ring/25"
                            : "bg-surface-primary border-border-default hover:border-accent-info text-text-primary"
                          }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-1 mb-1">
                            <span className="font-bold text-xs text-text-primary">{addr.label || "Saved Address"}</span>
                            {addr.isDefault && (
                              <span className="text-[10px] font-bold bg-surface-info-soft text-text-info border border-border-subtle px-1.5 py-0.2 rounded">
                                Default
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-semibold text-text-primary truncate">{addr.recipientName}</p>
                          <p className="text-[11px] text-text-secondary truncate">{addr.toleStreet}, {addr.district}</p>
                          <p className="text-[11px] text-text-secondary">{addr.province} Province · {addr.phone}</p>
                        </div>
                      </button>
                    ))}

                    <button
                      type="button"
                      onClick={handleSelectNewAddress}
                      className={`p-3 rounded-xl border border-dashed text-left transition-all flex flex-col justify-center items-center py-4 ${selectedAddressId === "new"
                          ? "bg-surface-info-soft border-accent-info text-text-info ring-2 ring-focus-ring/25"
                          : "bg-surface-primary border-border-default text-text-secondary hover:border-accent-info"
                        }`}
                    >
                      <span className="text-xs font-bold">+ Deliver to Different Location</span>
                      <span className="text-[11px] text-text-muted">Enter custom recipient details</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">
                      Recipient Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Ramesh Shrestha"
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        setIsAddressFixed(false);
                        if (selectedAddressId !== "new") setSelectedAddressId("new");
                      }}
                      className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-input-border bg-input-background text-text-primary placeholder:text-placeholder-text focus:border-focus-ring focus:ring-1 focus:ring-focus-ring outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">
                      Phone Number (Nepal +977) *
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="98XXXXXXXX"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        setIsAddressFixed(false);
                        if (selectedAddressId !== "new") setSelectedAddressId("new");
                      }}
                      className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-input-border bg-input-background text-text-primary placeholder:text-placeholder-text focus:border-focus-ring focus:ring-1 focus:ring-focus-ring outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">
                      Province *
                    </label>
                    <select
                      value={province}
                      onChange={(e) => {
                        setProvince(e.target.value);
                        setIsAddressFixed(false);
                        if (selectedAddressId !== "new") setSelectedAddressId("new");
                      }}
                      className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-input-border bg-input-background text-text-primary focus:border-focus-ring focus:ring-1 focus:ring-focus-ring outline-none"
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
                    <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">
                      District *
                    </label>
                    <input
                      type="text"
                      required
                      list="nepal-districts-datalist"
                      placeholder="e.g. Kathmandu, Jumla, Kaski"
                      value={district}
                      onChange={(e) => {
                        setDistrict(e.target.value);
                        setCity(e.target.value);
                        setIsAddressFixed(false);
                        if (selectedAddressId !== "new") setSelectedAddressId("new");
                      }}
                      className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-input-border bg-input-background text-text-primary placeholder:text-placeholder-text focus:border-focus-ring focus:ring-1 focus:ring-focus-ring outline-none"
                    />
                    <datalist id="nepal-districts-datalist">
                      {provinceDistricts.map((d) => (
                        <option key={d.district} value={d.district}>
                          {d.district} ({d.headquarters})
                        </option>
                      ))}
                    </datalist>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">
                      Local Level / Municipality *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Chandannath Municipality, Kathmandu Metro"
                      value={municipality}
                      onChange={(e) => {
                        setMunicipality(e.target.value);
                        setCity(e.target.value || district);
                        setIsAddressFixed(false);
                        if (selectedAddressId !== "new") setSelectedAddressId("new");
                      }}
                      className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-input-border bg-input-background text-text-primary placeholder:text-placeholder-text focus:border-focus-ring focus:ring-1 focus:ring-focus-ring outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">
                      Ward No.
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={35}
                      placeholder="e.g. 10"
                      value={ward}
                      onChange={(e) => {
                        setWard(e.target.value);
                        setIsAddressFixed(false);
                        if (selectedAddressId !== "new") setSelectedAddressId("new");
                      }}
                      className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-input-border bg-input-background text-text-primary placeholder:text-placeholder-text focus:border-focus-ring focus:ring-1 focus:ring-focus-ring outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">
                      Settlement / Street / Tole *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. New Baneshwor, Main Road"
                      value={address}
                      onChange={(e) => {
                        setAddress(e.target.value);
                        setIsAddressFixed(false);
                        if (selectedAddressId !== "new") setSelectedAddressId("new");
                      }}
                      className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-input-border bg-input-background text-text-primary placeholder:text-placeholder-text focus:border-focus-ring focus:ring-1 focus:ring-focus-ring outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">
                      Nearby Landmark (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Near Everest Hotel"
                      value={landmark}
                      onChange={(e) => {
                        setLandmark(e.target.value);
                        setIsAddressFixed(false);
                        if (selectedAddressId !== "new") setSelectedAddressId("new");
                      }}
                      className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-input-border bg-input-background text-text-primary placeholder:text-placeholder-text focus:border-focus-ring focus:ring-1 focus:ring-focus-ring outline-none"
                    />
                  </div>
                </div>

                {/* Fix / Confirm Delivery Address Trigger */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border-subtle">
                  {isAddressFixed ? (
                    <>
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-text-success bg-surface-success-soft border border-border-default px-3 py-1.5 rounded-lg">
                        <CheckCircle2 size={15} />
                        Delivery Address Fixed &amp; Locked for Quote
                      </span>
                      <button
                        type="button"
                        onClick={handleUnfixAddress}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-text-info hover:opacity-85 px-3 py-1.5 rounded-lg border border-border-default bg-surface-primary hover:bg-surface-info-soft transition-colors"
                      >
                        <Edit3 size={14} />
                        Change Address
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={handleConfirmFixedAddress}
                      className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-accent-info hover:opacity-90 text-text-inverse text-xs font-bold shadow-xs inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <Navigation size={15} />
                      Confirm &amp; Fix Delivery Address to Calculate Delivery
                    </button>
                  )}
                </div>

                {/* Authoritative Server Delivery Quote Display — Shown STRICTLY when Address is Fixed */}
                {!isAddressFixed ? (
                  <div className="p-4 rounded-xl border border-dashed border-border-default bg-surface-secondary text-xs text-text-secondary flex items-center gap-2.5">
                    <Info size={16} className="text-text-info shrink-0" />
                    <span>
                      Road route distance from Kathmandu, service mode, chargeable weight, fuel &amp; COD delivery charges will be calculated here once your delivery address is confirmed.
                    </span>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl border border-border-default bg-surface-secondary space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-text-primary uppercase tracking-wider flex items-center gap-1.5">
                        <Truck size={15} className="text-text-info" />
                        Kathmandu-Centric Delivery Calculation
                      </span>
                      {isQuoting && (
                        <span className="text-[11px] text-text-info animate-pulse font-medium">
                          Verifying road route &amp; rate...
                        </span>
                      )}
                    </div>

                    {/* Auto-Configured Product Sensitive & Care Rules (no manual selection needed) */}
                    <div className="space-y-1.5 pb-2 border-b border-border-subtle">
                      <div className="flex flex-wrap gap-2 text-[11px]">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border font-semibold ${
                            fragileHandling
                              ? "bg-surface-info-soft border-accent-info/40 text-text-info"
                              : "bg-surface-primary border-border-default text-text-secondary"
                          }`}
                          title={autoCareRules.fragileReason || "Standard non-fragile handling"}
                        >
                          <Check size={12} aria-hidden="true" />
                          <span>Fragile handling: {fragileHandling ? "Auto-enabled" : "Standard"}</span>
                        </span>
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border font-semibold ${
                            parcelInsurance
                              ? "bg-surface-info-soft border-accent-info/40 text-text-info"
                              : "bg-surface-primary border-border-default text-text-secondary"
                          }`}
                          title={autoCareRules.insuranceReason || "Standard uninsured transit"}
                        >
                          <ShieldCheck size={12} aria-hidden="true" />
                          <span>Parcel insurance: {parcelInsurance ? "Auto-enabled" : "Standard"}</span>
                        </span>
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border font-semibold ${
                            hubToDoorTransfer
                              ? "bg-surface-info-soft border-accent-info/40 text-text-info"
                              : "bg-surface-primary border-border-default text-text-secondary"
                          }`}
                          title={autoCareRules.hubToDoorReason || "Standard hub/route dispatch"}
                        >
                          <Truck size={12} aria-hidden="true" />
                          <span>Hub-to-door transfer: {hubToDoorTransfer ? "Auto-enabled" : "Route default"}</span>
                        </span>
                      </div>
                      <p className="text-[11px] text-text-muted">
                        Configured automatically from product sensitivity and care rules.
                      </p>
                    </div>

                    {verificationPending ? (
                      <div className="p-3 bg-surface-warning-soft border border-border-default rounded-lg text-xs text-text-warning space-y-1">
                        <div className="font-bold flex items-center gap-1.5">
                          <AlertCircle size={15} className="text-text-warning shrink-0" />
                          <span>Serviceability Verification Pending</span>
                        </div>
                        <p>{quoteError || "Road route data from Kathmandu is awaiting administrator verification. Delivery cannot be promised until verified."}</p>
                      </div>
                    ) : quoteError ? (
                      <div className="p-2.5 bg-surface-danger-soft border border-border-default rounded-lg text-xs text-text-danger font-medium flex items-center gap-2">
                        <AlertCircle size={15} className="text-text-danger shrink-0" />
                        <span>{quoteError}</span>
                      </div>
                    ) : deliveryQuote?.supported ? (
                      <div className="space-y-2.5 text-xs">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 bg-surface-primary p-3 rounded-lg border border-border-default">
                          <div>
                            <span className="text-[10px] text-text-muted uppercase block">Delivery to</span>
                            <span className="font-bold text-text-primary">{deliveryQuote.deliveryArea || `${district}, ${province}`}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-text-muted uppercase block">Delivery zone</span>
                            <span className="font-bold text-text-info">{deliveryQuote.zoneName}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-text-muted uppercase block">Route distance from Kathmandu</span>
                            <span className="font-semibold text-text-primary">
                              {deliveryQuote.roadDistanceKm} km ({deliveryQuote.terrainType} · {deliveryQuote.routeType})
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] text-text-muted uppercase block">Nearest delivery hub</span>
                            <span className="font-semibold text-text-primary">{deliveryQuote.nearestHubName}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-text-muted uppercase block">Service &amp; Access</span>
                            <span className="font-semibold text-text-primary">
                              {deliveryQuote.doorOrHub === "DOOR" ? "Door delivery" : "Hub delivery"} ·{" "}
                              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-surface-secondary border border-border-default">
                                {deliveryQuote.accessStatus}
                              </span>
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] text-text-muted uppercase block">Chargeable weight</span>
                            <span className="font-semibold text-text-primary">
                              {deliveryQuote.chargeableWeightKg} kg{" "}
                              <span className="text-[10px] text-text-secondary">(packed {deliveryQuote.packedWeightKg} kg)</span>
                            </span>
                          </div>
                        </div>

                        {/* Itemized Cost Breakdown */}
                        <div className="space-y-1 pt-1 text-[11px] text-text-secondary">
                          <div className="flex justify-between">
                            <span>Base Zone Freight (up to 2 kg):</span>
                            <span className="font-mono font-semibold text-text-primary">NPR {Number(deliveryQuote.baseChargeNpr).toFixed(2)}</span>
                          </div>
                          {Number(deliveryQuote.extraWeightChargeNpr) > 0 && (
                            <div className="flex justify-between">
                              <span>Extra Weight Charge ({deliveryQuote.chargeableWeightKg - 2} kg):</span>
                              <span className="font-mono font-semibold text-text-primary">NPR {Number(deliveryQuote.extraWeightChargeNpr).toFixed(2)}</span>
                            </div>
                          )}
                          <div className="flex justify-between">
                            <span>Fuel Surcharge ({deliveryQuote.fuelSurchargePercentage}%):</span>
                            <span className="font-mono font-semibold text-text-primary">NPR {Number(deliveryQuote.fuelChargeNpr).toFixed(2)}</span>
                          </div>
                          {paymentMethod === "cod" && (
                            <div className="flex justify-between">
                              <span>COD Handling Fee ({deliveryQuote.codPercentage}%):</span>
                              <span className="font-mono font-semibold text-text-primary">NPR {Number(deliveryQuote.codChargeNpr).toFixed(2)}</span>
                            </div>
                          )}
                          {Number(deliveryQuote.remoteChargeNpr) > 0 && (
                            <div className="flex justify-between">
                              <span>Remote Area Charge:</span>
                              <span className="font-mono font-semibold text-text-primary">NPR {Number(deliveryQuote.remoteChargeNpr).toFixed(2)}</span>
                            </div>
                          )}
                          {Number(deliveryQuote.fragileChargeNpr) > 0 && (
                            <div className="flex justify-between">
                              <span>Fragile Handling:</span>
                              <span className="font-mono font-semibold text-text-primary">NPR {Number(deliveryQuote.fragileChargeNpr).toFixed(2)}</span>
                            </div>
                          )}
                          {Number(deliveryQuote.insuranceChargeNpr) > 0 && (
                            <div className="flex justify-between">
                              <span>Parcel Insurance:</span>
                              <span className="font-mono font-semibold text-text-primary">NPR {Number(deliveryQuote.insuranceChargeNpr).toFixed(2)}</span>
                            </div>
                          )}
                          {Number(deliveryQuote.oversizedChargeNpr) > 0 && (
                            <div className="flex justify-between">
                              <span>Oversized Surcharge:</span>
                              <span className="font-mono font-semibold text-text-primary">NPR {Number(deliveryQuote.oversizedChargeNpr).toFixed(2)}</span>
                            </div>
                          )}
                          {Number(deliveryQuote.hubToDoorChargeNpr) > 0 && (
                            <div className="flex justify-between">
                              <span>Hub-to-Door Transfer:</span>
                              <span className="font-mono font-semibold text-text-primary">NPR {Number(deliveryQuote.hubToDoorChargeNpr).toFixed(2)}</span>
                            </div>
                          )}
                          {Number(deliveryQuote.seasonalChargeNpr) > 0 && (
                            <div className="flex justify-between">
                              <span>Seasonal Route Surcharge:</span>
                              <span className="font-mono font-semibold text-text-primary">NPR {Number(deliveryQuote.seasonalChargeNpr).toFixed(2)}</span>
                            </div>
                          )}
                          {Number(deliveryQuote.returnRiskChargeNpr) > 0 && (
                            <div className="flex justify-between">
                              <span>Return Risk Coverage:</span>
                              <span className="font-mono font-semibold text-text-primary">NPR {Number(deliveryQuote.returnRiskChargeNpr).toFixed(2)}</span>
                            </div>
                          )}
                          {Number(deliveryQuote.approvedDiscountNpr) > 0 && (
                            <div className="flex justify-between text-text-success font-semibold">
                              <span>Approved Delivery Discount:</span>
                              <span className="font-mono">- NPR {Number(deliveryQuote.approvedDiscountNpr).toFixed(2)}</span>
                            </div>
                          )}

                          <div className="flex justify-between items-center pt-1.5 border-t border-border-default text-xs font-bold text-text-primary">
                            <span>Delivery fee:</span>
                            <span className="font-mono text-text-info">
                              {isFreeDelivery ? (
                                <span className="text-text-success font-extrabold uppercase">FREE DELIVERY</span>
                              ) : (
                                `NPR ${Number(deliveryQuote.deliveryFeeNpr).toFixed(2)}`
                              )}
                            </span>
                          </div>
                          <div className="flex justify-between items-center text-xs">
                            <span className="text-text-secondary">Estimated delivery:</span>
                            <span className="font-bold text-text-success">{deliveryQuote.estimatedDeliveryDays}</span>
                          </div>
                        </div>

                        {deliveryQuote.remoteNotice && (
                          <div className="p-2 bg-surface-warning-soft border border-border-default rounded-lg text-[11px] text-text-warning">
                            <strong>Remote / Terrain Notice:</strong> {deliveryQuote.remoteNotice}
                          </div>
                        )}
                        {deliveryQuote.returnChargeNotice && (
                          <p className="text-[10px] text-text-secondary">
                            <strong>Return Notice:</strong> {deliveryQuote.returnChargeNotice}
                          </p>
                        )}
                      </div>
                    ) : null}
                  </div>
                )}
              </div>
            </div>

            {/* Payment Method Card */}
            <div className="bg-surface-primary rounded-2xl shadow-sm border border-border-default p-6">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-border-subtle">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-surface-info-soft text-text-info flex items-center justify-center font-bold text-xs border border-border-default">
                    <CreditCard size={18} />
                  </div>
                  <h2 className="text-base sm:text-lg font-bold text-text-primary">2. Select Payment Method</h2>
                </div>
                <span className="text-[11px] font-semibold text-text-success bg-surface-success-soft border border-border-default px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  <Check size={12} /> Instant Protection
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* Cash on Delivery (Active & Selected) */}
                <label
                  className={`relative rounded-2xl p-4 flex items-start gap-3.5 cursor-pointer transition-all border-2 ${paymentMethod === "cod"
                      ? "border-accent-primary bg-surface-accent-soft shadow-xs"
                      : "border-border-default hover:border-accent-info bg-surface-primary"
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
                  <div className="w-11 h-11 rounded-xl bg-surface-success-soft border border-border-default text-text-success flex items-center justify-center font-black text-xs shrink-0 shadow-2xs">
                    COD
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-text-primary">Cash on Delivery</span>
                      {paymentMethod === "cod" && (
                        <span className="w-5 h-5 rounded-full bg-accent-primary text-white flex items-center justify-center text-xs">
                          <Check size={12} strokeWidth={3} />
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-text-secondary mt-0.5 block">Pay cash or mobile QR upon parcel arrival</span>
                    <span className="inline-block mt-2 text-[10px] font-bold text-text-success bg-surface-success-soft border border-border-subtle px-2 py-0.5 rounded">
                      Available across all 77 districts
                    </span>
                  </div>
                </label>

                {/* eSewa Mobile Wallet (Upcoming) */}
                <div
                  className="relative rounded-2xl p-4 flex items-start gap-3.5 border border-dashed border-border-default bg-surface-secondary select-none opacity-75"
                >
                  <span className="absolute top-3 right-3 text-[10px] font-bold bg-surface-warning-soft text-text-warning px-2 py-0.5 rounded-full border border-border-default">
                    Coming Soon
                  </span>
                  <div className="w-11 h-11 rounded-xl bg-white border border-border-default flex items-center justify-center p-2 shrink-0 shadow-2xs">
                    <Image src="/icons/esewa.png" alt="eSewa" width={28} height={28} className="w-7 h-7 object-contain" />
                  </div>
                  <div className="flex-1 min-w-0 pr-16">
                    <span className="font-bold text-sm text-text-primary block">eSewa Mobile Wallet</span>
                    <span className="text-xs text-text-secondary mt-0.5 block">Direct account &amp; wallet checkout</span>
                  </div>
                </div>

                {/* Khalti Digital Wallet (Upcoming) */}
                <div
                  className="relative rounded-2xl p-4 flex items-start gap-3.5 border border-dashed border-border-default bg-surface-secondary select-none opacity-75"
                >
                  <span className="absolute top-3 right-3 text-[10px] font-bold bg-surface-warning-soft text-text-warning px-2 py-0.5 rounded-full border border-border-default">
                    Coming Soon
                  </span>
                  <div className="w-11 h-11 rounded-xl bg-white border border-border-default flex items-center justify-center p-2 shrink-0 shadow-2xs">
                    <Image src="/icons/khalti.png" alt="Khalti" width={28} height={28} className="w-7 h-7 object-contain" />
                  </div>
                  <div className="flex-1 min-w-0 pr-16">
                    <span className="font-bold text-sm text-text-primary block">Khalti Digital Wallet</span>
                    <span className="text-xs text-text-secondary mt-0.5 block">Instant payment via Khalti app</span>
                  </div>
                </div>

                {/* Fonepay QR (Upcoming) */}
                <div
                  className="relative rounded-2xl p-4 flex items-start gap-3.5 border border-dashed border-border-default bg-surface-secondary select-none opacity-75"
                >
                  <span className="absolute top-3 right-3 text-[10px] font-bold bg-surface-warning-soft text-text-warning px-2 py-0.5 rounded-full border border-border-default">
                    Coming Soon
                  </span>
                  <div className="w-11 h-11 rounded-xl bg-white border border-border-default flex items-center justify-center p-2 shrink-0 shadow-2xs">
                    <Image src="/icons/fonepay.png" alt="Fonepay" width={28} height={28} className="w-7 h-7 object-contain" />
                  </div>
                  <div className="flex-1 min-w-0 pr-16">
                    <span className="font-bold text-sm text-text-primary block">Fonepay Interbank QR</span>
                    <span className="text-xs text-text-secondary mt-0.5 block">Scan &amp; pay via any Nepal bank app</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 p-3 bg-surface-info-soft border border-border-default rounded-xl flex items-center gap-2.5 text-xs text-text-secondary">
                <ShieldCheck size={18} className="text-text-info shrink-0" />
                <span><strong>100% Safe Checkout:</strong> Gorkhacart Buyer Guarantee covers your order across all 77 districts of Nepal.</span>
              </div>
            </div>
          </div>

          {/* Right Column: Order Summary */}
          <div className="lg:col-span-5">
            <div className="bg-surface-primary rounded-xl shadow-sm border border-border-default p-6 sticky top-28">
              <h2 className="text-lg font-bold text-text-primary mb-4 pb-3 border-b border-border-subtle">
                Order Summary ({items.reduce((acc, i) => acc + i.quantity, 0)} Items)
              </h2>

              <div className="max-h-64 overflow-y-auto space-y-3 pr-1 mb-4">
                {items.map((item) => {
                  const lineKey = getCartLineKey(item);
                  const unitPrice = getCartLineUnitPrice(item);
                  return (
                  <div key={lineKey} className="flex gap-3 items-center py-2 border-b border-border-subtle last:border-0">
                    <div className="w-14 h-14 relative rounded-lg overflow-hidden bg-surface-secondary shrink-0 border border-border-default">
                      <ProductImage
                        src={item.selectedVariant?.imageUrl || item.product.images?.[0] || "/product-placeholder.svg"}
                        alt={item.product.name}
                        fill
                        className="object-contain"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs font-semibold text-text-primary line-clamp-1">{item.product.name}</h4>
                      {item.selectedVariant && (
                        <p className="text-[11px] text-text-secondary line-clamp-1">
                          {item.selectedVariant.name} · <span className="font-mono">{item.sku || item.selectedVariant.sku}</span>
                        </p>
                      )}
                      <p className="text-xs text-text-secondary">Qty: {item.quantity}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs font-bold text-text-info">
                        Rs. {Math.round(unitPrice * item.quantity).toLocaleString()}
                      </div>
                    </div>
                  </div>
                  );
                })}
              </div>

              <div className="space-y-2.5 pt-3 border-t border-border-default text-sm mb-6">
                <div className="flex justify-between text-text-secondary">
                  <span>Items Total</span>
                  <span className="font-semibold text-text-primary">Rs. {subtotal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-text-secondary">
                  <span>Service Fee</span>
                  <span className="font-semibold text-text-primary">Rs. {serviceFee}</span>
                </div>
                <div className="flex justify-between text-text-secondary">
                  <span>Delivery ({isAddressFixed && deliveryQuote?.zoneName ? deliveryQuote.zoneName : "Fix Address"})</span>
                  <span className="font-semibold text-text-primary">
                    {!isAddressFixed ? (
                      <span className="text-text-secondary text-xs font-normal">Pending fixed address</span>
                    ) : !deliveryQuote ? (
                      <span className="text-text-secondary text-xs font-normal">{quoteError ? "Unavailable" : "Calculating..."}</span>
                    ) : isFreeDelivery ? (
                      <span className="text-text-success uppercase font-bold text-xs">FREE</span>
                    ) : (
                      `NPR ${deliveryFee.toFixed(2)}`
                    )}
                  </span>
                </div>
                <div className="flex justify-between text-base font-extrabold text-text-primary pt-3 border-t border-border-default">
                  <div>
                    <span>Total Payable:</span>
                    <span className="block text-[10px] font-normal text-text-muted">All taxes included</span>
                  </div>
                  <span className="text-xl text-text-accent">Rs. {grandTotal.toLocaleString()}</span>
                </div>
              </div>

              {error && (
                <div className="p-3 mb-4 rounded-lg bg-surface-danger-soft text-text-danger border border-border-default text-xs">
                  {error}
                </div>
              )}

              <div className="mb-4 pt-1">
                <label className="flex items-start gap-2.5 cursor-pointer text-xs text-text-secondary leading-normal">
                  <input
                    type="checkbox"
                    required
                    className="mt-0.5 h-4 w-4 rounded border-border-default text-text-info focus:ring-focus-ring cursor-pointer"
                  />
                  <span>
                    I agree to the{" "}
                    <Link href="/terms" target="_blank" className="text-text-info font-semibold underline hover:opacity-80">
                      Terms of Service
                    </Link>
                    ,{" "}
                    <Link href="/refunds" target="_blank" className="text-text-info font-semibold underline hover:opacity-80">
                      7-Day Refund Policy
                    </Link>
                    , and{" "}
                    <Link href="/privacy" target="_blank" className="text-text-info font-semibold underline hover:opacity-80">
                      Privacy Policy
                    </Link>.
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={isSubmitting || isQuoting || hasUnavailableItems || !isAddressFixed || !deliveryQuote?.supported}
                className="w-full py-3.5 btn-primary-orange disabled:opacity-70 rounded-xl font-bold text-base transition-colors flex items-center justify-center gap-2 shadow-sm focus-visible:outline-2 focus-visible:outline-focus-ring focus:outline-none"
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
